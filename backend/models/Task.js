import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    // Specific user this task is assigned to (optional; can also assign by role/batch)
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [150, "Title cannot exceed 150 characters"]
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    category: {
      type: String,
      enum: ["Work", "Personal", "Study", "Other"],
      default: "Work"
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium"
    },
    status: {
      type: String,
      enum: ["Todo", "In Progress", "Under Review", "Completed", "Needs Revision"],
      default: "Todo"
    },
    // Multi-tier hierarchy: Reporting Manager / Admin / CTO -> Trainers / Mentors / Support Mentors / Placement -> Students
    assignedRole: {
      type: String,
      enum: [
        "Reporting Manager",
        "Admin",
        "CTO",
        "Trainer",
        "Mentor",
        "Support Mentor",
        "Placement Team",
        "Student",
        "General"
      ],
      default: "General"
    },
    // Target Batch for educational assignment delivery (e.g., Batch 2026-A)
    batch: {
      type: String,
      trim: true,
      default: ""
    },
    // Type of task in training & placement lifecycle
    taskType: {
      type: String,
      enum: [
        "Curriculum",
        "Student Assignment",
        "Mock Interview",
        "Placement Drive",
        "Mentorship",
        "Support Session",
        "General"
      ],
      default: "General"
    },
    dueDate: {
      type: Date,
      required: [true, "Due date is required"]
    },
    tags: [
      {
        type: String,
        trim: true
      }
    ],
    estimatedHours: {
      type: Number,
      min: [0, "Estimated hours cannot be negative"],
      default: 1
    },
    completedAt: {
      type: Date,
      default: null
    },
    // Student assignment submission details
    submissionUrl: {
      type: String,
      trim: true,
      default: ""
    },
    submissionFiles: [
      {
        fileName: { type: String, trim: true },
        fileUrl: { type: String, trim: true },
        mimeType: { type: String, trim: true },
        size: { type: Number, default: 0 }
      }
    ],
    submissionNotes: {
      type: String,
      trim: true,
      default: ""
    },
    submittedAt: {
      type: Date,
      default: null
    },
    // Review by Trainer or Support Mentor
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    reviewFeedback: {
      type: String,
      trim: true,
      default: ""
    },
    reviewedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// High-performance compound indexes for user query patterns & batch filtering
taskSchema.index({ userId: 1, status: 1 });
taskSchema.index({ userId: 1, dueDate: 1 });
taskSchema.index({ userId: 1, priority: 1 });
taskSchema.index({ userId: 1, assignedRole: 1 });
taskSchema.index({ userId: 1, batch: 1 });

const Task = mongoose.model("Task", taskSchema);

export default Task;
