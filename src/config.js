const dotenv = require("dotenv");

dotenv.config();

module.exports = {
  port: Number(process.env.PORT || 5000),
  jwtSecret: process.env.JWT_SECRET || "change-this-secret",
  frontendUrl: process.env.FRONTEND_URL || "*",
  defaultCurrency: process.env.DEFAULT_CURRENCY || "INR",
  shippingFlatFee: Number(process.env.SHIPPING_FLAT_FEE || 99),
  freeShippingMinOrder: Number(process.env.FREE_SHIPPING_MIN_ORDER || 2499),
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017",
  mongoDbName: process.env.MONGODB_DB_NAME || "india_jersey_store",
  adminEmail: process.env.ADMIN_EMAIL || "admin@jerseykart.in",
  adminPassword: process.env.ADMIN_PASSWORD || "Admin@12345"
};
