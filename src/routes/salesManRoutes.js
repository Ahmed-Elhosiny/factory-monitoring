const express = require("express");
const router = express.Router();
const {
  createSalesMan,
  getSalesMen,
  getSalesManById,
  updateSalesMan,
  deleteSalesMan,
} = require("../controllers/salesManController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

// All routes require authentication
router.use(protect);

// @route   POST /api/sales-men
// @route   GET /api/sales-men
router.route("/").post(createSalesMan).get(getSalesMen);

// @route   GET /api/sales-men/:id
// @route   PATCH /api/sales-men/:id
// @route   DELETE /api/sales-men/:id
router
  .route("/:id")
  .get(getSalesManById)
  .patch(validate("updateSalesMan"), updateSalesMan)
  .delete(deleteSalesMan);

module.exports = router;
