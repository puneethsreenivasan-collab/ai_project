// authController.js – revamped authentication flow with separate User and UserProfile models
import asyncHandler from "../utils/asyncHandler.js";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import UserProfile from "../models/UserProfile.js";
import Task from "../models/Task.js";
import generateToken from "../utils/generateToken.js";
import ApiError from "../utils/ApiError.js";

/**
 * Role‑specific starter tasks – unchanged from original project.
 */
const ROLE_STARTER_TASKS = {
  "Reporting Manager": [
    {
      title: "Reporting Manager Overview — Monitor All Teams 📊",
      description: "As Reporting Manager, you have full visibility across Students, Mentors, Support Mentors, Trainers, and Placement Team tasks.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Reporting Manager",
      taskType: "General",
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      estimatedHours: 1,
      tags: ["reporting-manager", "oversight"]
    },
    {
      title: "Assign Weekly Mentorship & Support Targets",
      description: "Delegate code‑review tasks to Mentors and doubt‑clearing clinics to Support Mentors for Batch 2026‑A.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Mentor",
      batch: "Batch 2026-A",
      taskType: "Mentorship",
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      estimatedHours: 2,
      tags: ["delegation", "batch-2026-a"]
    }
  ],
  Admin: [
    {
      title: "Welcome to Admin Panel — Manage Teams & Analytics 👋",
      description: "As Admin/CTO you can view all users, change roles, see enterprise‑wide metrics, and assign strategic goals.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "CTO",
      taskType: "General",
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      estimatedHours: 1,
      tags: ["admin", "onboarding"]
    },
    {
      title: "Assign Trainers to Batch 2026‑A Curriculum",
      description: "Go to Admin Panel and assign trainer roles. Then create Curriculum tasks assigned to Trainers for Batch 2026‑A.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Trainer",
      batch: "Batch 2026-A",
      taskType: "Curriculum",
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      estimatedHours: 2,
      tags: ["admin", "batch-setup"]
    }
  ],
  Trainer: [
    {
      title: "Design MERN Full‑Stack Curriculum Module 1",
      description: "Create a detailed week‑wise breakdown of Node.js, Express, MongoDB and React topics for your assigned batch.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Trainer",
      taskType: "Curriculum",
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      estimatedHours: 6,
      tags: ["curriculum", "mern"]
    }
  ],
  Mentor: [
    {
      title: "1‑on‑1 Code Review — Batch 2026‑A Student PRs",
      description: "Review GitHub pull requests from 3 assigned students. Focus on clean code, error handling, and MongoDB query performance.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Mentor",
      batch: "Batch 2026-A",
      taskType: "Mentorship",
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      estimatedHours: 4,
      tags: ["code-review", "mentoring"]
    }
  ],
  "Support Mentor": [
    {
      title: "Evening Doubt‑Clearing & Debugging Lab — Batch 2026‑A",
      description: "Assist students with Express routing, MongoDB Atlas connection, and React state debugging during support hours.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Support Mentor",
      batch: "Batch 2026-A",
      taskType: "Support Session",
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      estimatedHours: 3,
      tags: ["support", "debugging", "batch-2026-a"]
    }
  ],
  "Placement Team": [
    {
      title: "Schedule Mock Technical Interviews — Batch 2026‑A",
      description: "Coordinate 45‑min DSA + System Design mock interviews for 15 shortlisted Batch 2026‑A candidates.",
      category: "Work",
      priority: "High",
      status: "Todo",
      assignedRole: "Placement Team",
      batch: "Batch 2026-A",
      taskType: "Mock Interview",
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      estimatedHours: 8,
      tags: ["mock-interview", "dsa"]
    }
  ],
  Student: [
    {
      title: "Complete Assignment: Build Express REST API with JWT Auth",
      description: "Implement full user auth, task CRUD endpoints, and MongoDB integration. Submit GitHub link before deadline.",
      category: "Study",
      priority: "High",
      status: "Todo",
      assignedRole: "Student",
      batch: "Batch 2026-A",
      taskType: "Student Assignment",
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      estimatedHours: 10,
      tags: ["assignment", "backend"]
    }
  ]
};

/**
 * Helper to build a profile payload based on role.
 */
const buildProfile = ({ userId, name, role, batch = "", course = "", domain = "" }) => {
  return {
    userId,
    name,
    batch: role === "Student" ? batch : "",
    course: role === "Student" ? course : "",
    domain: ["Mentor", "Support Mentor", "Placement Team"].includes(role) ? domain : ""
  };
};

/**
 * Register a new user.
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = "Student", batch = "", course = "", domain = "" } = req.body;

  // Duplicate email check (case‑insensitive)
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, "User with this email already exists");
  }

  // Hash password
  const salt = await bcrypt.genSalt(12);
  const hashed = await bcrypt.hash(password, salt);

  // Create auth record
  const user = await User.create({
    email: email.toLowerCase(),
    password: hashed,
    role
  });

  // Create profile record (roll back User if profile creation fails)
  let profile;
  try {
    profile = await UserProfile.create(
      buildProfile({ userId: user._id, name, role, batch, course, domain })
    );
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  // Seed starter tasks (non‑critical)
  try {
    const starter = (ROLE_STARTER_TASKS[role] || ROLE_STARTER_TASKS.Student).map(t => ({ ...t, userId: user._id }));
    await Task.insertMany(starter);
  } catch (e) {
    console.warn("Could not seed starter tasks:", e.message);
  }

  const token = generateToken(user);
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000
  });

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    token,
    user: {
      id: user._id,
      name: profile.name,
      email: user.email,
      role: user.role,
      batch: profile.batch,
      course: profile.course,
      domain: profile.domain
    }
  });
});

/**
 * Login user.
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }
  if (!user.isActive) {
    throw new ApiError(403, "Your account has been deactivated. Contact your administrator.");
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    throw new ApiError(401, "Invalid email or password");
  }

  // Load profile for response
  const profile = await UserProfile.findOne({ userId: user._id });

  const token = generateToken(user);
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000
  });

  res.status(200).json({
    success: true,
    message: "Login successful",
    token,
    user: {
      id: user._id,
      name: profile?.name || "",
      email: user.email,
      role: user.role,
      batch: profile?.batch || "",
      course: profile?.course || "",
      domain: profile?.domain || ""
    }
  });
});

/**
 * Logout user.
 * POST /api/auth/logout
 */
export const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
  });
  res.status(200).json({ success: true, message: "Logged out successfully" });
});

/**
 * Get current authenticated user.
 * GET /api/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  const profile = await UserProfile.findOne({ userId: user._id });
  res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: profile?.name || "",
      email: user.email,
      role: user.role,
      batch: profile?.batch || "",
      course: profile?.course || "",
      domain: profile?.domain || "",
      createdAt: user.createdAt
    }
  });
});
