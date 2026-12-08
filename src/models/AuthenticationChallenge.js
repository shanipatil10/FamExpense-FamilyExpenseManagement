
import mongoose from "mongoose";

const authenticationChallengeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    challenge: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

authenticationChallengeSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const AuthenticationChallenge =
  mongoose.models.AuthenticationChallenge ||
  mongoose.model(
    "AuthenticationChallenge",
    authenticationChallengeSchema
  );

export default AuthenticationChallenge;
