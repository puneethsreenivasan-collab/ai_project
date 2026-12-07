import express from "express";
import {
  createTask,
  getTasks,
  getTask,
  updateTask,
  updateTaskStatus,
  submitTask,
  reviewTask,
  deleteTask,
  seedEnterpriseDemoData
} from "../controllers/taskController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import {
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
  submitTaskValidator,
  reviewTaskValidator,
  taskIdParamValidator
} from "../validators/taskValidator.js";

const router = express.Router();

// Require authentication for all task operations
router.use(authMiddleware);

router.post("/seed-demo", seedEnterpriseDemoData);
router.post("/", createTaskValidator, validateMiddleware, createTask);
router.get("/", getTasks);
router.get("/:id", taskIdParamValidator, validateMiddleware, getTask);
router.put("/:id", updateTaskValidator, validateMiddleware, updateTask);
router.patch("/:id/status", updateTaskStatusValidator, validateMiddleware, updateTaskStatus);
router.patch("/:id/submit", submitTaskValidator, validateMiddleware, submitTask);
router.patch("/:id/review", reviewTaskValidator, validateMiddleware, reviewTask);
router.delete("/:id", taskIdParamValidator, validateMiddleware, deleteTask);

export default router;
