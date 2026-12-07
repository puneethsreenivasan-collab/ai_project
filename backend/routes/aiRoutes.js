import express from "express";
import rateLimit from "express-rate-limit";
import {
  generateDescription,
  prioritizeTasks,
  generateDailyPlan,
  summarizeTasks,
  chatWithAI,
  verifySubmission,
  getAIHistory,
  deleteAIHistory,
  getAIConfig,
  updateAIConfig,
  testAIKey,
  deleteAIConfig,
  getAvailableModels
} from "../controllers/aiController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import {
  generateDescriptionValidator,
  dailyPlanValidator,
  chatValidator
} from "../validators/aiValidator.js";

const router = express.Router();

// Dedicated stricter rate limit for AI operations (e.g. 25 requests per 15 mins per IP/user)
const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  message: {
    success: false,
    message: "Too many AI requests. Please wait 15 minutes before trying again."
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Require authentication for all AI features
router.use(authMiddleware);

// AI Key Management Endpoints (Custom UI Configuration)
router.get("/config", getAIConfig);
router.put("/config", updateAIConfig);
router.post("/config/test", testAIKey);
router.delete("/config", deleteAIConfig);
router.get("/models", getAvailableModels);

// Generation & LLM endpoints with AI rate limit
router.post(
  "/generate-description",
  aiRateLimiter,
  generateDescriptionValidator,
  validateMiddleware,
  generateDescription
);

router.post(
  "/prioritize",
  aiRateLimiter,
  prioritizeTasks
);

router.post(
  "/daily-plan",
  aiRateLimiter,
  dailyPlanValidator,
  validateMiddleware,
  generateDailyPlan
);

router.post(
  "/summarize",
  aiRateLimiter,
  summarizeTasks
);

router.post(
  "/chat",
  aiRateLimiter,
  chatValidator,
  validateMiddleware,
  chatWithAI
);

// AI Auto-Verify Submission
router.post(
  "/verify-submission",
  aiRateLimiter,
  verifySubmission
);

// AI History endpoints
router.get("/history", getAIHistory);
router.delete("/history/:id", deleteAIHistory);

export default router;
