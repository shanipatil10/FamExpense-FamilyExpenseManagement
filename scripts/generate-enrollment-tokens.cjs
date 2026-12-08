
const mongoose = require("mongoose");
const { randomBytes, createHash } = require("crypto");

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is missing from .env.local");
}

const userSchema = new mongoose.Schema({
  username: String,
  displayName: String,
  setupTokenHash: {
    type: String,
    default: null,
    select: false,
  },
  setupTokenExpiresAt: {
    type: Date,
    default: null,
    select: false,
  },
  passkeyEnrollmentComplete: {
    type: Boolean,
    default: false,
  },
});

const User =
  mongoose.models.User || mongoose.model("User", userSchema);

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

async function generateTokens() {
  try {
    await mongoose.connect(MONGODB_URI);

    for (const username of ["mother", "father"]) {
      const user = await User.findOne({ username }).select(
        "+setupTokenHash"
      );

      if (!user) {
        throw new Error(`Account not found: ${username}`);
      }

      if (user.passkeyEnrollmentComplete) {
        console.log(`${username}: passkey already registered. Skipped.`);
        continue;
      }

      if (user.setupTokenHash) {
        console.log(
          `${username}: an enrollment token already exists. Skipped.`
        );
        continue;
      }

      const token = randomBytes(32).toString("base64url");

      user.setupTokenHash = hashToken(token);
      user.setupTokenExpiresAt = new Date(
        Date.now() + 48 * 60 * 60 * 1000
      );

      await user.save();

      console.log(`\n${user.displayName} enrollment token:`);
      console.log(token);
      console.log("Valid for 48 hours.");
    }

    console.log("\nToken generation completed.");
    console.log("Keep these tokens private. They are shown only once.");
  } catch (error) {
    console.error("Token generation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

generateTokens();
