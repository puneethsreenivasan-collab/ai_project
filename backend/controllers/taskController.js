import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import Task from "../models/Task.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SUBMISSIONS_DIR = path.join(__dirname, "..", "uploads", "submissions");
import {
  buildTaskFilter,
  getTaskByIdWithAccess,
  getTaskVisibilityScope,
  MANAGER_ROLES
} from "../services/taskService.js";
import { verifySubmissionWithAI } from "../services/geminiService.js";
import { createNotification, sendReviewNotification } from "../services/notificationService.js";

/**
 * Helper to fetch user AI config for auto-verification
 */
const getUserAIConfig = async (userId) => {
  const user = await User.findById(userId).select("+customAiConfig.apiKey");
  return {
    apiKey: user?.customAiConfig?.apiKey || "",
    model: user?.customAiConfig?.model || process.env.GEMINI_MODEL || "gemini-3.8-flash"
  };
};

/**
 * Create a new task
 * POST /api/tasks
 */
export const createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    priority,
    dueDate,
    tags,
    estimatedHours,
    assignedTo,
    assignedRole,
    batch,
    taskType
  } = req.body;

  const task = await Task.create({
    userId: req.user.userId,
    assignedTo: assignedTo || null,
    title,
    description,
    category,
    priority,
    dueDate,
    tags,
    estimatedHours,
    assignedRole: assignedRole || "General",
    batch: batch ? batch.trim() : "",
    taskType: taskType || "General"
  });

  const populated = await Task.findById(task._id)
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch");

  res.status(201).json({
    success: true,
    message: "Task created successfully",
    task: populated
  });
});

/**
 * Get all visible tasks for the logged in user with filtering, search, sorting and pagination
 * GET /api/tasks
 */
export const getTasks = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    sortBy = "createdAt",
    sortOrder = "desc"
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const filter = await buildTaskFilter(req.user.userId, req.query);

  const sortDirection = sortOrder === "asc" ? 1 : -1;
  const sortOptions = { [sortBy]: sortDirection };

  const [tasks, totalTasks] = await Promise.all([
    Task.find(filter)
      .populate("userId", "name email role")
      .populate("assignedTo", "name email role batch")
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Task.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    total: totalTasks,
    page: pageNum,
    totalPages: Math.ceil(totalTasks / limitNum),
    limit: limitNum,
    tasks
  });
});

/**
 * Get single task by ID
 * GET /api/tasks/:id
 */
export const getTask = asyncHandler(async (req, res) => {
  const task = await getTaskByIdWithAccess(req.params.id, req.user.userId);

  res.status(200).json({
    success: true,
    task
  });
});

/**
 * Update task
 * PUT /api/tasks/:id
 */
export const updateTask = asyncHandler(async (req, res) => {
  const actor = await User.findById(req.user.userId).select("role").lean();
  if (actor?.role === "Student") {
    throw new ApiError(403, "Students cannot edit or update tasks. Please submit your work for review.");
  }

  const allowedFields = [
    "title",
    "description",
    "category",
    "priority",
    "status",
    "dueDate",
    "tags",
    "estimatedHours",
    "assignedTo",
    "assignedRole",
    "batch",
    "taskType",
    "submissionUrl",
    "submissionNotes",
    "reviewFeedback"
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = field === "assignedTo" && !req.body[field] ? null : req.body[field];
    }
  }

  if (updates.status === "Completed") {
    updates.completedAt = new Date();
  } else if (updates.status && updates.status !== "Completed") {
    updates.completedAt = null;
  }

  const scope = await getTaskVisibilityScope(req.user.userId);
  const query = Object.keys(scope).length > 0
    ? { $and: [{ _id: req.params.id }, scope] }
    : { _id: req.params.id };

  const task = await Task.findOneAndUpdate(query, updates, {
    new: true,
    runValidators: true
  })
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch");

  if (!task) {
    throw new ApiError(404, "Task not found or access denied");
  }

  res.status(200).json({
    success: true,
    message: "Task updated successfully",
    task
  });
});

