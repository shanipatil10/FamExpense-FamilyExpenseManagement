
import { NextResponse } from "next/server";

import connectDB from "@/lib/mongodb";
import Session from "@/models/Session";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { createHash } from "crypto";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const origin = request.headers.get("origin");

    if (origin !== process.env.WEBAUTHN_ORIGIN) {
      return NextResponse.json(
        { success: false, message: "Invalid request origin." },
        { status: 403 }
      );
    }

    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

    if (token) {
      const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");

      await connectDB();

      await Session.deleteOne({ tokenHash });
    }

    const response = NextResponse.json({
      success: true,
      message: "Logged out successfully.",
    });

    response.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error("Logout error:", error);

    return NextResponse.json(
      { success: false, message: "Could not log out." },
      { status: 500 }
    );
  }
}
