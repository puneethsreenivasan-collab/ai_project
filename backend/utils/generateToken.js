import jwt from "jsonwebtoken";

/**
 * Generate a signed JWT for an authenticated user.
 * The payload contains the user's MongoDB id, email and role.
 */
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
};

export default generateToken;
