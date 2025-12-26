const express = require("express");
const router = express.Router();
const {
  createUser,
  getUsers,
  getUserById,
  deleteUser,
  updateUser,
} = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

// Protect all routes
router.use(protect);

// @route   POST /api/users
// @route   GET /api/users?role=operator
router.route("/").post(validate("createUser"), createUser).get(getUsers);

// @route   GET /api/users/:id
// @route   DELETE /api/users/:id
router.route("/:id").get(getUserById).patch(updateUser).delete(deleteUser);

module.exports = router;
