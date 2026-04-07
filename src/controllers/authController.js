const bcrypt = require("bcryptjs");
const { asyncHandler } = require("../middleware/asyncHandler");
const { createHttpError } = require("../utils/httpError");
const { generateToken } = require("../utils/token");
const { validateEmail, validateIndianPhone } = require("../utils/validators");
const User = require("../models/User");
const Cart = require("../models/Cart");
const { sanitizeUser } = require("../middleware/authMiddleware");

const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password || !phone) {
    throw createHttpError(400, "Name, email, password, and phone are required");
  }

  if (!validateEmail(email)) {
    throw createHttpError(400, "Please provide a valid email address");
  }

  if (!validateIndianPhone(phone)) {
    throw createHttpError(400, "Please provide a valid Indian phone number");
  }

  if (String(password).length < 6) {
    throw createHttpError(400, "Password must be at least 6 characters long");
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw createHttpError(409, "An account already exists with this email");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    passwordHash,
    role: "customer"
  });
  await Cart.create({ user: user._id, items: [] });

  const safeUser = sanitizeUser(user);
  const token = generateToken(safeUser);

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: {
      user: safeUser,
      token
    }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw createHttpError(400, "Email and password are required");
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    throw createHttpError(401, "Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw createHttpError(401, "Invalid email or password");
  }

  const safeUser = sanitizeUser(user);
  const token = generateToken(safeUser);

  res.json({
    success: true,
    message: "Login successful",
    data: {
      user: safeUser,
      token
    }
  });
});

module.exports = {
  register,
  login
};
