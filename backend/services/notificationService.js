import cron from "node-cron";
import Task from "../models/Task.js";
import Notification from "../models/Notification.js";

/**
 * Helper to create a notification record
 */
export const createNotification = async (userId, taskId, message, type = "reminder") => {
  return await Notification.create({
    userId,
    taskId,
    message,
    type
  });
};

/**
 * Send review result notification to the student who submitted the task.
 * Also notifies the task creator if they are a different user.
 */
export const sendReviewNotification = async (task, verdict, feedback) => {
  const studentUserId = task.assignedTo?._id || task.assignedTo || task.userId;
  const creatorUserId = task.userId?._id || task.userId;

  const isApproved = verdict === "Approved" || verdict === "Completed";
  const icon = isApproved ? "✅" : "⚠️";
  const statusLabel = isApproved ? "Approved & Completed" : "Needs Revision";

  const message = `${icon} AI Auto-Review for "${task.title}": ${statusLabel}. ${feedback || "Please check your task for details."}`;

  // Notify the student / assignee
  await createNotification(studentUserId, task._id, message, "system");

  // If the creator is different from the student, notify them too
  if (creatorUserId && String(creatorUserId) !== String(studentUserId)) {
    await createNotification(
      creatorUserId,
      task._id,
      `${icon} Task "${task.title}" submitted by student has been auto-reviewed: ${statusLabel}.`,
      "system"
    );
  }
};

/**
 * Initializes recurring background cron job to inspect upcoming task deadlines
 * Runs every hour (at minute 0)
 */
export const initNotificationCron = () => {
  console.log("[Notification Service] Deadline checker cron initialized.");

  cron.schedule("0 * * * *", async () => {
    try {
      const now = new Date();
      const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const upcomingTasks = await Task.find({
        status: { $ne: "Completed" },
        dueDate: { $gte: now, $lte: next24Hours }
      });

      for (const task of upcomingTasks) {
        const existingNotification = await Notification.findOne({
          userId: task.userId,
          taskId: task._id,
          type: "deadline",
          createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
        });

        if (!existingNotification) {
          const hoursLeft = Math.max(
            1,
            Math.round((new Date(task.dueDate).getTime() - now.getTime()) / (1000 * 60 * 60))
          );
          await createNotification(
            task.userId,
            task._id,
            `Task deadline approaching: "${task.title}" is due in approximately ${hoursLeft} hour(s)!`,
            "deadline"
          );
        }
      }
    } catch (error) {
      console.error("[Notification Cron Error]:", error.message);
    }
  });
};
