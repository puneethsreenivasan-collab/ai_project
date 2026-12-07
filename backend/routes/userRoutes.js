import express from "express";
import {
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount
} from "../controllers/userController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";
import {
  updateProfileValidator,
  changePasswordValidator
} from "../validators/userValidator.js";

const router = express.Router();

// All user routes require authentication
router.use(authMiddleware);

router.get("/profile", getProfile);
router.put("/profile", updateProfileValidator, validateMiddleware, updateProfile);
router.patch("/password", changePasswordValidator, validateMiddleware, changePassword);
router.delete("/account", deleteAccount);

export default router;
