const { asyncHandler } = require("../middleware/asyncHandler");
const { createHttpError } = require("../utils/httpError");
const { runPythonInventoryReport } = require("../utils/pythonReportRunner");
const Product = require("../models/Product");
const Order = require("../models/Order");
const User = require("../models/User");

function toSlug(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const getDashboardStats = asyncHandler(async (_req, res) => {
  const [productCount, orderCount, userCount, recentOrders] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments(),
    User.countDocuments({ role: "customer" }),
    Order.find().sort({ createdAt: -1 }).limit(5)
  ]);

  const revenueResult = await Order.aggregate([
    {
      $match: {
        status: { $ne: "CANCELLED" }
      }
    },
    {
      $group: {
        _id: null,
        revenue: { $sum: "$pricing.total" }
      }
    }
  ]);

  res.json({
    success: true,
    data: {
      productCount,
      orderCount,
      userCount,
      revenue: revenueResult[0]?.revenue || 0,
      recentOrders
    }
  });
});

const createProduct = asyncHandler(async (req, res) => {
  const payload = req.body;

  if (!payload.name || !payload.sport || !payload.team || !payload.league) {
    throw createHttpError(400, "name, sport, team, and league are required");
  }

  const product = await Product.create({
    ...payload,
    slug: payload.slug ? toSlug(payload.slug) : toSlug(payload.name),
    sizes: Array.isArray(payload.sizes) && payload.sizes.length
      ? payload.sizes.map((size) => String(size).toUpperCase())
      : ["S", "M", "L", "XL"]
  });

  res.status(201).json({
    success: true,
    message: "Product created",
    data: product
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const payload = { ...req.body };

  if (payload.slug) {
    payload.slug = toSlug(payload.slug);
  }

  if (payload.name && !payload.slug) {
    payload.slug = toSlug(payload.name);
  }

  if (Array.isArray(payload.sizes)) {
    payload.sizes = payload.sizes.map((size) => String(size).toUpperCase());
  }

  const product = await Product.findByIdAndUpdate(req.params.productId, payload, {
    new: true,
    runValidators: true
  });

  if (!product) {
    throw createHttpError(404, "Product not found");
  }

  res.json({
    success: true,
    message: "Product updated",
    data: product
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.productId);

  if (!product) {
    throw createHttpError(404, "Product not found");
  }

  res.json({
    success: true,
    message: "Product deleted"
  });
});

const listOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });

  res.json({
    success: true,
    count: orders.length,
    data: orders
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].includes(status)) {
    throw createHttpError(400, "Invalid order status");
  }

  const order = await Order.findByIdAndUpdate(
    req.params.orderId,
    { status },
    { new: true, runValidators: true }
  );

  if (!order) {
    throw createHttpError(404, "Order not found");
  }

  res.json({
    success: true,
    message: "Order status updated",
    data: order
  });
});

const generateInventoryReport = asyncHandler(async (req, res) => {
  const lowStockThreshold = Number(req.query.lowStockThreshold || 10);

  if (!Number.isFinite(lowStockThreshold) || lowStockThreshold < 0) {
    throw createHttpError(400, "lowStockThreshold must be a non-negative number");
  }

  const [products, orders] = await Promise.all([
    Product.find().lean(),
    Order.find().lean()
  ]);

  const result = await runPythonInventoryReport({
    products,
    orders,
    lowStockThreshold
  });

  res.json({
    success: true,
    message: "Inventory report generated with Python",
    data: result
  });
});

module.exports = {
  getDashboardStats,
  createProduct,
  updateProduct,
  deleteProduct,
  listOrders,
  updateOrderStatus,
  generateInventoryReport
};
