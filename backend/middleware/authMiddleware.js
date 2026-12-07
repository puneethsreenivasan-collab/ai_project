import jwt from "jsonwebtoken";
import User from "../models/User.js";
import UserProfile from "../models/UserProfile.js";
import ApiError from "../utils/ApiError.js";

const authMiddleware = async (req, res, next) => {
  const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];
  if (!token) {
    throw new ApiError(401, "Authentication token missing");
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { userId: payload.id, role: payload.role };
    // preload profile (optional, cheap) – used by getMe and can be reused elsewhere
    req.user.profile = await UserProfile.findOne({ userId: payload.id });
    next();
  } catch (e) {
    throw new ApiError(401, "Invalid or expired token");
  }
};

const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, "Authentication token missing"));
  }
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, "Access denied: insufficient role"));
  }
  next();
};

export { authorizeRoles };
export default authMiddleware;