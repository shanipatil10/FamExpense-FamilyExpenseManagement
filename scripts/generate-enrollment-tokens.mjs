
import mongoose from "mongoose";
import { randomBytes, createHash } from "node:crypto";

import connectDB from "../src/lib/mongodb.js";
import User from "../src/models/User.js";
import RegistrationChallenge from "../src/models/RegistrationChallenge.js";

const usernames = ["mother", "father"];

function generateToken() {
  return randomBytes(32).toString("base64url");
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

async function main() {
  let session;

  try {
    await connectDB();

    const users = await User.find({
      username: { $in: usernames },
    });

    if (users.length !== 2) {
      throw new Error("Could not find both Mother and Father accounts.");
    }

    const tokens = usernames.map((username) => ({
      username,
      token: generateToken(),
    }));

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      for (const item of tokens) {
        const user = users.find(
          (u) => u.username === item.username
        );

        const result = await User.updateOne(
          { _id: user._id },
          {
            $set: {
              passkeyEnrollmentComplete: false,
              setupTokenHash: hashToken(item.token),
              setupTokenExpiresAt: new Date(
                Date.now() + 48 * 60 * 60 * 1000
              ),
            },
          },
          { session }
        );

        if (result.modifiedCount !== 1) {
          throw new Error(
            `Could not update ${item.username} enrollment.`
          );
        }
      }

      await RegistrationChallenge.deleteMany(
        { user: { $in: users.map((user) => user._id) } },
        { session }
      );
    });

    console.log("\nEnrollment tokens generated successfully.\n");
    console.log("MOTHER TOKEN:", tokens[0].token);
    console.log("\nFATHER TOKEN:", tokens[1].token);
    console.log("\nEach token expires in 48 hours.");
    console.log("Save them securely. They will not be shown again.\n");
  } finally {
    if (session) {
      await session.endSession();
    }

    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Token generation failed:", error.message);
  process.exitCode = 1;
});
