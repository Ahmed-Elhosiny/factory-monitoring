const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

// Import controllers
const {
  createProductCard,
  getProductCards,
  getProductCardById,
  updateProductCard,
  deleteProductCard,
  getMyProductCards,
} = require("../controllers/productCardController");

const {
  createHoldCard,
  getHoldCards,
  getHoldCardById,
  updateHoldCard,
  deleteHoldCard,
  getMyHoldCards,
} = require("../controllers/holdCardController");

const {
  createDeliverCard,
  getDeliverCards,
  getDeliverCardById,
  updateDeliverCard,
  deleteDeliverCard,
  getMyDeliverCards,
} = require("../controllers/deliverCardController");

// ============ PRODUCT CARD ROUTES ============

// @route   POST /api/cards/product (Protected)
router.post("/product", protect, validate("createProductCard"), createProductCard);

// @route   GET /api/cards/product/my-cards (Protected)
router.get("/product/my-cards", protect, getMyProductCards);

// @route   GET /api/cards/product (Public)
router.get("/product", getProductCards);

// @route   GET /api/cards/product/:id (Public)
router.get("/product/:id", getProductCardById);

// @route   PATCH /api/cards/product/:id (Protected)
router.patch("/product/:id", protect, validate("updateProductCard"), updateProductCard);

// @route   DELETE /api/cards/product/:id (Protected)
router.delete("/product/:id", protect, deleteProductCard);

// ============ HOLD CARD ROUTES ============

// @route   POST /api/cards/hold (Protected)
router.post("/hold", protect, validate("createHoldCard"), createHoldCard);

// @route   GET /api/cards/hold/my-cards (Protected)
router.get("/hold/my-cards", protect, getMyHoldCards);

// @route   GET /api/cards/hold (Public)
router.get("/hold", getHoldCards);

// @route   GET /api/cards/hold/:id (Public)
router.get("/hold/:id", getHoldCardById);

// @route   PATCH /api/cards/hold/:id (Protected)
router.patch("/hold/:id", protect, validate("updateHoldCard"), updateHoldCard);

// @route   DELETE /api/cards/hold/:id (Protected)
router.delete("/hold/:id", protect, deleteHoldCard);

// ============ DELIVER CARD ROUTES ============

// @route   POST /api/cards/deliver (Protected)
router.post("/deliver", protect, validate("createDeliverCard"), createDeliverCard);

// @route   GET /api/cards/deliver/my-cards (Protected)
router.get("/deliver/my-cards", protect, getMyDeliverCards);

// @route   GET /api/cards/deliver (Public)
router.get("/deliver", getDeliverCards);

// @route   GET /api/cards/deliver/:id (Public)
router.get("/deliver/:id", getDeliverCardById);

// @route   PATCH /api/cards/deliver/:id (Protected)
router.patch("/deliver/:id", protect, validate("updateDeliverCard"), updateDeliverCard);

// @route   DELETE /api/cards/deliver/:id (Protected)
router.delete("/deliver/:id", protect, deleteDeliverCard);

module.exports = router;
