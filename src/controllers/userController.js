const User = require("../models/User");
const { sendUserCredentials } = require("../config/config_email");
const { AppError } = require("../middleware/errorMiddleware");

// @desc    Create user account
// @route   POST /api/users
// @access  Private/Admin
const createUser = async (req, res, next) => {
  const {
    email,
    password,
    passwordConfirm,
    phoneNumber,
    firstName,
    lastName,
    role,
    sendEmail,
  } = req.body;

  // passwordConfirm is validated but not stored in the database

  // Check if user already exists
  const userExists = await User.findOne({ email });

  if (userExists) {
    return next(new AppError("User with this email already exists", 400));
  }

  // Create user (exclude passwordConfirm as it's only for validation)
  const user = await User.create({
    email,
    password,
    phoneNumber,
    firstName,
    lastName,
    role: role || "operator",
  });

  // Send credentials via email if requested
  if (sendEmail) {
    await sendUserCredentials(email, password, firstName, user.role);
  }

  res.status(201).json({
    success: true,
    message: "User created successfully",
    user: {
      id: user._id,
      email: user.email,
      phoneNumber: user.phoneNumber,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
  });
};

// @desc    Get all users (with optional role filter)
// @route   GET /api/users?role=operator
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  const { role } = req.query;

  // Build query filter
  const filter = {};
  if (role) {
    // Validate role
    const validRoles = ["admin", "operator", "supervisor", "quality"];
    if (!validRoles.includes(role)) {
      return next(
        new AppError(
          `Invalid role. Must be one of: ${validRoles.join(", ")}`,
          400
        )
      );
    }
    filter.role = role;
  }

  const users = await User.find(filter)
    .select("-password")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: users.length,
    users,
  });
};

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private/Admin
const getUserById = async (req, res, next) => {
  const targetUserId = req.params.id;

  // allow access to admin or the user themself
  if (
    !(
      req.user &&
      (req.user.role === "admin" || req.user._id.toString() === targetUserId)
    )
  ) {
    return next(new AppError("Access denied", 403));
  }

  const user = await User.findById(targetUserId).select("-password");

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  res.status(200).json({
    success: true,
    user,
  });
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = async (req, res, next) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // Prevent deleting admin users (optional safety check)
  if (user.role === "admin") {
    const adminCount = await User.countDocuments({ role: "admin" });
    if (adminCount === 1) {
      return next(new AppError("Cannot delete the last admin user", 400));
    }
  }

  await user.deleteOne();

  res.status(200).json({
    success: true,
    message: "User deleted successfully",
  });
};

// @desc    Update user
// @route   PATCH /api/users/:id
// @access  Private (user can update own profile) / Admin (can update any user)
const updateUser = async (req, res, next) => {
  const targetUserId = req.params.id;

  // authorization: allow if admin or owner
  if (
    !(
      req.user &&
      (req.user.role === "admin" || req.user._id.toString() === targetUserId)
    )
  ) {
    return next(new AppError("Access denied", 403));
  }

  const user = await User.findById(targetUserId);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // Fields allowed to be updated by regular users
  const { email, phoneNumber, firstName, lastName, password, role } = req.body;

  if (email) user.email = email;
  if (phoneNumber) user.phoneNumber = phoneNumber;
  if (firstName) user.firstName = firstName;
  if (lastName) user.lastName = lastName;

  // Only admins can change roles
  if (role) {
    if (req.user.role !== "admin") {
      return next(new AppError("Only admin can change user role", 403));
    }
    const validRoles = ["admin", "operator", "supervisor", "quality"];
    if (!validRoles.includes(role)) {
      return next(
        new AppError(
          `Invalid role. Must be one of: ${validRoles.join(", ")}`,
          400
        )
      );
    }

    // Prevent removing last admin
    if (user.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount === 1) {
        return next(
          new AppError("Cannot remove admin role from the last admin user", 400)
        );
      }
    }

    user.role = role;
  }

  // Update password if provided
  if (password) {
    user.password = password; // pre-save hook will hash it
  }

  await user.save();

  const updated = await User.findById(targetUserId).select("-password");

  res.status(200).json({
    success: true,
    message: "User updated successfully",
    user: updated,
  });
};

module.exports = {
  createUser,
  getUsers,
  getUserById,
  deleteUser,
  updateUser,
};
