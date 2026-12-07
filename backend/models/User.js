import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"]
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters long"],
      select: false
    },
    role: {
      type: String,
      enum: [
        "Admin",
        "Reporting Manager",
        "Trainer",
        "Mentor",
        "Support Mentor",
        "Placement Team",
        "Student"
      ],
      default: "Student"
    },
    isActive: { type: Boolean, default: true },
    customAiConfig: {
      apiKey: { type: String, default: "", select: false },
      model: { type: String, default: "auto" }
    }
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
