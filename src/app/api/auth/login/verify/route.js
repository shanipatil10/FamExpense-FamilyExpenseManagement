
import { NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import {
  enforceRateLimit,
  getClientIp,
} from "@/lib/rate-limit";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";

import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Passkey from "@/models/Passkey";
import Session from "@/models/Session";
import AuthenticationChallenge from "@/models/AuthenticationChallenge";

export const runtime = "nodejs";

const RP_ID = process.env.WEBAUTHN_RP_ID;
const ORIGIN = process.env.WEBAUTHN_ORIGIN;

export async function POST(request) {
  let dbSession;

  try {
    // 1. Check WebAuthn configuration
    if (!RP_ID || !ORIGIN) {
      return NextResponse.json(
        { success: false, message: "WebAuthn configuration is missing." },
        { status: 500 }
      );
    }

    // 2. Validate request origin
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
    namespace: "login-verify-ip",
    identifier: ip,
    limit: 10,
    window: "15 m",
  },
]);

if (ipBlocked) return ipBlocked;
    // 3. Validate request data
    const body = await request.json();
    const { username, response } = body;

    if (
      !["mother", "father"].includes(username) ||
      !response ||
      typeof response !== "object" ||
      typeof response.id !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid login details." },
        { status: 400 }
      );
    }
    // Rate limit by account
const accountBlocked = await enforceRateLimit(request, [
  {
    namespace: "login-verify-account",
    identifier: username,
    limit: 5,
    window: "15 m",
  },
]);

if (accountBlocked) return accountBlocked;

    await connectDB();

    // 4. Find the user
    const user = await User.findOne({ username });

    if (!user || !user.passkeyEnrollmentComplete) {
      return NextResponse.json(
        { success: false, message: "Account not found or not registered." },
        { status: 404 }
      );
    }

    // 5. Find an active authentication challenge
    const savedChallenge = await AuthenticationChallenge.findOne({
      user: user._id,
      expiresAt: { $gt: new Date() },
    });

    if (!savedChallenge) {
      return NextResponse.json(
        { success: false, message: "Login challenge expired. Try again." },
        { status: 400 }
      );
    }

    // 6. Find the user's registered passkey
    const passkey = await Passkey.findOne({
      user: user._id,
      credentialID: response.id,
    });

    if (!passkey) {
      return NextResponse.json(
        {
          success: false,
          message: "This passkey is not registered to this account.",
        },
        { status: 401 }
      );
    }

    // 7. Verify the passkey authentication
    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: savedChallenge.challenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      credential: {
        id: passkey.credentialID,
        publicKey: new Uint8Array(
          Buffer.from(passkey.publicKey, "base64url")
        ),
        counter: passkey.counter,
        transports: passkey.transports,
      },
      requireUserVerification: true,
    });

    if (!verification.verified) {
      return NextResponse.json(
        { success: false, message: "Passkey verification failed." },
        { status: 401 }
      );
    }

    // 8. Generate a secure session token
    const sessionToken = randomBytes(32).toString("base64url");

    const sessionTokenHash = createHash("sha256")
      .update(sessionToken)
      .digest("hex");

    const sessionExpiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    );

    // 9. Atomically consume challenge, update passkey and create session
    dbSession = await User.startSession();

    await dbSession.withTransaction(async () => {
      const consumedChallenge =
        await AuthenticationChallenge.findOneAndDelete({
          _id: savedChallenge._id,
          user: user._id,
          challenge: savedChallenge.challenge,
          expiresAt: { $gt: new Date() },
        }).session(dbSession);

      if (!consumedChallenge) {
        throw new Error("CHALLENGE_ALREADY_USED");
      }

      const updatedPasskey = await Passkey.updateOne(
        {
          _id: passkey._id,
          counter: passkey.counter,
        },
        {
          $set: {
            counter: verification.authenticationInfo.newCounter,
          },
        },
        { session: dbSession }
      );

      if (updatedPasskey.matchedCount !== 1) {
        throw new Error("PASSKEY_COUNTER_UPDATE_FAILED");
      }

      await Session.create(
        [
          {
            user: user._id,
            tokenHash: sessionTokenHash,
            expiresAt: sessionExpiresAt,
          },
        ],
        { session: dbSession }
      );
    });

    // 10. Send the session token in a secure cookie
    const responseData = NextResponse.json({
      success: true,
      message: "Login successful.",
      user: {
        username: user.username,
        displayName: user.displayName,
        role: user.role,
      },
    });

    responseData.cookies.set("famexpense_session", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      expires: sessionExpiresAt,
    });

    return responseData;
  } catch (error) {
    console.error("Login verification error:", error);

    const isConflict = [
      "CHALLENGE_ALREADY_USED",
      "PASSKEY_COUNTER_UPDATE_FAILED",
    ].includes(error.message);

    return NextResponse.json(
      {
        success: false,
        message: isConflict
          ? "This login attempt is no longer valid. Please try again."
          : "Could not verify passkey login.",
      },
      { status: isConflict ? 409 : 400 }
    );
  } finally {
    if (dbSession) {
      await dbSession.endSession();
    }
  }
}
