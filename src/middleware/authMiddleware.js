const jwt = require("jsonwebtoken");
const config = require("../config");
const { createHttpError } = require("../utils/httpError");
const User = require("../models/User");

function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt
  };
}

async function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(createHttpError(401, "Authorization token is missing"));
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub);

    if (!user) {
      return next(createHttpError(401, "User not found for this token"));
    }

    req.user = sanitizeUser(user);
    return next();
  } catch (_error) {
    return next(createHttpError(401, "Invalid or expired token"));
  }
}

function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== "admin") {
    return next(createHttpError(403, "Admin access is required"));
  }

  return next();
}

module.exports = {
  requireAuth,
  requireAdmin,
  sanitizeUser
};
