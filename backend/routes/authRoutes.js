import express from "express";
import { register, login, logout, getMe } from "../controllers/authController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import { registerValidator, loginValidator } from "../validators/authValidator.js";

const router = express.Router();

// Public routes
router.post("/register", registerValidator, validateMiddleware, register);
router.post("/login", loginValidator, validateMiddleware, login);

// Authenticated routes
router.post("/logout", authMiddleware, logout);
router.get("/me", authMiddleware, getMe);

export default router;
