
import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";
import {
  enforceRateLimit,
  getClientIp,
} from "@/lib/rate-limit";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Passkey from "@/models/Passkey";
import RegistrationChallenge from "@/models/RegistrationChallenge";

import { verifyRegistrationResponse } from "@simplewebauthn/server";

export const runtime = "nodejs";

const RP_ID = process.env.WEBAUTHN_RP_ID;
const ORIGIN = process.env.WEBAUTHN_ORIGIN;

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function safeCompare(a, b) {
  if (!a || !b || !/^[a-f0-9]{64}$/i.test(a) || !/^[a-f0-9]{64}$/i.test(b)) {
    return false;
  }

  const bufferA = Buffer.from(a, "hex");
  const bufferB = Buffer.from(b, "hex");

  return timingSafeEqual(bufferA, bufferB);
}

export async function POST(request) {
  let session;

  try {
    if (!RP_ID || !ORIGIN) {
      return NextResponse.json(
        { success: false, message: "WebAuthn configuration is missing." },
        { status: 500 }
      );
    }

    if (request.headers.get("origin") !== ORIGIN) {
      return NextResponse.json(
        { success: false, message: "Invalid request origin." },
        { status: 403 }
      );
    }
    // Rate limit by IP
const ip = getClientIp(request);

const ipBlocked = await enforceRateLimit(request, [
  {
    namespace: "register-verify-ip",
    identifier: ip,
    limit: 5,
    window: "15 m",
  },
]);

if (ipBlocked) return ipBlocked;

    const body = await request.json();
    const { username, token, response } = body;

    if (
      !["mother", "father"].includes(username) ||
      typeof token !== "string" ||
      token.length < 20 ||
      token.length > 200 ||
      !response ||
      typeof response !== "object"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid registration details." },
        { status: 400 }
      );
    }
    // Rate limit by account
const accountBlocked = await enforceRateLimit(request, [
  {
    namespace: "register-verify-account",
    identifier: username,
    limit: 3,
    window: "15 m",
  },
]);

if (accountBlocked) return accountBlocked;

    await connectDB();

    const submittedHash = hashToken(token);

    const user = await User.findOne({ username }).select(
      "+setupTokenHash +setupTokenExpiresAt"
    );

    if (
      !user ||
      user.passkeyEnrollmentComplete ||
      !user.setupTokenHash ||
      !user.setupTokenExpiresAt ||
      user.setupTokenExpiresAt <= new Date() ||
      !safeCompare(submittedHash, user.setupTokenHash)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired enrollment." },
        { status: 401 }
      );
    }

    const savedChallenge = await RegistrationChallenge.findOne({
      user: user._id,
      enrollmentTokenHash: submittedHash,
      expiresAt: { $gt: new Date() },
    });

    if (!savedChallenge) {
      return NextResponse.json(
        { success: false, message: "Registration challenge expired or missing." },
        { status: 400 }
      );
    }

    // Verify the device's cryptographic registration response.
    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: savedChallenge.challenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json(
        { success: false, message: "Passkey verification failed." },
        { status: 400 }
      );
    }

    const {
      credential,
      credentialDeviceType,
      credentialBackedUp,
    } = verification.registrationInfo;

    // All three database changes must succeed together.
    // MongoDB Atlas supports transactions on replica sets.
    session = await User.startSession();

    await session.withTransaction(async () => {
      // Consume this exact challenge once.
      const consumedChallenge =
        await RegistrationChallenge.findOneAndDelete({
          _id: savedChallenge._id,
          user: user._id,
          challenge: savedChallenge.challenge,
          enrollmentTokenHash: submittedHash,
          expiresAt: { $gt: new Date() },
        }).session(session);

      if (!consumedChallenge) {
        throw new Error("CHALLENGE_ALREADY_USED");
      }

      // Consume the enrollment token exactly once.
      const updatedUser = await User.updateOne(
        {
          _id: user._id,
          passkeyEnrollmentComplete: false,
          setupTokenHash: submittedHash,
          setupTokenExpiresAt: { $gt: new Date() },
        },
        {
          $set: {
            passkeyEnrollmentComplete: true,
            setupTokenHash: null,
            setupTokenExpiresAt: null,
          },
        },
        { session }
      );

      if (updatedUser.modifiedCount !== 1) {
        throw new Error("ENROLLMENT_ALREADY_COMPLETED");
      }

      // Save the verified passkey.
     // Remove old passkeys registered on previous domains.
await Passkey.deleteMany(
  { user: user._id },
  { session }
);

// Save the newly verified production passkey.
await Passkey.create(
  [
    {
      user: user._id,
      credentialID: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter,
      transports: credential.transports || [],
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
    },
  ],
  { session }
);
    });

    return NextResponse.json({
      success: true,
      message: "Passkey registered successfully.",
    });
  } catch (error) {
    console.error("Passkey registration verification error:", error);

    const isConflict = [
      "CHALLENGE_ALREADY_USED",
      "ENROLLMENT_ALREADY_COMPLETED",
    ].includes(error.message);

    return NextResponse.json(
      {
        success: false,
        message: isConflict
          ? "This registration has already been used. Start again if needed."
          : "Could not verify passkey registration.",
      },
      { status: isConflict ? 409 : 400 }
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
