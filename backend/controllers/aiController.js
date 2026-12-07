import bcrypt from "bcryptjs";
import Task from "../models/Task.js";
import User from "../models/User.js";
import UserProfile from "../models/UserProfile.js";
import AIHistory from "../models/AIHistory.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getTaskVisibilityScope, MANAGER_ROLES } from "../services/taskService.js";
import {
  generateAIResponse,
  generateJSONResponse,
  testGeminiApiKey,
  parseTaskFromChat,
  verifySubmissionWithAI,
  discoverAvailableModels,
  resolveAIClientAndModel
} from "../services/geminiService.js";
import { createNotification, sendReviewNotification } from "../services/notificationService.js";

const VALID_CATEGORIES = ["Work", "Personal", "Study", "Other"];
const VALID_PRIORITIES = ["Low", "Medium", "High"];
const VALID_STATUSES = ["Todo", "In Progress", "Under Review", "Completed", "Needs Revision"];
const VALID_ROLES = [
  "Reporting Manager",
  "Admin",
  "CTO",
  "Trainer",
  "Mentor",
  "Support Mentor",
  "Placement Team",
  "Student",
  "General"
];
const VALID_TASK_TYPES = [
  "Curriculum",
  "Student Assignment",
  "Mock Interview",
  "Placement Drive",
  "Mentorship",
  "Support Session",
  "General"
];

const pickEnum = (val, allowed, fallback) => {
  if (!val || typeof val !== "string") return fallback;
  const match = allowed.find((a) => a.toLowerCase() === val.trim().toLowerCase());
  return match || fallback;
};

