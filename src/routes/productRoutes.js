const express = require("express");
const { getProducts, getProduct, getProductRecommendations } = require("../controllers/productController");

const router = express.Router();

router.get("/", getProducts);
router.get("/:productId/recommendations", getProductRecommendations);
router.get("/:productId", getProduct);

module.exports = router;
