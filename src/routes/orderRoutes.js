const express = require("express");
const { requireAuth } = require("../middleware/authMiddleware");
const { placeOrder, getMyOrders, generateMyInvoice } = require("../controllers/orderController");

const router = express.Router();

router.use(requireAuth);
router.post("/", placeOrder);
router.get("/", getMyOrders);
router.get("/:orderId/invoice", generateMyInvoice);

module.exports = router;
