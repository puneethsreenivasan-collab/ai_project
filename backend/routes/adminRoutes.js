import express from "express";
import {
  getAssignableUsers,
  getAllUsers,
  getPlatformStats,
  updateUserRole,
  toggleUserStatus,
  deleteUser,
  getAllTasks
} from "../controllers/adminController.js";
import authMiddleware, { authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// Staff / Managers can fetch assignable users for task assignment dropdowns
router.get(
  "/assignable-users",
  authorizeRoles("Admin", "Reporting Manager", "Trainer", "Mentor", "Support Mentor", "Placement Team"),
  getAssignableUsers
);

// Admin & Reporting Manager full oversight endpoints
router.use(authorizeRoles("Admin", "Reporting Manager"));

router.get("/stats", getPlatformStats);
router.get("/users", getAllUsers);
router.put("/users/:id/role", updateUserRole);
router.put("/users/:id/status", toggleUserStatus);
router.delete("/users/:id", deleteUser);
router.get("/tasks", getAllTasks);

export default router;