const parseSafeDueDate = (val) => {
  if (val) {
    const parsed = new Date(val);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
};

/**
 * Helper to fetch authenticated user's dynamic AI configuration
 */
const getUserAIConfig = async (userId) => {
  const user = await User.findById(userId).select("+customAiConfig.apiKey");
  return {
    apiKey: user?.customAiConfig?.apiKey || "",
    model: user?.customAiConfig?.model || process.env.GEMINI_MODEL || "auto"
  };
};

/**
 * 1. Generate Task Description & Actionable Breakdown
 * POST /api/ai/generate-description
 */
export const generateDescription = asyncHandler(async (req, res) => {
  const { title } = req.body;
  const aiConfig = await getUserAIConfig(req.user.userId);

  const prompt = `
You are a senior agile productivity coach and technical task architect.
Analyze the following task title and generate an actionable, structured task plan.

Task Title: "${title}"

Return ONLY a valid JSON object matching this exact structure:
{
  "description": "Clear and detailed paragraph explaining the task scope and goal",
  "actionableSteps": [
    "Step 1: Specific action",
    "Step 2: Specific action",
    "Step 3: Specific action",
    "Step 4: Specific action",
    "Step 5: Specific action"
  ],
  "estimatedHours": 2.5,
  "suggestedPriority": "Medium",
  "suggestedCategory": "Work",
  "suggestedTags": ["tag1", "tag2"]
}
Allowed priority: "Low", "Medium", "High".
Allowed category: "Work", "Personal", "Study", "Other".
`;

  const parsedResult = await generateJSONResponse(prompt, aiConfig);

  const history = await AIHistory.create({
    userId: req.user.userId,
    actionType: "description",
    prompt: `Generate description for: ${title}`,
    response: parsedResult
  });

  res.status(200).json({
    success: true,
    result: parsedResult,
    historyId: history._id
  });
});

/**
 * 2. Intelligent Task Prioritization
 * POST /api/ai/prioritize
 */
export const prioritizeTasks = asyncHandler(async (req, res) => {
  const aiConfig = await getUserAIConfig(req.user.userId);
  const scope = await getTaskVisibilityScope(req.user.userId);

  const tasks = await Task.find({
    ...scope,
    status: { $ne: "Completed" }
  })
    .select("title description priority category dueDate estimatedHours status assignedRole batch")
    .lean();

  if (tasks.length === 0) {
    return res.status(200).json({
      success: true,
      message: "No pending tasks found to prioritize.",
      result: []
    });
  }

  const prompt = `
You are an expert productivity consultant specializing in the Eisenhower Matrix and Agile prioritization.
Analyze the user's active pending tasks below:

Active Tasks:
${JSON.stringify(tasks, null, 2)}

Provide a ranked recommendation of which tasks the user should tackle first, considering:
1. Urgency (due dates approaching or overdue)
2. Declared priority
3. Estimated effort

Return ONLY a valid JSON array of ranked objects:
[
  {
    "taskId": "ID of task",
    "rank": 1,
    "title": "Title of task",
    "suggestedPriority": "High",
    "reasoning": "Clear explanation of why this must be done first"
  }
]
`;

  const rankedTasks = await generateJSONResponse(prompt, aiConfig);

  await AIHistory.create({
    userId: req.user.userId,
    actionType: "prioritize",
    prompt: `Prioritize ${tasks.length} active tasks`,
    response: rankedTasks
  });

  res.status(200).json({
    success: true,
    totalAnalyzed: tasks.length,
    rankedTasks
  });
});

/**
 * 3. Daily Schedule Generator
 * POST /api/ai/daily-plan
 */
export const generateDailyPlan = asyncHandler(async (req, res) => {
  const { availableHours = 8, date = new Date().toISOString().split("T")[0] } = req.body;
  const aiConfig = await getUserAIConfig(req.user.userId);
  const scope = await getTaskVisibilityScope(req.user.userId);

  const tasks = await Task.find({
    ...scope,
    status: { $ne: "Completed" }
  })
    .select("title priority category dueDate estimatedHours status")
    .lean();

  const prompt = `
You are an elite executive schedule planner.
The user has ${availableHours} working hours available for the date: ${date}.

Active Pending Tasks:
${JSON.stringify(tasks, null, 2)}

Generate a practical, time-blocked daily schedule that:
- Fits strictly within ${availableHours} working hours
- Prioritizes high urgency and priority tasks
- Includes brief 10-15 minute cognitive recharge breaks

Return ONLY a valid JSON object matching:
{
  "date": "${date}",
  "totalAllocatedHours": 7.5,
  "schedule": [
    {
      "timeSlot": "09:00 - 10:30",
      "task": "Task title or Break name",
      "type": "Deep Work / Review / Break",
      "focusAdvice": "Tip on how to execute efficiently"
    }
  ],
  "dailySummary": "Brief motivational summary of the day's focus"
}
`;

  const dailySchedule = await generateJSONResponse(prompt, aiConfig);

  await AIHistory.create({
    userId: req.user.userId,
    actionType: "daily-plan",
    prompt: `Daily plan for ${date} with ${availableHours} hours`,
    response: dailySchedule
  });

  res.status(200).json({
    success: true,
    dailySchedule
  });
});

/**
 * 4. Task Productivity Summarizer
 * POST /api/ai/summarize
 */
export const summarizeTasks = asyncHandler(async (req, res) => {
  const aiConfig = await getUserAIConfig(req.user.userId);
  const scope = await getTaskVisibilityScope(req.user.userId);
  const tasks = await Task.find(scope).lean();

  const summaryData = {
    total: tasks.length,
    completed: tasks.filter((t) => t.status === "Completed").length,
    pending: tasks.filter((t) => t.status === "Todo").length,
    inProgress: tasks.filter((t) => t.status === "In Progress").length,
    highPriority: tasks.filter((t) => t.priority === "High").length
  };

  const prompt = `
You are a supportive executive performance coach.
Here are the user's authentic task statistics:
Total: ${summaryData.total}
Completed: ${summaryData.completed}
In Progress: ${summaryData.inProgress}
Pending (Todo): ${summaryData.pending}
High Priority: ${summaryData.highPriority}

Write a concise, high-impact productivity summary:
1. Praise milestones achieved
2. Pinpoint potential bottlenecks
3. Give 3 specific actionable recommendations for the upcoming week.
Do not invent any numbers. Stick strictly to these metrics.
`;

  const summaryText = await generateAIResponse(prompt, aiConfig);

  await AIHistory.create({
    userId: req.user.userId,
    actionType: "summary",
    prompt: `Productivity summary for stats: ${JSON.stringify(summaryData)}`,
    response: summaryText
  });

  res.status(200).json({
    success: true,
    statistics: summaryData,
    summary: summaryText
  });
});

const createTaskFromAI = async (userId, taskData) => {
  const safeTitle = String(taskData.title).trim().slice(0, 150);
  const safeHours = Number.isFinite(Number(taskData.estimatedHours))
    ? Math.max(0, Number(taskData.estimatedHours))
    : 2;

  const newTask = await Task.create({
    userId,
    title: safeTitle,
    description: taskData.description ? String(taskData.description).trim() : "",
    category: pickEnum(taskData.category, VALID_CATEGORIES, "Work"),
    priority: pickEnum(taskData.priority, VALID_PRIORITIES, "Medium"),
    status: taskData.status ? pickEnum(taskData.status, VALID_STATUSES, "Todo") : "Todo",
    dueDate: parseSafeDueDate(taskData.dueDate),
    estimatedHours: safeHours,
    tags: Array.isArray(taskData.tags)
      ? taskData.tags.map((t) => String(t).trim()).filter(Boolean)
      : [],
    assignedRole: pickEnum(taskData.assignedRole, VALID_ROLES, "General"),
    taskType: pickEnum(taskData.taskType, VALID_TASK_TYPES, "General"),
    batch: taskData.batch ? String(taskData.batch).trim() : ""
  });

  const populated = await Task.findById(newTask._id)
    .populate("userId", "name email role")
    .lean();

  await createNotification(
    userId,
    newTask._id,
    `🤖 AI created a new task for you: "${safeTitle}"`,
    "system"
  );
  return populated;
};

const updateTaskFromAI = async (scope, upd) => {
  const taskQuery = Object.keys(scope).length > 0
    ? { $and: [{ _id: upd.taskId }, scope] }
    : { _id: upd.taskId };

  const updateFields = {};
  if (upd.status) {
    const normalizedStatus = upd.status.trim().toLowerCase() === "pending"
      ? "Todo"
      : pickEnum(upd.status, VALID_STATUSES, null);
    if (normalizedStatus) {
      updateFields.status = normalizedStatus;
      updateFields.completedAt = normalizedStatus === "Completed" ? new Date() : null;
    }
  }
  if (upd.priority) updateFields.priority = pickEnum(upd.priority, VALID_PRIORITIES, "Medium");
  if (upd.category) updateFields.category = pickEnum(upd.category, VALID_CATEGORIES, "Work");
  if (upd.assignedRole) updateFields.assignedRole = pickEnum(upd.assignedRole, VALID_ROLES, "General");
  if (upd.taskType) updateFields.taskType = pickEnum(upd.taskType, VALID_TASK_TYPES, "General");
  if (upd.title) updateFields.title = String(upd.title).trim().slice(0, 150);
  if (upd.description !== undefined) updateFields.description = String(upd.description).trim();
  if (upd.batch !== undefined) updateFields.batch = String(upd.batch).trim();
  if (upd.dueDate) updateFields.dueDate = parseSafeDueDate(upd.dueDate);
  if (upd.estimatedHours !== undefined && Number.isFinite(Number(upd.estimatedHours))) {
    updateFields.estimatedHours = Math.max(0, Number(upd.estimatedHours));
  }
  if (Array.isArray(upd.tags)) {
    updateFields.tags = upd.tags.map((t) => String(t).trim()).filter(Boolean);
  }
  if (upd.submissionUrl !== undefined) updateFields.submissionUrl = String(upd.submissionUrl).trim();
  if (upd.submissionNotes !== undefined) updateFields.submissionNotes = String(upd.submissionNotes).trim();
  if (upd.reviewFeedback !== undefined) updateFields.reviewFeedback = String(upd.reviewFeedback).trim();

  if (Object.keys(updateFields).length === 0) return null;

  return await Task.findOneAndUpdate(taskQuery, updateFields, {
    new: true,
    runValidators: true
  })
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch")
    .lean();
};

const deleteTaskFromAI = async (userId, isManager, taskId) => {
  const query = isManager ? { _id: taskId } : { _id: taskId, userId };
  return await Task.findOneAndDelete(query).lean();
};

const VALID_USER_ROLES = [
  "Admin",
  "Reporting Manager",
  "Trainer",
  "Mentor",
  "Support Mentor",
  "Placement Team",
  "Student"
];

const createUserFromAI = async (act) => {
  const rawName = String(act.name || act.username || act.userId || "").trim();
  if (!rawName) {
    throw new Error("Name or user ID is required to create a user.");
  }

  const slug = rawName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.|\.$/g, "") || "user";

  const email = (act.email ? String(act.email).trim() : `${slug}@taskflow.local`).toLowerCase();
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new Error(`User with email "${email}" already exists.`);
  }

  const role = pickEnum(act.role, VALID_USER_ROLES, "Trainer");
  const rawPassword =
    act.password && String(act.password).trim().length >= 6
      ? String(act.password).trim()
      : "TaskFlow@123";

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(rawPassword, salt);

  const user = await User.create({
    email,
    password: hashedPassword,
    role
  });

  let profile;
  try {
    profile = await UserProfile.create({
      userId: user._id,
      name: rawName.slice(0, 60),
      batch: act.batch ? String(act.batch).trim() : "",
      course: act.course ? String(act.course).trim() : "",
      domain: ""
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  return {
    _id: user._id,
    name: profile.name,
    email: user.email,
    role: user.role,
    batch: profile.batch,
    tempPassword: rawPassword
  };
};

/**
 * 5. Agentic Task Assistant Chatbot — Full CRUD (Create, Read, Update, Delete), Status Changes, Submit, Verify & Admin-Only User/Trainer Creation
 * POST /api/ai/chat
 */
export const chatWithAI = asyncHandler(async (req, res) => {
  const { message, history = [] } = req.body;
  const aiConfig = await getUserAIConfig(req.user.userId);
  const [scope, currentUser] = await Promise.all([
    getTaskVisibilityScope(req.user.userId),
    User.findById(req.user.userId).select("role").lean()
  ]);
  const isAdmin = currentUser?.role === "Admin";
  const isManager = Boolean(currentUser && MANAGER_ROLES.includes(currentUser.role));

  const tasks = await Task.find(scope)
    .sort({ updatedAt: -1 })
    .limit(25)
    .select(
      "_id title description status priority category dueDate estimatedHours assignedRole batch taskType submissionUrl submissionNotes reviewFeedback tags"
    )
    .lean();

  const compactTasks = tasks.map((t) => ({
    ...t,
    description: t.description ? t.description.slice(0, 180) : ""
  }));

  const recentHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .map((h) => `${h.sender === "user" ? "User" : "Assistant"}: ${String(h.text || "").slice(0, 300)}`)
        .join("\n")
    : "";

  const prompt = `
You are TaskFlow AI, a full-access agentic assistant.
Current User Role: "${currentUser?.role || "Student"}"

User's Visible Tasks (each has an "_id"):
${JSON.stringify(compactTasks)}

${recentHistory ? `Recent Conversation:\n${recentHistory}\n` : ""}
Current User Message: "${message}"

Instructions:
- NEVER refuse a task CRUD, status change, submission, or delete request for staff/admin.
- IMPORTANT: If Current User Role is "Student", they can ONLY read tasks and submit tasks ("submit"). Do NOT emit "update" or "delete" actions for Students — explain that Students cannot edit or delete tasks and can only submit work.
- For user/trainer creation: ONLY if Current User Role is "Admin", use action type "create_user". If Current User Role is NOT "Admin", do NOT emit "create_user" and explain that only Admin accounts can create users/trainers via AI.
- Allowed task statuses: "Todo", "In Progress", "Under Review", "Completed", "Needs Revision" ("pending" -> "Todo").
- Populate "actions" (up to 10) with objects of these types:
  - { "type": "create_user", "name": "Sleela", "email": "optional", "role": "Trainer|Mentor|Support Mentor|Placement Team|Student|Reporting Manager|Admin", "password": "optional", "batch": "optional" }
  - { "type": "create", "title": "...", "description": "...", "category": "Work|Personal|Study|Other", "priority": "Low|Medium|High", "status": "Todo", "dueDate": "YYYY-MM-DD", "estimatedHours": 2, "tags": [], "assignedRole": "General", "taskType": "General", "batch": "" }
  - { "type": "update", "taskId": "exact _id", "status": "...", "priority": "...", "category": "...", "title": "...", "description": "...", "dueDate": "YYYY-MM-DD", "estimatedHours": 2, "batch": "...", "submissionUrl": "...", "submissionNotes": "..." }
  - { "type": "submit", "taskId": "exact _id", "submissionUrl": "https://...", "submissionNotes": "..." }
  - { "type": "verify", "taskId": "exact _id" }
  - { "type": "delete", "taskId": "exact _id" }

Return ONLY valid JSON:
{
  "answer": "Concise reply confirming every action performed or answering the read query",
  "actions": []
}
`;

  const aiResult = await generateJSONResponse(prompt, aiConfig);
  let answer = aiResult?.answer || "Done.";

  // Support both new `actions` array and legacy single-action keys
  const actionList = Array.isArray(aiResult?.actions) ? [...aiResult.actions] : [];
  if (aiResult?.createTask?.title) actionList.push({ type: "create", ...aiResult.createTask });
  if (aiResult?.updateTask?.taskId) actionList.push({ type: "update", ...aiResult.updateTask });
  if (aiResult?.submitTask?.taskId) actionList.push({ type: "submit", ...aiResult.submitTask });
  if (aiResult?.verifyTask?.taskId) actionList.push({ type: "verify", ...aiResult.verifyTask });
  if (aiResult?.deleteTask?.taskId) actionList.push({ type: "delete", ...aiResult.deleteTask });

  let createdTask = null;
  let updatedTask = null;
  let submittedTask = null;
  let deletedTask = null;
  let createdUser = null;
  let aiVerification = null;
  let affectedCount = 0;

  for (const act of actionList.slice(0, 10)) {
    const kind = String(act?.type || "").toLowerCase();
    try {
      if (kind === "create_user") {
        if (!isAdmin) {
          answer = "Only Admin accounts are authorized to create users or trainers via AI.";
          continue;
        }
        createdUser = await createUserFromAI(act);
        affectedCount += 1;
        answer = `${answer}\n\n👤 Created ${createdUser.role}: ${createdUser.name}\n• Email / Login ID: ${createdUser.email}\n• Temporary Password: ${createdUser.tempPassword}`;
      } else if (kind === "create" && act.title) {
        const resTask = await createTaskFromAI(req.user.userId, act);
        if (resTask) {
          createdTask = resTask;
          affectedCount += 1;
        }
      } else if (kind === "update" && act.taskId) {
        if (currentUser?.role === "Student") {
          answer = "Students cannot edit or update tasks. You can submit your work with a URL or file instead.";
          continue;
        }
        const resTask = await updateTaskFromAI(scope, act);
        if (resTask) {
          updatedTask = resTask;
          affectedCount += 1;
        }
      } else if (kind === "delete" && act.taskId) {
        if (currentUser?.role === "Student") {
          answer = "Students cannot delete tasks.";
          continue;
        }
        const resTask = await deleteTaskFromAI(req.user.userId, isManager, act.taskId);
        if (resTask) {
          deletedTask = resTask;
          affectedCount += 1;
        }
      } else if ((kind === "submit" || kind === "verify") && act.taskId) {
        const taskQuery = Object.keys(scope).length > 0
          ? { $and: [{ _id: act.taskId }, scope] }
          : { _id: act.taskId };

        let taskDoc = kind === "submit"
          ? await Task.findOneAndUpdate(
              taskQuery,
              {
                status: "Under Review",
                submissionUrl: act.submissionUrl ? String(act.submissionUrl).trim() : "",
                submissionNotes: act.submissionNotes ? String(act.submissionNotes).trim() : "",
                submittedAt: new Date()
              },
              { new: true, runValidators: true }
            )
              .populate("userId", "name email role")
              .populate("assignedTo", "name email role batch")
          : await Task.findOne(taskQuery)
              .populate("userId", "name email role")
              .populate("assignedTo", "name email role batch");

        if (taskDoc) {
          try {
            aiVerification = await verifySubmissionWithAI(taskDoc, aiConfig);
            const isApproved = aiVerification.overallVerdict === "Approved";

            taskDoc = await Task.findByIdAndUpdate(
              taskDoc._id,
              {
                status: isApproved ? "Completed" : "Needs Revision",
                reviewFeedback: `🤖 AI Auto-Review: ${aiVerification.autoFeedback || "Review completed."}`,
                reviewedBy: kind === "verify" ? req.user.userId : taskDoc.reviewedBy,
                reviewedAt: new Date(),
                completedAt: isApproved ? new Date() : null
              },
              { new: true, runValidators: true }
            )
              .populate("userId", "name email role")
              .populate("assignedTo", "name email role batch");

            await sendReviewNotification(taskDoc, aiVerification.overallVerdict, aiVerification.autoFeedback);
            answer = `${answer}\n\n${isApproved ? "✅" : "⚠️"} Auto-Verification (${aiVerification.overallVerdict} • Score ${aiVerification.completenessScore}/100): ${aiVerification.autoFeedback}`;
          } catch (verifyErr) {
            console.warn("[AI Chat Verify] Auto-verify failed, left Under Review:", verifyErr.message);
          }
          submittedTask = taskDoc.toObject ? taskDoc.toObject() : taskDoc;
          affectedCount += 1;
        }
      }
    } catch (actErr) {
      console.warn(`[AI Chat Action:${kind}] Failed:`, actErr.message);
      if (kind === "create_user") {
        answer = `Could not create user: ${actErr.message}`;
      }
    }
  }

  await AIHistory.create({
    userId: req.user.userId,
    actionType: "chat",
    prompt: message,
    response: affectedCount > 0
      ? { answer, affectedCount }
      : answer
  });

  res.status(200).json({
    success: true,
    answer,
    affectedCount,
    createdUser: createdUser || null,
    createdTask: createdTask || null,
    updatedTask: updatedTask || null,
    submittedTask: submittedTask || null,
    deletedTask: deletedTask || null,
    aiVerification: aiVerification || null
  });
});

/**
 * 6. AI Auto-Verify Student Submission
 * POST /api/ai/verify-submission
 * Called automatically when a student submits, or manually by a mentor
 */
export const verifySubmission = asyncHandler(async (req, res) => {
  const { taskId } = req.body;
  const aiConfig = await getUserAIConfig(req.user.userId);

  const task = await Task.findById(taskId)
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch");

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (!task.submissionUrl && !task.submissionNotes) {
    throw new ApiError(400, "No submission found to verify. The student has not submitted any work yet.");
  }

  // Run AI verification
  const verificationResult = await verifySubmissionWithAI(task, aiConfig);

  // Update the task based on the AI verdict
  const isApproved = verificationResult.overallVerdict === "Approved";

  const updates = {
    status: isApproved ? "Completed" : "Needs Revision",
    reviewFeedback: verificationResult.autoFeedback || "AI auto-review completed.",
    reviewedBy: req.user.userId,
    reviewedAt: new Date(),
    completedAt: isApproved ? new Date() : null
  };

  const updatedTask = await Task.findByIdAndUpdate(taskId, updates, {
    new: true,
    runValidators: true
  })
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch")
    .populate("reviewedBy", "name email role");

  // Send notification to the student automatically
  await sendReviewNotification(
    updatedTask,
    verificationResult.overallVerdict,
    verificationResult.autoFeedback
  );

  await AIHistory.create({
    userId: req.user.userId,
    actionType: "verify-submission",
    prompt: `AI verify submission for task: ${task.title}`,
    response: verificationResult
  });

  res.status(200).json({
    success: true,
    message: isApproved
      ? "✅ Submission verified and approved! Student has been notified."
      : "⚠️ Submission needs revision. Feedback sent to student automatically.",
    verification: verificationResult,
    task: updatedTask
  });
});

/**
 * 7. Get Dynamic AI Key Configuration
 * GET /api/ai/config
 */
export const getAIConfig = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).select("+customAiConfig.apiKey");
  const customKey = user?.customAiConfig?.apiKey || "";
  const model = user?.customAiConfig?.model || process.env.GEMINI_MODEL || "auto";

  const maskedKey = customKey.length > 8
    ? `${customKey.substring(0, 6)}...${customKey.substring(customKey.length - 4)}`
    : customKey ? "••••••••" : "";

  const isEnvConfigured =
    Boolean(process.env.GEMINI_API_KEY) &&
    process.env.GEMINI_API_KEY !== "your_gemini_api_key_here";

  res.status(200).json({
    success: true,
    hasCustomKey: Boolean(customKey),
    maskedKey,
    model,
    isEnvConfigured,
    activeSource: customKey ? "custom" : isEnvConfigured ? "system_env" : "none"
  });
});

