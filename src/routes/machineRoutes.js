const express = require("express");
const router = express.Router();
const {
  createMachine,
  getMachines,
  getMachineById,
  updateMachine,
  deleteMachine,
} = require("../controllers/machineController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

// Protect all routes
router.use(protect);

// @route   POST /api/machines
// @route   GET /api/machines
router
  .route("/")
  .post(validate("createMachine"), createMachine)
  .get(getMachines);

// @route   GET /api/machines/:id
// @route   PUT /api/machines/:id
// @route   DELETE /api/machines/:id
router
  .route("/:id")
  .get(getMachineById)
  .patch(validate("updateMachine"), updateMachine)
  .delete(deleteMachine);

module.exports = router;
