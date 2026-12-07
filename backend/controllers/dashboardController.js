import Task from "../models/Task.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getTaskVisibilityScope } from "../services/taskService.js";

/**
 * Get aggregate real-time statistics for user dashboard (respecting role visibility)
 * GET /api/dashboard/stats
 */
export const getDashboardStats = asyncHandler(async (req, res) => {
  const scope = await getTaskVisibilityScope(req.user.userId);
  const now = new Date();

  const pipeline = [];
  if (Object.keys(scope).length > 0) {
    pipeline.push({ $match: scope });
  }

  pipeline.push({
    $group: {
      _id: null,
      totalTasks: { $sum: 1 },
      completedTasks: {
        $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] }
      },
      pendingTasks: {
        $sum: { $cond: [{ $eq: ["$status", "Todo"] }, 1, 0] }
      },
      inProgressTasks: {
        $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] }
      },
      underReviewTasks: {
        $sum: { $cond: [{ $eq: ["$status", "Under Review"] }, 1, 0] }
      },
      needsRevisionTasks: {
        $sum: { $cond: [{ $eq: ["$status", "Needs Revision"] }, 1, 0] }
      },
      highPriorityTasks: {
        $sum: { $cond: [{ $eq: ["$priority", "High"] }, 1, 0] }
      },
      overdueTasks: {
        $sum: {
          $cond: [
            {
              $and: [
                { $ne: ["$status", "Completed"] },
                { $lt: ["$dueDate", now] }
              ]
            },
            1,
            0
          ]
        }
      }
    }
  });

  const batchPipeline = [];
  if (Object.keys(scope).length > 0) {
    batchPipeline.push({ $match: scope });
  }
  batchPipeline.push(
    {
      $group: {
        _id: {
          $cond: [
            { $or: [{ $eq: ["$batch", ""] }, { $not: ["$batch"] }] },
            "General",
            "$batch"
          ]
        },
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $eq: ["$status", "Todo"] }, 1, 0] } },
        inProgress: { $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] } },
        overdue: {
          $sum: {
            $cond: [
              { $and: [{ $ne: ["$status", "Completed"] }, { $lt: ["$dueDate", now] }] },
              1,
              0
            ]
          }
        }
      }
    },
    { $sort: { total: -1 } },
    { $limit: 6 }
  );

  const [stats, batchAgg, usersByRoleAgg] = await Promise.all([
    Task.aggregate(pipeline),
    Task.aggregate(batchPipeline),
    User.aggregate([
      { $match: { isActive: { $ne: false } } },
      { $group: { _id: "$role", count: { $sum: 1 } } }
    ])
  ]);

  const result = stats[0] || {
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    underReviewTasks: 0,
    needsRevisionTasks: 0,
    highPriorityTasks: 0,
    overdueTasks: 0
  };

  const completionRate =
    result.totalTasks > 0
      ? Math.round((result.completedTasks / result.totalTasks) * 100)
      : 0;

  const roleMap = {};
  for (const r of usersByRoleAgg) {
    roleMap[r._id] = r.count;
  }

  const batchStats = batchAgg.map((b) => ({
    batch: b._id,
    total: b.total,
    completed: b.completed,
    pending: b.pending,
    inProgress: b.inProgress,
    overdue: b.overdue,
    completionRate: b.total > 0 ? Math.round((b.completed / b.total) * 100) : 0
  }));

  res.status(200).json({
    success: true,
    stats: {
      ...result,
      completionRate,
      batchStats,
      roleCounts: {
        students: roleMap["Student"] || 0,
        trainers: roleMap["Trainer"] || 0,
        mentors: (roleMap["Mentor"] || 0) + (roleMap["Support Mentor"] || 0),
        totalUsers: Object.values(roleMap).reduce((a, b) => a + b, 0)
      }
    }
  });
});

/**
 * Get most recently created/assigned visible tasks
 * GET /api/dashboard/recent
 */
export const getRecentTasks = asyncHandler(async (req, res) => {
  const scope = await getTaskVisibilityScope(req.user.userId);

  const recentTasks = await Task.find(scope)
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch")
    .sort({ updatedAt: -1 })
    .limit(8)
    .lean();

  res.status(200).json({
    success: true,
    tasks: recentTasks
  });
});

/**
 * Get upcoming deadlines (next 7 days, incomplete)
 * GET /api/dashboard/upcoming
 */
export const getUpcomingTasks = asyncHandler(async (req, res) => {
  const scope = await getTaskVisibilityScope(req.user.userId);
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const conditions = [
    { status: { $ne: "Completed" } },
    { dueDate: { $gte: now, $lte: nextWeek } }
  ];
  if (Object.keys(scope).length > 0) {
    conditions.unshift(scope);
  }

  const upcomingTasks = await Task.find({ $and: conditions })
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch")
    .sort({ dueDate: 1 })
    .limit(10)
    .lean();

  res.status(200).json({
    success: true,
    tasks: upcomingTasks
  });
});

/**
 * Get overdue tasks (dueDate < now and not completed)
 * GET /api/dashboard/overdue
 */
export const getOverdueTasks = asyncHandler(async (req, res) => {
  const scope = await getTaskVisibilityScope(req.user.userId);
  const now = new Date();

  const conditions = [
    { status: { $ne: "Completed" } },
    { dueDate: { $lt: now } }
  ];
  if (Object.keys(scope).length > 0) {
    conditions.unshift(scope);
  }

  const overdueTasks = await Task.find({ $and: conditions })
    .populate("userId", "name email role")
    .populate("assignedTo", "name email role batch")
    .sort({ dueDate: 1 })
    .lean();

  res.status(200).json({
    success: true,
    totalOverdue: overdueTasks.length,
    tasks: overdueTasks
  });
});