/**
 * 8. Update User's Dynamic AI Key & Model (verifies live Gemini connection before saving)
 * PUT /api/ai/config
 */
export const updateAIConfig = asyncHandler(async (req, res) => {
  const { apiKey, model } = req.body;
  const user = await User.findById(req.user.userId).select("+customAiConfig.apiKey");

  const cleanedInputKey = apiKey !== undefined
    ? apiKey.trim().replace(/^["']|["']$/g, "")
    : undefined;

  const keyToVerify = cleanedInputKey !== undefined
    ? cleanedInputKey
    : (user?.customAiConfig?.apiKey || process.env.GEMINI_API_KEY || "");

  if (!keyToVerify || keyToVerify === "your_gemini_api_key_here") {
    throw new ApiError(400, "Not connected: Please provide a valid Gemini API key.");
  }

  const targetModel = (model || user?.customAiConfig?.model || "auto").trim();

  // Verify live connection with Gemini before saving
  const verification = await testGeminiApiKey(keyToVerify, targetModel);

  const updates = {};
  if (cleanedInputKey !== undefined) {
    updates["customAiConfig.apiKey"] = cleanedInputKey;
  }
  if (model) {
    updates["customAiConfig.model"] = targetModel;
  }

  await User.findByIdAndUpdate(req.user.userId, { $set: updates });

  res.status(200).json({
    success: true,
    connected: true,
    workingModel: verification.workingModel,
    availableModels: verification.availableModels,
    message: `Connected to Gemini! Configuration saved (active model: ${verification.workingModel}).`
  });
});

/**
 * 9. Test Dynamic Gemini API Key
 * POST /api/ai/config/test
 */
export const testAIKey = asyncHandler(async (req, res) => {
  const { apiKey, model } = req.body;
  const user = await User.findById(req.user.userId).select("+customAiConfig.apiKey");
  const keyToTest = apiKey?.trim() || user?.customAiConfig?.apiKey || process.env.GEMINI_API_KEY;

  if (!keyToTest) {
    throw new ApiError(400, "Please provide an API key to test.");
  }

  const result = await testGeminiApiKey(keyToTest, model);
  res.status(200).json(result);
});

/**
 * 10. Clear User's Custom Key (Revert to System Default)
 * DELETE /api/ai/config
 */
export const deleteAIConfig = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user.userId, {
    $set: {
      "customAiConfig.apiKey": "",
      "customAiConfig.model": "auto"
    }
  });

  res.status(200).json({
    success: true,
    message: "Custom AI key removed. Reverted to system default."
  });
});

/**
 * 11. List Available Gemini Models for the configured key
 * GET /api/ai/models
 */
export const getAvailableModels = asyncHandler(async (req, res) => {
  const aiConfig = await getUserAIConfig(req.user.userId);
  const { client, cacheKey } = resolveAIClientAndModel(aiConfig);
  const models = await discoverAvailableModels(client, cacheKey);

  res.status(200).json({
    success: true,
    models
  });
});

/**
 * Get AI History for logged-in user
 * GET /api/ai/history
 */
export const getAIHistory = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

  const [history, total] = await Promise.all([
    AIHistory.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    AIHistory.countDocuments({ userId: req.user.userId })
  ]);

  res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
    history
  });
});

/**
 * Delete a specific AI history entry
 * DELETE /api/ai/history/:id
 */
export const deleteAIHistory = asyncHandler(async (req, res) => {
  const record = await AIHistory.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.userId
  });

  if (!record) {
    throw new ApiError(404, "AI history record not found");
  }

  res.status(200).json({
    success: true,
    message: "AI history record deleted successfully"
  });
});
