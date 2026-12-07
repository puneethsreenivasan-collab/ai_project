import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Task from "../models/Task.js";
import AIHistory from "../models/AIHistory.js";
import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

/**
 * Get profile of logged-in user
 * GET /api/users/profile
 */
export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    }
  });
});

/**
 * Update profile of logged-in user
 * PUT /api/users/profile
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user.userId,
    { ...(name && { name }) },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

/**
 * Change user password
 * PATCH /api/users/password
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.userId).select("+password");
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    throw new ApiError(400, "Current password does not match");
  }

  const salt = await bcrypt.genSalt(12);
  user.password = await bcrypt.hash(newPassword, salt);
  await user.save();

  res.status(200).json({
    success: true,
    message: "Password changed successfully"
  });
});

/**
 * Delete account and all associated user data (Tasks, AI History, Notifications)
 * DELETE /api/users/account
 */
export const deleteAccount = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  // Cleanup all related documents across collections
  await Promise.all([
    Task.deleteMany({ userId }),
    AIHistory.deleteMany({ userId }),
    Notification.deleteMany({ userId }),
    User.findByIdAndDelete(userId)
  ]);

  res.clearCookie("token");

  res.status(200).json({
    success: true,
    message: "User account and all related data deleted successfully"
  });
});
