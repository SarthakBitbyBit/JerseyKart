const { asyncHandler } = require("../middleware/asyncHandler");
const { createHttpError } = require("../utils/httpError");
const { getDiscountedPrice } = require("../utils/pricing");
const { runPythonRecommendationEngine } = require("../utils/pythonCommerceRunner");
const Product = require("../models/Product");

function formatProduct(product) {
  return {
    id: String(product._id),
    name: product.name,
    slug: product.slug,
    sport: product.sport,
    team: product.team,
    league: product.league,
    price: product.price,
    discountPercentage: product.discountPercentage,
    sizes: product.sizes,
    stock: product.stock,
    material: product.material,
    color: product.color,
    brand: product.brand,
    imageUrl: product.imageUrl,
    description: product.description,
    featured: product.featured,
    createdAt: product.createdAt,
    finalPrice: getDiscountedPrice(product)
  };
}

const getProducts = asyncHandler(async (req, res) => {
  const filters = {};

  if (req.query.sport) {
    filters.sport = new RegExp(`^${req.query.sport}$`, "i");
  }

  if (req.query.team) {
    filters.team = new RegExp(req.query.team, "i");
  }

  if (req.query.search) {
    filters.$or = [
      { name: new RegExp(req.query.search, "i") },
      { team: new RegExp(req.query.search, "i") },
      { sport: new RegExp(req.query.search, "i") }
    ];
  }

  if (req.query.featured === "true") {
    filters.featured = true;
  }

  if (req.query.size) {
    filters.sizes = req.query.size.toUpperCase();
  }

  const products = (await Product.find(filters).sort({ createdAt: -1 })).map(formatProduct);

  res.json({
    success: true,
    count: products.length,
    data: products
  });
});

const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);

  if (!product) {
    throw createHttpError(404, "Product not found");
  }

  res.json({
    success: true,
    data: formatProduct(product)
  });
});

const getProductRecommendations = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit || 4);
  if (!Number.isFinite(limit) || limit < 1 || limit > 12) {
    throw createHttpError(400, "limit must be a number between 1 and 12");
  }

  const [targetProduct, products] = await Promise.all([
    Product.findById(req.params.productId).lean(),
    Product.find().lean()
  ]);

  if (!targetProduct) {
    throw createHttpError(404, "Product not found");
  }

  const result = await runPythonRecommendationEngine({
    targetProduct,
    products,
    limit
  });

  res.json({
    success: true,
    message: "Recommendations generated with Python",
    data: result
  });
});

module.exports = {
  getProducts,
  getProduct,
  getProductRecommendations
};
