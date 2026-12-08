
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

import { generateRegistrationOptions } from "@simplewebauthn/server";

export const runtime = "nodejs";

const RP_NAME = process.env.WEBAUTHN_RP_NAME;
const RP_ID = process.env.WEBAUTHN_RP_ID;
const ORIGIN = process.env.WEBAUTHN_ORIGIN;

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function safeCompare(a, b) {
  if (
    typeof a !== "string" ||
    typeof b !== "string" ||
    !/^[a-f0-9]{64}$/i.test(a) ||
    !/^[a-f0-9]{64}$/i.test(b)
  ) {
    return false;
  }

  const bufferA = Buffer.from(a, "hex");
  const bufferB = Buffer.from(b, "hex");

  return timingSafeEqual(bufferA, bufferB);
}

export async function POST(request) {
  try {
    if (!RP_NAME || !RP_ID || !ORIGIN) {
      return NextResponse.json(
        { success: false, message: "WebAuthn configuration is missing." },
        { status: 500 }
      );
    }

    // Only accept requests from our configured website.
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
    namespace: "register-options-ip",
    identifier: ip,
    limit: 5,
    window: "15 m",
  },
]);

if (ipBlocked) return ipBlocked;

    const body = await request.json();
    const username = body.username;
    const token = body.token;

    if (
      !["mother", "father"].includes(username) ||
      typeof token !== "string" ||
      token.length < 20 ||
      token.length > 200
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid enrollment details." },
        { status: 400 }
      );
    }
// Rate limit by account
const accountBlocked = await enforceRateLimit(request, [
  {
    namespace: "register-options-account",
    identifier: username,
    limit: 3,
    window: "15 m",
  },
]);

if (accountBlocked) return accountBlocked;
    await connectDB();

    const user = await User.findOne({ username }).select(
      "+setupTokenHash +setupTokenExpiresAt"
    );

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Invalid enrollment details." },
        { status: 400 }
      );
    }

    if (user.passkeyEnrollmentComplete) {
      return NextResponse.json(
        { success: false, message: "Passkey enrollment is already complete." },
        { status: 409 }
      );
    }

    const submittedHash = hashToken(token);

    if (
      !user.setupTokenHash ||
      !user.setupTokenExpiresAt ||
      user.setupTokenExpiresAt <= new Date() ||
      !safeCompare(submittedHash, user.setupTokenHash)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired enrollment token." },
        { status: 401 }
      );
    }

    const existingPasskeys = await Passkey.find({ user: user._id });

    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID: RP_ID,

      userID: new TextEncoder().encode(user.webAuthnUserID),
      userName: user.username,
      userDisplayName: user.displayName,

      attestationType: "none",

      excludeCredentials: existingPasskeys.map((passkey) => ({
        id: passkey.credentialID,
        transports: passkey.transports,
      })),

      authenticatorSelection: {
        residentKey: "required",
        userVerification: "required",
      },

      timeout: 60000,
    });

    // The challenge expires after 5 minutes.
    await RegistrationChallenge.findOneAndUpdate(
      { user: user._id },
      {
        challenge: options.challenge,
        enrollmentTokenHash: submittedHash,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
      { upsert: true, new: true, runValidators: true }
    );

    return NextResponse.json({
      success: true,
      options,
    });
  } catch (error) {
    console.error("Registration options error:", error);

    return NextResponse.json(
      { success: false, message: "Could not start passkey registration." },
      { status: 500 }
    );
  }
}
