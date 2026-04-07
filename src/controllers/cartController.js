const { asyncHandler } = require("../middleware/asyncHandler");
const { createHttpError } = require("../utils/httpError");
const { getDiscountedPrice, calculateCartTotals } = require("../utils/pricing");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  return cart;
}

async function buildCartResponse(userId) {
  const cart = await getOrCreateCart(userId);
  const items = cart.items.map((item) => ({
    productId: String(item.product),
    name: item.name,
    size: item.size,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    imageUrl: item.imageUrl
  }));

  return {
    items,
    summary: calculateCartTotals(items)
  };
}

const getMyCart = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: await buildCartResponse(req.user.id)
  });
});

const addCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, size } = req.body;

  if (!productId || !size) {
    throw createHttpError(400, "productId and size are required");
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw createHttpError(404, "Product not found");
  }

  if (!product.sizes.includes(String(size).toUpperCase())) {
    throw createHttpError(400, "Selected size is not available for this jersey");
  }

  const normalizedQuantity = Number(quantity);
  if (!Number.isInteger(normalizedQuantity) || normalizedQuantity < 1) {
    throw createHttpError(400, "Quantity must be a positive integer");
  }

  if (normalizedQuantity > product.stock) {
    throw createHttpError(400, "Requested quantity exceeds available stock");
  }

  const cart = await getOrCreateCart(req.user.id);
  const normalizedSize = String(size).toUpperCase();
  const existingItem = cart.items.find(
    (item) => String(item.product) === productId && item.size === normalizedSize
  );

  if (existingItem) {
    const nextQuantity = existingItem.quantity + normalizedQuantity;
    if (nextQuantity > product.stock) {
      throw createHttpError(400, "Total quantity in cart exceeds available stock");
    }
    existingItem.quantity = nextQuantity;
  } else {
    cart.items.push({
      product: product._id,
      name: product.name,
      size: normalizedSize,
      quantity: normalizedQuantity,
      unitPrice: getDiscountedPrice(product),
      imageUrl: product.imageUrl
    });
  }

  await cart.save();

  res.status(201).json({
    success: true,
    message: "Item added to cart",
    data: await buildCartResponse(req.user.id)
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity, size } = req.body;
  const normalizedQuantity = Number(quantity);

  if (!size) {
    throw createHttpError(400, "size is required");
  }

  if (!Number.isInteger(normalizedQuantity) || normalizedQuantity < 1) {
    throw createHttpError(400, "Quantity must be a positive integer");
  }

  const normalizedSize = String(size).toUpperCase();
  const cart = await getOrCreateCart(req.user.id);
  const item = cart.items.find(
    (cartItem) => String(cartItem.product) === req.params.productId && cartItem.size === normalizedSize
  );

  if (!item) {
    throw createHttpError(404, "Cart item not found");
  }

  const product = await Product.findById(item.product);
  if (!product || normalizedQuantity > product.stock) {
    throw createHttpError(400, "Updated quantity exceeds available stock");
  }

  item.quantity = normalizedQuantity;
  await cart.save();

  res.json({
    success: true,
    message: "Cart updated",
    data: await buildCartResponse(req.user.id)
  });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const { size } = req.body;

  if (!size) {
    throw createHttpError(400, "size is required");
  }

  const normalizedSize = String(size).toUpperCase();
  const cart = await getOrCreateCart(req.user.id);
  cart.items = cart.items.filter(
    (item) => !(String(item.product) === req.params.productId && item.size === normalizedSize)
  );

  await cart.save();

  res.json({
    success: true,
    message: "Item removed from cart",
    data: await buildCartResponse(req.user.id)
  });
});

module.exports = {
  getMyCart,
  addCartItem,
  updateCartItem,
  removeCartItem
};
