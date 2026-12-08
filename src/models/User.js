
import mongoose from "mongoose";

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

    // One-time passkey enrollment protection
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
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
