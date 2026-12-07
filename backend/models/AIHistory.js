import mongoose from "mongoose";

const aiHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    actionType: {
      type: String,
      enum: ["description", "prioritize", "daily-plan", "summary", "chat"],
      required: true
    },
    prompt: {
      type: String,
      required: true
    },
    response: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    }
  },
  {
    timestamps: true
  }
);

aiHistorySchema.index({ userId: 1, createdAt: -1 });

const AIHistory = mongoose.model("AIHistory", aiHistorySchema);

export default AIHistory;
