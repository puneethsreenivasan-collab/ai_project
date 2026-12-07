import express from "express";
import {
  getDashboardStats,
  getRecentTasks,
  getUpcomingTasks,
  getOverdueTasks
} from "../controllers/dashboardController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Require authentication for all dashboard queries
router.use(authMiddleware);

router.get("/stats", getDashboardStats);
router.get("/recent", getRecentTasks);
router.get("/upcoming", getUpcomingTasks);
router.get("/overdue", getOverdueTasks);

export default router;
