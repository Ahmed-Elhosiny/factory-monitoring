const express = require("express");
const router = express.Router();
const {
  createGuide,
  getGuides,
  getGuideById,
  updateGuide,
  deleteGuide,
  getMyGuides,
} = require("../controllers/guideController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

// Protect all routes
router.use(protect);

// @route   POST /api/guides
// All authenticated users can create guides
router.post("/", validate("createGuide"), createGuide);

// @route   GET /api/guides/my-guides
// Get current user's guides
router.get("/my-guides", getMyGuides);

// @route   GET /api/guides
// All authenticated users can see all guides
router.get("/", getGuides);

// @route   GET /api/guides/:id
// Get guide by ID
router.get("/:id", getGuideById);

// @route   PATCH /api/guides/:id
// Update guide
router.patch("/:id", validate("updateGuide"), updateGuide);

// @route   DELETE /api/guides/:id
// Delete guide
router.delete("/:id", deleteGuide);

module.exports = router;
