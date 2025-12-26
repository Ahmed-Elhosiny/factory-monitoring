const express = require("express");
const router = express.Router();
const {
  createShiftReport,
  getShiftReports,
  getShiftReportById,
  getMyShiftReports,
  getMetrics,
} = require("../controllers/shiftReportController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

// Protect all routes
router.use(protect);

// @route   GET /api/shift-reports/metrics
router.get("/metrics", getMetrics);

// @route   GET /api/shift-reports/my-reports
router.get("/my-reports", getMyShiftReports);

// @route   POST /api/shift-reports
// @route   GET /api/shift-reports
router
  .route("/")
  .post(validate("createShiftReport"), createShiftReport)
  .get(getShiftReports);

// @route   GET /api/shift-reports/:id
router.route("/:id").get(getShiftReportById);

module.exports = router;
