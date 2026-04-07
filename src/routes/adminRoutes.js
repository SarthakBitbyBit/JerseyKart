const express = require("express");
const { requireAuth, requireAdmin } = require("../middleware/authMiddleware");
const {
  getDashboardStats,
  createProduct,
  updateProduct,
  deleteProduct,
  listOrders,
  updateOrderStatus,
  generateInventoryReport
} = require("../controllers/adminController");

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get("/stats", getDashboardStats);
router.post("/products", createProduct);
router.patch("/products/:productId", updateProduct);
router.delete("/products/:productId", deleteProduct);
router.get("/orders", listOrders);
router.patch("/orders/:orderId/status", updateOrderStatus);
router.get("/reports/inventory", generateInventoryReport);

module.exports = router;
