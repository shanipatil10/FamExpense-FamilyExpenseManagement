
import { createHash } from "crypto";
import { cookies } from "next/headers";

import connectDB from "@/lib/mongodb";
import Session from "@/models/Session";
import User from "@/models/User";

export const SESSION_COOKIE_NAME = "famexpense_session";

export async function getAuthenticatedUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!token) return null;

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    await connectDB();

    const session = await Session.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    }).populate({ path: "user", model: User });

    if (!session || !session.user) return null;

    return {
      id: session.user._id.toString(),
      username: session.user.username,
      role: session.user.role,
      displayName: session.user.displayName,
    };
  } catch (error) {
    console.error("Authentication lookup error:", error);
    return null;
  }
}

export async function requireRole(role) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return { authorized: false, user: null, status: 401 };
  }

  if (user.role !== role) {
    return { authorized: false, user, status: 403 };
  }

  return { authorized: true, user, status: 200 };
}
