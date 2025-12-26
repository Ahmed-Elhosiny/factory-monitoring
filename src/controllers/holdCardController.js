const HoldCard = require("../models/HoldCard");
const { AppError } = require("../middleware/errorMiddleware");

// @desc    Create a new hold card
// @route   POST /api/cards/hold
// @access  Private
const createHoldCard = async (req, res, next) => {
  const {
    machine,
    orderNumber,
    shift,
    receptionNumber,
    receptionLength,
    holdCause,
    producedBy,
    date,
    remarks,
  } = req.body;

  // Get user's full name (person who created the hold card)
  const userName = `${req.user.firstName} ${req.user.lastName}`;

  // Create hold card
  const holdCard = await HoldCard.create({
    userId: req.user._id,
    userName,
    machine,
    orderNumber,
    shift: shift.toUpperCase(),
    receptionNumber,
    receptionLength,
    holdCause,
    producedBy,
    date: date || Date.now(),
    ...(remarks && { remarks }),
  });

  res.status(201).json({
    success: true,
    message: "Hold card created successfully",
    holdCard,
  });
};

// @desc    Get all hold cards
// @route   GET /api/cards/hold
// @access  Private
const getHoldCards = async (req, res) => {
  const { orderNumber, machine, shift, startDate, endDate, userId } = req.query;

  // Build query
  let query = {};

  if (orderNumber) query.orderNumber = orderNumber;
  if (machine) query.machine = machine;
  if (shift) query.shift = shift.toUpperCase();
  if (userId) query.userId = userId;

  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  const holdCards = await HoldCard.find(query)
    .populate("userId", "firstName lastName email")
    .sort({ date: -1 });

  res.status(200).json({
    success: true,
    count: holdCards.length,
    holdCards,
  });
};

// @desc    Get hold card by ID
// @route   GET /api/cards/hold/:id
// @access  Private
const getHoldCardById = async (req, res, next) => {
  const holdCard = await HoldCard.findById(req.params.id).populate(
    "userId",
    "firstName lastName email"
  );

  if (!holdCard) {
    return next(new AppError("Hold card not found", 404));
  }

  res.status(200).json({
    success: true,
    holdCard,
  });
};

// @desc    Update hold card
// @route   PATCH /api/cards/hold/:id
// @access  Private
const updateHoldCard = async (req, res, next) => {
  const holdCard = await HoldCard.findById(req.params.id);

  if (!holdCard) {
    return next(new AppError("Hold card not found", 404));
  }

  const {
    machine,
    orderNumber,
    shift,
    receptionNumber,
    receptionLength,
    holdCause,
    producedBy,
    date,
    remarks,
  } = req.body;

  if (machine) holdCard.machine = machine;
  if (orderNumber) holdCard.orderNumber = orderNumber;
  if (shift) holdCard.shift = shift.toUpperCase();
  if (receptionNumber) holdCard.receptionNumber = receptionNumber;
  if (receptionLength !== undefined) holdCard.receptionLength = receptionLength;
  if (holdCause) holdCard.holdCause = holdCause;
  if (producedBy) holdCard.producedBy = producedBy;
  if (date) holdCard.date = date;
  if (remarks !== undefined) holdCard.remarks = remarks;

  await holdCard.save();

  res.status(200).json({
    success: true,
    message: "Hold card updated successfully",
    holdCard,
  });
};

// @desc    Delete hold card
// @route   DELETE /api/cards/hold/:id
// @access  Private
const deleteHoldCard = async (req, res, next) => {
  const holdCard = await HoldCard.findById(req.params.id);

  if (!holdCard) {
    return next(new AppError("Hold card not found", 404));
  }

  await holdCard.deleteOne();

  res.status(200).json({
    success: true,
    message: "Hold card deleted successfully",
  });
};

// @desc    Get current user's hold cards
// @route   GET /api/cards/hold/my-cards
// @access  Private
const getMyHoldCards = async (req, res) => {
  const holdCards = await HoldCard.find({ userId: req.user._id }).sort({
    date: -1,
  });

  res.status(200).json({
    success: true,
    count: holdCards.length,
    holdCards,
  });
};

module.exports = {
  createHoldCard,
  getHoldCards,
  getHoldCardById,
  updateHoldCard,
  deleteHoldCard,
  getMyHoldCards,
};
