import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

/**
 * Get all notifications for logged-in user
 * GET /api/notifications
 */
export const getNotifications = asyncHandler(async (req, res) => {
  const { isRead } = req.query;
  const filter = { userId: req.user.userId };

  if (isRead !== undefined) {
    filter.isRead = isRead === "true";
  }

  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .populate("taskId", "title dueDate priority status")
    .lean();

  const unreadCount = await Notification.countDocuments({
    userId: req.user.userId,
    isRead: false
  });

  res.status(200).json({
    success: true,
    unreadCount,
    notifications
  });
});

/**
 * Mark a single notification as read
 * PATCH /api/notifications/:id/read
 */
export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.userId },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, "Notification not found or access denied");
  }

  res.status(200).json({
    success: true,
    message: "Notification marked as read",
    notification
  });
});

/**
 * Mark all notifications as read
 * PATCH /api/notifications/read-all
 */
export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user.userId, isRead: false },
    { isRead: true }
  );

  res.status(200).json({
    success: true,
    message: "All notifications marked as read"
  });
});

/**
 * Delete a notification
 * DELETE /api/notifications/:id
 */
export const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.userId
  });

  if (!notification) {
    throw new ApiError(404, "Notification not found or access denied");
  }

  res.status(200).json({
    success: true,
    message: "Notification deleted successfully"
  });
});