/**
 * Update task status
 * PATCH /api/tasks/:id/status
 */
export const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const updates = {
    status,
    completedAt: status === "Completed" ? new Date() : null
  };

  const scope = await getTaskVisibilityScope(req.user.userId);
  const query = Object.keys(scope).length > 0
    ? { $and: [{ _id: req.params.id }, scope] }
    : { _id: req.params.id };

  const task = await Task.findOneAndUpdate(query, updates, {
    new: true,
    runValidators: true
  })
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch");

  if (!task) {
    throw new ApiError(404, "Task not found or access denied");
  }

  res.status(200).json({
    success: true,
    message: `Task status updated to ${status}`,
    task
  });
});

/**
 * Student submits task for review — AI auto-verifies the URL and content,
 * then sends the result back automatically.
 * PATCH /api/tasks/:id/submit
 */
export const submitTask = asyncHandler(async (req, res) => {
  const { submissionUrl, submissionNotes, files = [] } = req.body;

  const scope = await getTaskVisibilityScope(req.user.userId);
  const query = Object.keys(scope).length > 0
    ? { $and: [{ _id: req.params.id }, scope] }
    : { _id: req.params.id };

  // Save any uploaded PDF / DOC / DOCX / PPT / PPTX / ZIP / image files
  const savedFiles = [];
  if (Array.isArray(files) && files.length > 0) {
    await fs.mkdir(SUBMISSIONS_DIR, { recursive: true });
    for (const f of files.slice(0, 5)) {
      if (!f?.fileName || !f?.dataBase64) continue;
      const safeOriginal = path
        .basename(String(f.fileName))
        .replace(/[^a-zA-Z0-9._-]/g, "_");
      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeOriginal}`;
      const base64Body = String(f.dataBase64).replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(base64Body, "base64");
      await fs.writeFile(path.join(SUBMISSIONS_DIR, uniqueName), buffer);
      savedFiles.push({
        fileName: f.fileName,
        fileUrl: `/uploads/submissions/${uniqueName}`,
        mimeType: f.mimeType || "application/octet-stream",
        size: buffer.length
      });
    }
  }

  // First update: mark as submitted (Under Review)
  const updates = {
    status: "Under Review",
    submissionUrl: submissionUrl || "",
    submissionNotes: submissionNotes || "",
    submittedAt: new Date()
  };
  if (savedFiles.length > 0) {
    updates.submissionFiles = savedFiles;
  }

  let task = await Task.findOneAndUpdate(query, updates, {
    new: true,
    runValidators: true
  })
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch")
    .populate("reviewedBy", "name email role");

  if (!task) {
    throw new ApiError(404, "Task not found or access denied");
  }

  // Step 2: Automatically run AI verification
  let aiVerification = null;
  try {
    const aiConfig = await getUserAIConfig(req.user.userId);
    aiVerification = await verifySubmissionWithAI(task, aiConfig);

    const isApproved = aiVerification.overallVerdict === "Approved";

    // Update the task with AI review results
    const reviewUpdates = {
      status: isApproved ? "Completed" : "Needs Revision",
      reviewFeedback: `🤖 AI Auto-Review: ${aiVerification.autoFeedback || "Review completed."}`,
      reviewedAt: new Date(),
      completedAt: isApproved ? new Date() : null
    };

    task = await Task.findByIdAndUpdate(task._id, reviewUpdates, {
      new: true,
      runValidators: true
    })
      .populate("userId", "name email role")
      .populate("assignedTo", "name email role batch")
      .populate("reviewedBy", "name email role");

    // Send automatic notification to the student
    await sendReviewNotification(task, aiVerification.overallVerdict, aiVerification.autoFeedback);

  } catch (aiErr) {
    // If AI verification fails, the task stays "Under Review" for manual review
    console.warn("[AI Auto-Verify] Failed, task stays Under Review for manual review:", aiErr.message);

    // Notify mentors that the task needs manual review
    const mentorNotification = `📋 New submission for "${task.title}" requires manual review. AI auto-verification was unavailable.`;

    // Find mentors/trainers to notify
    const reviewers = await User.find({
      role: { $in: ["Trainer", "Support Mentor", "Mentor"] },
      isActive: true
    }).select("_id").lean();

    for (const reviewer of reviewers) {
      await createNotification(reviewer._id, task._id, mentorNotification, "system");
    }
  }

  const statusMessage = aiVerification
    ? aiVerification.overallVerdict === "Approved"
      ? "✅ Task submitted and AI-verified! Your submission has been approved automatically."
      : "⚠️ Task submitted and AI-reviewed. Some revisions are needed — check the feedback below."
    : "📋 Task submitted for review! Trainer / Support Mentor will review your submission.";

  res.status(200).json({
    success: true,
    message: statusMessage,
    task,
    aiVerification: aiVerification || null
  });
});

/**
 * Trainer / Support Mentor reviews completed student task (Approve or Needs Revision)
 * PATCH /api/tasks/:id/review
 */
export const reviewTask = asyncHandler(async (req, res) => {
  const { status, reviewFeedback } = req.body;

  if (!["Completed", "Needs Revision"].includes(status)) {
    throw new ApiError(400, "Review status must be 'Completed' (Approved) or 'Needs Revision'");
  }

  const updates = {
    status,
    reviewFeedback: reviewFeedback || "",
    reviewedBy: req.user.userId,
    reviewedAt: new Date(),
    completedAt: status === "Completed" ? new Date() : null
  };

  const task = await Task.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true
  })
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch")
    .populate("reviewedBy", "name email role");

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  // Automatically notify the student about the review
  await sendReviewNotification(task, status, reviewFeedback);

  res.status(200).json({
    success: true,
    message: status === "Completed" ? "Task approved and marked Completed!" : "Revision requested from student.",
    task
  });
});

/**
 * Delete a task (Creator or Admin / Reporting Manager)
 * DELETE /api/tasks/:id
 */
export const deleteTask = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).select("role").lean();
  if (user?.role === "Student") {
    throw new ApiError(403, "Students cannot delete tasks.");
  }
  const isManager = user && MANAGER_ROLES.includes(user.role);

  const query = isManager
    ? { _id: req.params.id }
    : { _id: req.params.id, userId: req.user.userId };

  const task = await Task.findOneAndDelete(query);

  if (!task) {
    throw new ApiError(404, "Task not found or only creator/manager can delete it");
  }

  res.status(200).json({
    success: true,
    message: "Task deleted successfully"
  });
});

/**
 * Seed realistic Enterprise Training & Placement workflow demo data
 * POST /api/tasks/seed-demo
 */
export const seedEnterpriseDemoData = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const now = new Date();

  const demoTasks = [
    {
      userId,
      title: "Finalize AI-Integrated MERN Full-Stack Curriculum 2026",
      description: "Reporting Manager Directive to Trainers: Audit module schedules, verify Gemini LLM integration exercises, and deploy lab guides.",
      category: "Work",
      priority: "High",
      status: "Completed",
      assignedRole: "Trainer",
      batch: "Batch 2026-A",
      taskType: "Curriculum",
      dueDate: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      completedAt: now,
      estimatedHours: 8,
      tags: ["manager-directive", "curriculum", "mern"]
    },
    {
      userId,
      title: "Batch 2026-A: Implement TaskFlow AI Backend with JWT & Gemini API",
      description: "Trainer Assignment for Batch 2026-A Students: Build secure Express REST API with bcryptjs, JWT cookies, Mongoose schemas, and Gemini SDK.",
      category: "Study",
      priority: "High",
      status: "Under Review",
      assignedRole: "Student",
      batch: "Batch 2026-A",
      taskType: "Student Assignment",
      submissionUrl: "https://github.com/student/taskflow-backend",
      submissionNotes: "Implemented all routes, JWT verification middleware, and Gemini service. Ready for Support Mentor / Trainer review!",
      submittedAt: new Date(now.getTime() - 4 * 60 * 60 * 1000),
      dueDate: new Date(now.getTime() + 48 * 60 * 60 * 1000),
      estimatedHours: 12,
      tags: ["batch-2026-a", "student-assignment", "backend", "submitted"]
    },
    {
      userId,
      title: "Batch 2026-A: Architecture Review & Code Quality Clinic",
      description: "Mentor Guidance: Conduct 1-on-1 GitHub PR reviews, evaluate database indexing strategies, and review clean coding standards.",
      category: "Work",
      priority: "Medium",
      status: "Needs Revision",
      assignedRole: "Student",
      batch: "Batch 2026-A",
      taskType: "Mentorship",
      reviewFeedback: "Support Mentor Review: Authentication works well, but please add input validation for due dates and handle JWT expiration gracefully.",
      reviewedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      dueDate: new Date(now.getTime() + 72 * 60 * 60 * 1000),
      estimatedHours: 6,
      tags: ["mentorship", "needs-revision", "batch-2026-a"]
    },
    {
      userId,
      title: "Batch 2026-A: Evening Debugging & MongoDB Atlas Support Lab",
      description: "Support Mentor Action: Resolve student environment setup blockers, CORS errors, and TLS/Atlas connection issues.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Support Mentor",
      batch: "Batch 2026-A",
      taskType: "Support Session",
      dueDate: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      estimatedHours: 4,
      tags: ["support-mentor", "debugging", "batch-2026-a"]
    },
    {
      userId,
      title: "Batch 2026-A: Technical Mock Interviews - DSA & System Design",
      description: "Placement Team Action: Conduct 45-minute technical mock interviews covering Trees, DP, and React system design.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Placement Team",
      batch: "Batch 2026-A",
      taskType: "Mock Interview",
      dueDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
      estimatedHours: 8,
      tags: ["placement", "mock-interview", "dsa"]
    },
    {
      userId,
      title: "Initiate Tier-1 Campus Recruitment Drives for 2026 Batches",
      description: "Reporting Manager & Placement Goal: Coordinate with enterprise tech partners for upcoming campus hiring drives.",
      category: "Work",
      priority: "High",
      status: "In Progress",
      assignedRole: "Placement Team",
      batch: "All Batches",
      taskType: "Placement Drive",
      dueDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      estimatedHours: 16,
      tags: ["placement-drive", "corporate"]
    },
    {
      userId,
      title: "Batch 2026-B: React 18 Component Architecture & MUI Design System",
      description: "Trainer Assignment for Batch 2026-B Students: Build responsive dashboard layout utilizing Material UI, Context API, and Axios.",
      category: "Study",
      priority: "Medium",
      status: "Todo",
      assignedRole: "Student",
      batch: "Batch 2026-B",
      taskType: "Student Assignment",
      dueDate: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000),
      estimatedHours: 8,
      tags: ["batch-2026-b", "react", "mui"]
    },
    {
      userId,
      title: "Q2 Training Velocity, Mentor Support & Placement Audit",
      description: "Reporting Manager Review: Track completion rates across Students, Mentors, Support Mentors, and Trainers.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Reporting Manager",
      batch: "All Batches",
      taskType: "General",
      dueDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      estimatedHours: 4,
      tags: ["reporting-manager", "audit", "governance"]
    }
  ];

  await Task.deleteMany({ userId });
  const created = await Task.insertMany(demoTasks);

  res.status(201).json({
    success: true,
    message: "Enterprise training & placement workflow demo loaded successfully!",
    count: created.length,
    tasks: created
  });
});
