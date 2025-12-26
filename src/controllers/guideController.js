const Guide = require("../models/Guide");
const { AppError } = require("../middleware/errorMiddleware");

// @desc    Create a new guide
// @route   POST /api/guides
// @access  Private
const createGuide = async (req, res, next) => {
  const { title, description, imageUrl, link, date } = req.body;

  // Get user's full name
  const userName = `${req.user.firstName} ${req.user.lastName}`;

  // Create guide
  const guide = await Guide.create({
    userId: req.user._id,
    userName,
    title,
    description,
    imageUrl: imageUrl || "",
    link: link || "",
    date: date || Date.now(),
  });

  res.status(201).json({
    success: true,
    message: "Guide created successfully",
    guide,
  });
};

// @desc    Get all guides
// @route   GET /api/guides
// @access  Private
const getGuides = async (req, res) => {
  const { startDate, endDate, userId, search } = req.query;

  // Build query
  let query = {};

  if (userId) query.userId = userId;
  
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  // Search by title or description
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  const guides = await Guide.find(query)
    .populate("userId", "firstName lastName email")
    .sort({ date: -1 });

  res.status(200).json({
    success: true,
    count: guides.length,
    guides,
  });
};

// @desc    Get guide by ID
// @route   GET /api/guides/:id
// @access  Private
const getGuideById = async (req, res, next) => {
  const guide = await Guide.findById(req.params.id).populate(
    "userId",
    "firstName lastName email"
  );

  if (!guide) {
    return next(new AppError("Guide not found", 404));
  }

  res.status(200).json({
    success: true,
    guide,
  });
};

// @desc    Update guide
// @route   PATCH /api/guides/:id
// @access  Private
const updateGuide = async (req, res, next) => {
  const guide = await Guide.findById(req.params.id);

  if (!guide) {
    return next(new AppError("Guide not found", 404));
  }

  const { title, description, imageUrl, link, date } = req.body;

  if (title) guide.title = title;
  if (description) guide.description = description;
  if (imageUrl !== undefined) guide.imageUrl = imageUrl;
  if (link !== undefined) guide.link = link;
  if (date) guide.date = date;

  await guide.save();

  res.status(200).json({
    success: true,
    message: "Guide updated successfully",
    guide,
  });
};

// @desc    Delete guide
// @route   DELETE /api/guides/:id
// @access  Private
const deleteGuide = async (req, res, next) => {
  const guide = await Guide.findById(req.params.id);

  if (!guide) {
    return next(new AppError("Guide not found", 404));
  }

  await guide.deleteOne();

  res.status(200).json({
    success: true,
    message: "Guide deleted successfully",
  });
};

// @desc    Get current user's guides
// @route   GET /api/guides/my-guides
// @access  Private
const getMyGuides = async (req, res) => {
  const guides = await Guide.find({ userId: req.user._id }).sort({ date: -1 });

  res.status(200).json({
    success: true,
    count: guides.length,
    guides,
  });
};

module.exports = {
  createGuide,
  getGuides,
  getGuideById,
  updateGuide,
  deleteGuide,
  getMyGuides,
};
