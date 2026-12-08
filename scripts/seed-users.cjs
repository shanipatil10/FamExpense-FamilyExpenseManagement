
const mongoose = require("mongoose");
const { randomUUID } = require("crypto");

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is missing from .env.local");
}

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      enum: ["mother", "father"],
      lowercase: true,
      trim: true,
    },
    displayName: {
      type: String,
      required: true,
      enum: ["Mother", "Father"],
    },
    role: {
      type: String,
      required: true,
      enum: ["mother", "father"],
    },
    webAuthnUserID: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

const User =
  mongoose.models.User || mongoose.model("User", userSchema);

async function seedUsers() {
  try {
    await mongoose.connect(MONGODB_URI);

    console.log("Connected to MongoDB.");

    const accounts = [
      {
        username: "mother",
        displayName: "Mother",
        role: "mother",
      },
      {
        username: "father",
        displayName: "Father",
        role: "father",
      },
    ];

    for (const account of accounts) {
      const existingUser = await User.findOne({
        username: account.username,
      });

      if (existingUser) {
        console.log(`${account.displayName} account already exists.`);
        continue;
      }

      await User.create({
        ...account,
        webAuthnUserID: randomUUID(),
      });

      console.log(`${account.displayName} account created.`);
    }

    console.log("Account initialization completed.");
  } catch (error) {
    console.error("Account initialization failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedUsers();
