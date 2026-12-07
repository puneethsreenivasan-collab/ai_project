import mongoose from "mongoose";

const userProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    batch: { type: String, default: "" },
    course: { type: String, default: "" },
    domain: {
      type: String,
      enum: ["", "frontend", "python", "java", "mongodb", "sql"],
      default: "",
    },
  },
  { timestamps: true },
);

export default mongoose.model("UserProfile", userProfileSchema);
