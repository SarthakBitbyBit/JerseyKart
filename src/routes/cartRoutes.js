const express = require("express");
const { requireAuth } = require("../middleware/authMiddleware");
const {
  getMyCart,
  addCartItem,
  updateCartItem,
  removeCartItem
} = require("../controllers/cartController");

const router = express.Router();

router.use(requireAuth);
router.get("/", getMyCart);
router.post("/items", addCartItem);
router.patch("/items/:productId", updateCartItem);
router.delete("/items/:productId", removeCartItem);

module.exports = router;
