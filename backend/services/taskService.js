import mongoose from "mongoose";
import Task from "../models/Task.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

/**
 * Escapes regex special characters to prevent ReDoS or query injection
 */
export const escapeRegex = (string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/**
 * Roles that have full visibility across all users, batches, and tasks
 */
export const MANAGER_ROLES = ["Admin", "Reporting Manager"];

/**
 * Returns the MongoDB visibility filter for a given user.
 * - Admin / Reporting Manager: sees ALL tasks across all roles & users.
 * - Other roles: sees tasks they created, tasks assigned directly to them,
 *   or tasks assigned to their role (+ matching batch if applicable).
 */
export const getTaskVisibilityScope = async (userId) => {
  const user = await User.findById(userId).select("_id role batch").lean();
  if (!user) {
    return { userId: new mongoose.Types.ObjectId(userId) };
  }

  if (MANAGER_ROLES.includes(user.role)) {
    return {}; // Full cross-organization visibility
  }

  const roleCondition = { assignedRole: user.role };
  if (user.batch && user.batch.trim()) {
    roleCondition.$or = [
      { batch: user.batch.trim() },
      { batch: "All Batches" },
      { batch: "" },
      { batch: { $exists: false } }
    ];
  }

  return {
    $or: [
      { userId: user._id },
      { assignedTo: user._id },
      roleCondition
    ]
  };
};

/**
 * Build dynamic MongoDB filter combining visibility scope and query params
 */
export const buildTaskFilter = async (userId, query = {}) => {
  const visibility = await getTaskVisibilityScope(userId);
  const andConditions = [];

  if (Object.keys(visibility).length > 0) {
    andConditions.push(visibility);
  }

  if (query.status) {
    andConditions.push({ status: query.status });
  }

  if (query.priority) {
    andConditions.push({ priority: query.priority });
  }

  if (query.category) {
    andConditions.push({ category: query.category });
  }

  if (query.assignedRole && query.assignedRole !== "All") {
    andConditions.push({ assignedRole: query.assignedRole });
  }

  if (query.batch && query.batch !== "All") {
    andConditions.push({ batch: query.batch });
  }

  if (query.taskType && query.taskType !== "All") {
    andConditions.push({ taskType: query.taskType });
  }

  if (query.assignedTo) {
    andConditions.push({ assignedTo: query.assignedTo });
  }

  if (query.search && query.search.trim()) {
    const cleanSearch = escapeRegex(query.search.trim());
    andConditions.push({
      $or: [
        { title: { $regex: cleanSearch, $options: "i" } },
        { description: { $regex: cleanSearch, $options: "i" } },
        { tags: { $regex: cleanSearch, $options: "i" } },
        { batch: { $regex: cleanSearch, $options: "i" } },
        { assignedRole: { $regex: cleanSearch, $options: "i" } }
      ]
    });
  }

  if (andConditions.length === 0) return {};
  if (andConditions.length === 1) return andConditions[0];
  return { $and: andConditions };
};

/**
 * Validates task access (creator, direct assignee, role/batch assignee, or Admin/Reporting Manager)
 */
export const getTaskByIdWithAccess = async (taskId, userId) => {
  const scope = await getTaskVisibilityScope(userId);
  const query = Object.keys(scope).length > 0
    ? { $and: [{ _id: taskId }, scope] }
    : { _id: taskId };

  const task = await Task.findOne(query)
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch");

  if (!task) {
    throw new ApiError(404, "Task not found or access denied.");
  }
  return task;
};

/**
 * Legacy helper kept for compatibility
 */
export const getTaskByIdAndOwner = getTaskByIdWithAccess;
