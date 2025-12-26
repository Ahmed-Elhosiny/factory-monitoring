const express = require("express");
const {
  getDashboardStatistics,
  getShiftSummary,
  getTicketStatistics,
  getTicketSummary,
  getShiftByMachine,
} = require("../controllers/dashboardController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

const router = express.Router();

// Apply authentication middleware to all dashboard routes
router.use(protect);

// @route   GET /api/dashboard/statistics
// @desc    Get comprehensive dashboard statistics with filtering, pagination, sorting
// @access  Private
router.get(
  "/statistics",
  validate("dashboardQuery", "query"),
  getDashboardStatistics
);

// @route   GET /api/dashboard/shift-summary
// @desc    Get shift-wise statistics summary
// @access  Private
router.get(
  "/shift-summary",
  validate("dashboardQuery", "query"),
  getShiftSummary
);

// @route   GET /api/dashboard/ticket-statistics
// @desc    Get comprehensive ticket statistics with time metrics, status distribution, and resolution times
// @access  Private
router.get("/ticket-statistics", getTicketStatistics);

// @route   GET /api/dashboard/ticket-summary
// @desc    Get ticket summary grouped by shift and type
// @access  Private
router.get("/ticket-summary", getTicketSummary);

// @route   GET /api/dashboard/shift-by-machine
// @desc    Get shift report statistics grouped by machine
// @access  Private
router.get(
  "/shift-by-machine",
  validate("dashboardQuery", "query"),
  getShiftByMachine
);

module.exports = router;
