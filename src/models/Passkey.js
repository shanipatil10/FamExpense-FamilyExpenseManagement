
import mongoose from "mongoose";

const passkeySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    credentialID: {
      type: String,
      required: true,
      unique: true,
    },
    // Store the public key as Base64URL text, not MongoDB binary.
    publicKey: {
      type: String,
      required: true,
    },
    counter: {
      type: Number,
      required: true,
      default: 0,
    },
    transports: {
      type: [String],
      default: [],
    },
    deviceType: {
      type: String,
      enum: ["singleDevice", "multiDevice"],
      required: true,
    },
    backedUp: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Passkey =
  mongoose.models.Passkey ||
  mongoose.model("Passkey", passkeySchema);

export default Passkey;
