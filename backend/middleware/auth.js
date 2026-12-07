// middleware/auth.js
// Verifies JWT sent in the Authorization header and attaches the decoded user payload to req.user.
// The token payload must contain at least `{ id, email, role }`.
// This file is used by all protected routes (tasks, users, admin panels).

import jwt from "jsonwebtoken";
import config from "../config"; // assumes a config file exporting JWT_SECRET

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    // Attach user info (id, email, role) to request for downstream handlers.
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};
