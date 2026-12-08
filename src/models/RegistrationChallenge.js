
import mongoose from "mongoose";

const registrationChallengeSchema = new mongoose.Schema(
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
    enrollmentTokenHash: {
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

registrationChallengeSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const RegistrationChallenge =
  mongoose.models.RegistrationChallenge ||
  mongoose.model("RegistrationChallenge", registrationChallengeSchema);

export default RegistrationChallenge;
