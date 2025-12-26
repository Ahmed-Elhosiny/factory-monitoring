const Scrap = require("../models/Scrap");
const { AppError } = require("../middleware/errorMiddleware");

// @desc    Create a new scrap entry
// @route   POST /api/scraps
// @access  Private
const createScrap = async (req, res, next) => {
  const { shift, weight, type, date, notes } = req.body;

  // Get user's full name
  const userName = `${req.user.firstName} ${req.user.lastName}`;

  // Create scrap entry
  const scrap = await Scrap.create({
    userId: req.user._id,
    userName,
    shift: shift.toUpperCase(),
    weight,
    type: type.toLowerCase(),
    date: date || Date.now(),
    notes: notes || "",
  });

  res.status(201).json({
    success: true,
    message: "Scrap entry created successfully",
    scrap,
  });
};

// @desc    Get all scrap entries
// @route   GET /api/scraps
// @access  Private
const getScraps = async (req, res) => {
  const { type, shift, startDate, endDate, userId } = req.query;

  // Build query
  let query = {};

  if (type) query.type = type.toLowerCase();
  if (shift) query.shift = shift.toUpperCase();
  if (userId) query.userId = userId;
  
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  const scraps = await Scrap.find(query)
    .populate("userId", "firstName lastName email")
    .sort({ date: -1 });

  // Calculate total weight
  const totalWeight = scraps.reduce((sum, scrap) => sum + scrap.weight, 0);

  res.status(200).json({
    success: true,
    count: scraps.length,
    totalWeight,
    scraps,
  });
};

// @desc    Get scrap entry by ID
// @route   GET /api/scraps/:id
// @access  Private
const getScrapById = async (req, res, next) => {
  const scrap = await Scrap.findById(req.params.id).populate(
    "userId",
    "firstName lastName email"
  );

  if (!scrap) {
    return next(new AppError("Scrap entry not found", 404));
  }

  res.status(200).json({
    success: true,
    scrap,
  });
};

// @desc    Update scrap entry
// @route   PATCH /api/scraps/:id
// @access  Private
const updateScrap = async (req, res, next) => {
  const scrap = await Scrap.findById(req.params.id);

  if (!scrap) {
    return next(new AppError("Scrap entry not found", 404));
  }

  const { shift, weight, type, date, notes } = req.body;

  if (shift) scrap.shift = shift.toUpperCase();
  if (weight !== undefined) scrap.weight = weight;
  if (type) scrap.type = type.toLowerCase();
  if (date) scrap.date = date;
  if (notes !== undefined) scrap.notes = notes;

  await scrap.save();

  res.status(200).json({
    success: true,
    message: "Scrap entry updated successfully",
    scrap,
  });
};

// @desc    Delete scrap entry
// @route   DELETE /api/scraps/:id
// @access  Private
const deleteScrap = async (req, res, next) => {
  const scrap = await Scrap.findById(req.params.id);

  if (!scrap) {
    return next(new AppError("Scrap entry not found", 404));
  }

  await scrap.deleteOne();

  res.status(200).json({
    success: true,
    message: "Scrap entry deleted successfully",
  });
};

// @desc    Get current user's scrap entries
// @route   GET /api/scraps/my-scraps
// @access  Private
const getMyScraps = async (req, res) => {
  const scraps = await Scrap.find({ userId: req.user._id }).sort({ date: -1 });

  // Calculate total weight
  const totalWeight = scraps.reduce((sum, scrap) => sum + scrap.weight, 0);

  res.status(200).json({
    success: true,
    count: scraps.length,
    totalWeight,
    scraps,
  });
};

// @desc    Get scrap statistics
// @route   GET /api/scraps/statistics
// @access  Private
const getScrapStatistics = async (req, res) => {
  const { startDate, endDate, shift, type } = req.query;

  // Build match query
  let matchQuery = {};
  
  if (startDate || endDate) {
    matchQuery.date = {};
    if (startDate) matchQuery.date.$gte = new Date(startDate);
    if (endDate) matchQuery.date.$lte = new Date(endDate);
  }
  if (shift) matchQuery.shift = shift.toUpperCase();
  if (type) matchQuery.type = type.toLowerCase();

  // Aggregate statistics
  const statistics = await Scrap.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: null,
        totalWeight: { $sum: "$weight" },
        averageWeight: { $avg: "$weight" },
        count: { $sum: 1 },
      },
    },
  ]);

  // Statistics by type
  const byType = await Scrap.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: "$type",
        totalWeight: { $sum: "$weight" },
        count: { $sum: 1 },
      },
    },
    { $sort: { totalWeight: -1 } },
  ]);

  // Statistics by shift
  const byShift = await Scrap.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: "$shift",
        totalWeight: { $sum: "$weight" },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const stats = statistics[0] || {
    totalWeight: 0,
    averageWeight: 0,
    count: 0,
  };

  res.status(200).json({
    success: true,
    statistics: {
      overall: stats,
      byType,
      byShift,
    },
  });
};

module.exports = {
  createScrap,
  getScraps,
  getScrapById,
  updateScrap,
  deleteScrap,
  getMyScraps,
  getScrapStatistics,
};
