const { asyncHandler } = require("../middleware/asyncHandler");
const { createHttpError } = require("../utils/httpError");
const { calculateCartTotals } = require("../utils/pricing");
const { validatePaymentMethod, validateShippingAddress } = require("../utils/validators");
const { runPythonInvoiceGenerator } = require("../utils/pythonCommerceRunner");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");

const placeOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;
  const cart = await Cart.findOne({ user: req.user.id });
  const cartItems = (cart && cart.items) || [];

  if (!cartItems.length) {
    throw createHttpError(400, "Your cart is empty");
  }

  validateShippingAddress(shippingAddress);

  if (!validatePaymentMethod(paymentMethod)) {
    throw createHttpError(400, "Payment method must be COD, UPI, or RAZORPAY");
  }

  for (const item of cartItems) {
    const product = await Product.findById(item.product);
    if (!product || product.stock < item.quantity) {
      throw createHttpError(400, `Insufficient stock for ${item.name}`);
    }
  }

  const pricing = calculateCartTotals(cartItems);
  const order = await Order.create({
    user: req.user.id,
    customer: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone
    },
    items: cartItems,
    shippingAddress,
    payment: {
      method: paymentMethod,
      status: paymentMethod === "COD" ? "PENDING_COLLECTION" : "INITIATED"
    },
    pricing
  });

  for (const item of cartItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: {
        stock: -item.quantity
      }
    });
  }

  if (cart) {
    cart.items = [];
    await cart.save();
  }

  res.status(201).json({
    success: true,
    message: "Order placed successfully",
    data: order
  });
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: orders.length,
    data: orders
  });
});

const generateMyInvoice = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId).lean();

  if (!order) {
    throw createHttpError(404, "Order not found");
  }

  if (String(order.user) !== String(req.user.id) && req.user.role !== "admin") {
    throw createHttpError(403, "You are not allowed to generate an invoice for this order");
  }

  const result = await runPythonInvoiceGenerator(order);

  res.json({
    success: true,
    message: "Invoice generated with Python",
    data: result
  });
});

module.exports = {
  placeOrder,
  getMyOrders,
  generateMyInvoice
};
