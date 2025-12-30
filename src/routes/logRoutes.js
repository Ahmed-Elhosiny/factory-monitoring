const express = require("express");
const router = express.Router();
const {
  createLog,
  getLogs,
  getLogById,
  updateLog,
  deleteLog,
} = require("../controllers/logController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

// All routes require authentication
// router.use(protect);

// @route   POST /api/logs
// @route   GET /api/logs
router.route("/").post(createLog).get(getLogs);

// @route   GET /api/logs/:id
// @route   PATCH /api/logs/:id
// @route   DELETE /api/logs/:id
router.route("/:id").get(getLogById).patch(validate("updateLog"), updateLog).delete(deleteLog);

module.exports = router;
