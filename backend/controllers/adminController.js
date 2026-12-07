import User from "../models/User.js";
import Task from "../models/Task.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const VALID_ROLES = [
  "Admin",
  "Reporting Manager",
  "Trainer",
  "Mentor",
  "Support Mentor",
  "Placement Team",
  "Student"
];

/**
 * Get lightweight list of active users for task assignment dropdowns
 * GET /api/admin/assignable-users
 */
export const getAssignableUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ isActive: true })
    .select("_id name email role batch")
    .sort({ role: 1, name: 1 })
    .lean();

  res.status(200).json({ success: true, users });
});

/**
 * List all registered users (Admin & Reporting Manager)
 * GET /api/admin/users
 */
export const getAllUsers = asyncHandler(async (req, res) => {
  const { role, search, page = 1, limit = 50 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (role && role !== "All") filter.role = role;
  if (search && search.trim()) {
    filter.$or = [
      { name: { $regex: search.trim(), $options: "i" } },
      { email: { $regex: search.trim(), $options: "i" } },
      { batch: { $regex: search.trim(), $options: "i" } }
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
    users
  });
});

/**
 * Platform-wide statistics across all users and tasks
 * GET /api/admin/stats
 */
export const getPlatformStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalTasks,
    completedTasks,
    inProgressTasks,
    pendingTasks,
    overdueTasks,
    usersByRole,
    tasksByRole
  ] = await Promise.all([
    User.countDocuments(),
    Task.countDocuments(),
    Task.countDocuments({ status: "Completed" }),
    Task.countDocuments({ status: "In Progress" }),
    Task.countDocuments({ status: "Todo" }),
    Task.countDocuments({ status: { $ne: "Completed" }, dueDate: { $lt: new Date() } }),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    Task.aggregate([{ $group: { _id: "$assignedRole", count: { $sum: 1 } } }])
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      overdueTasks,
      completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      usersByRole,
      tasksByRole
    }
  });
});

/**
 * Update a user's role, batch, or department
 * PUT /api/admin/users/:id/role
 */
export const updateUserRole = asyncHandler(async (req, res) => {
  const { role, batch, department } = req.body;
  if (role && !VALID_ROLES.includes(role)) {
    throw new ApiError(400, "Invalid role specified");
  }

  const updates = {};
  if (role) updates.role = role;
  if (batch !== undefined) updates.batch = batch;
  if (department !== undefined) updates.department = department;

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true
  }).select("-password");

  if (!user) throw new ApiError(404, "User not found");

  res.status(200).json({
    success: true,
    message: "User updated successfully",
    user
  });
});

/**
 * Toggle user active/inactive status
 * PUT /api/admin/users/:id/status
 */
export const toggleUserStatus = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.userId) {
    throw new ApiError(400, "Cannot deactivate your own account");
  }

  const user = await User.findById(req.params.id).select("-password");
  if (!user) throw new ApiError(404, "User not found");

  user.isActive = !user.isActive;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User ${user.isActive ? "activated" : "deactivated"}`,
    user
  });
});

/**
 * Delete a user and their created tasks
 * DELETE /api/admin/users/:id
 */
export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.userId) {
    throw new ApiError(400, "Cannot delete your own account");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found");

  await Promise.all([
    User.findByIdAndDelete(req.params.id),
    Task.deleteMany({ userId: req.params.id })
  ]);

  res.status(200).json({
    success: true,
    message: "User and their tasks deleted successfully"
  });
});

/**
 * Get all tasks across all users (Admin & Reporting Manager)
 * GET /api/admin/tasks
 */
export const getAllTasks = asyncHandler(async (req, res) => {
  const { assignedRole, batch, status, search, page = 1, limit = 50 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (assignedRole && assignedRole !== "All") filter.assignedRole = assignedRole;
  if (batch && batch !== "All") filter.batch = batch;
  if (status && status !== "All") filter.status = status;
  if (search && search.trim()) {
    filter.$or = [
      { title: { $regex: search.trim(), $options: "i" } },
      { description: { $regex: search.trim(), $options: "i" } }
    ];
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate("userId", "name email role")
      .populate("assignedTo", "name email role batch")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Task.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
    tasks
  });
});
