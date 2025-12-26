const express = require("express");
const router = express.Router();
const {
  createScrap,
  getScraps,
  getScrapById,
  updateScrap,
  deleteScrap,
  getMyScraps,
  getScrapStatistics,
} = require("../controllers/scrapController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

// Protect all routes
router.use(protect);

// @route   POST /api/scraps
// All authenticated users can create scrap entries
router.post("/", validate("createScrap"), createScrap);

// @route   GET /api/scraps/my-scraps
// Get current user's scrap entries
router.get("/my-scraps", getMyScraps);

// @route   GET /api/scraps/statistics
// Get scrap statistics
router.get("/statistics", getScrapStatistics);

// @route   GET /api/scraps
// All authenticated users can see all scrap entries
router.get("/", getScraps);

// @route   GET /api/scraps/:id
// Get scrap entry by ID
router.get("/:id", getScrapById);

// @route   PATCH /api/scraps/:id
// Update scrap entry (owner or admin only)
router.patch("/:id", validate("updateScrap"), updateScrap);

// @route   DELETE /api/scraps/:id
// Delete scrap entry (owner or admin only)
router.delete("/:id", deleteScrap);

module.exports = router;
