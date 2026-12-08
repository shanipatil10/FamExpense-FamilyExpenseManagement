
import { NextResponse } from "next/server";
import {
  enforceRateLimit,
  getClientIp,
} from "@/lib/rate-limit";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Passkey from "@/models/Passkey";
import AuthenticationChallenge from "@/models/AuthenticationChallenge";

import { generateAuthenticationOptions } from "@simplewebauthn/server";

export const runtime = "nodejs";

const RP_ID = process.env.WEBAUTHN_RP_ID;
const ORIGIN = process.env.WEBAUTHN_ORIGIN;

export async function POST(request) {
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
    // Rate limit by IP address
const ip = getClientIp(request);

const ipBlocked = await enforceRateLimit(request, [
  {
    namespace: "login-options-ip",
    identifier: ip,
    limit: 10,
    window: "15 m",
  },
]);

if (ipBlocked) return ipBlocked;

    const body = await request.json();
    const { username } = body;

    if (!["mother", "father"].includes(username)) {
      return NextResponse.json(
        { success: false, message: "Invalid account." },
        { status: 400 }
      );
    }
    // Rate limit by account
const accountBlocked = await enforceRateLimit(request, [
  {
    namespace: "login-options-account",
    identifier: username,
    limit: 5,
    window: "15 m",
  },
]);

if (accountBlocked) return accountBlocked;

    await connectDB();

    const user = await User.findOne({ username });

    if (!user || !user.passkeyEnrollmentComplete) {
      return NextResponse.json(
        { success: false, message: "Account is not registered." },
        { status: 404 }
      );
    }

    const passkeys = await Passkey.find({ user: user._id });

    if (passkeys.length === 0) {
      return NextResponse.json(
        { success: false, message: "No passkey found for this account." },
        { status: 404 }
      );
    }

    const options = await generateAuthenticationOptions({
      rpID: RP_ID,

      allowCredentials: passkeys.map((passkey) => ({
        id: passkey.credentialID,
        transports: passkey.transports,
      })),

      userVerification: "required",
      timeout: 60000,
    });

    await AuthenticationChallenge.findOneAndUpdate(
      { user: user._id },
      {
        challenge: options.challenge,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    return NextResponse.json({
      success: true,
      options,
    });
  } catch (error) {
    console.error("Login options error:", error);

    return NextResponse.json(
      { success: false, message: "Could not start passkey login." },
      { status: 500 }
    );
  }
}
