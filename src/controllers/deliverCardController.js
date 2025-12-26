const DeliverCard = require("../models/DeliverCard");
const { AppError } = require("../middleware/errorMiddleware");

// @desc    Create a new deliver card
// @route   POST /api/cards/deliver
// @access  Private
const createDeliverCard = async (req, res, next) => {
  const {
    customerName,
    lotNumber,
    cableDescription,
    ratedVoltage,
    netWeight,
    grossWeight,
    size,
    reelDimensions,
    length,
    drumNumber,
    date,
  } = req.body;

  // Get user's full name
  const userName = `${req.user.firstName} ${req.user.lastName}`;

  // Create deliver card
  const deliverCard = await DeliverCard.create({
    userId: req.user._id,
    userName,
    customerName,
    lotNumber,
    cableDescription,
    ratedVoltage,
    netWeight,
    grossWeight,
    size,
    reelDimensions,
    length,
    drumNumber,
    date: date || Date.now(),
  });

  res.status(201).json({
    success: true,
    message: "Deliver card created successfully",
    deliverCard,
  });
};

// @desc    Get all deliver cards
// @route   GET /api/cards/deliver
// @access  Private
const getDeliverCards = async (req, res) => {
  const { customerName, lotNumber, drumNumber, startDate, endDate, userId } =
    req.query;

  // Build query
  let query = {};

  if (customerName)
    query.customerName = { $regex: customerName, $options: "i" };
  if (lotNumber) query.lotNumber = lotNumber;
  if (drumNumber) query.drumNumber = drumNumber;
  if (userId) query.userId = userId;

  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  const deliverCards = await DeliverCard.find(query)
    .populate("userId", "firstName lastName email")
    .sort({ date: -1 });

  res.status(200).json({
    success: true,
    count: deliverCards.length,
    deliverCards,
  });
};

// @desc    Get deliver card by ID
// @route   GET /api/cards/deliver/:id
// @access  Private
const getDeliverCardById = async (req, res, next) => {
  const deliverCard = await DeliverCard.findById(req.params.id).populate(
    "userId",
    "firstName lastName email"
  );

  if (!deliverCard) {
    return next(new AppError("Deliver card not found", 404));
  }

  res.status(200).json({
    success: true,
    deliverCard,
  });
};

// @desc    Update deliver card
// @route   PATCH /api/cards/deliver/:id
// @access  Private
const updateDeliverCard = async (req, res, next) => {
  const deliverCard = await DeliverCard.findById(req.params.id);

  if (!deliverCard) {
    return next(new AppError("Deliver card not found", 404));
  }

  const {
    customerName,
    lotNumber,
    cableDescription,
    ratedVoltage,
    netWeight,
    grossWeight,
    size,
    reelDimensions,
    length,
    drumNumber,
    date,
  } = req.body;

  if (customerName) deliverCard.customerName = customerName;
  if (lotNumber) deliverCard.lotNumber = lotNumber;
  if (cableDescription) deliverCard.cableDescription = cableDescription;
  if (ratedVoltage) deliverCard.ratedVoltage = ratedVoltage;
  if (netWeight !== undefined) deliverCard.netWeight = netWeight;
  if (grossWeight !== undefined) deliverCard.grossWeight = grossWeight;
  if (size) deliverCard.size = size;
  if (reelDimensions) deliverCard.reelDimensions = reelDimensions;
  if (length !== undefined) deliverCard.length = length;
  if (drumNumber) deliverCard.drumNumber = drumNumber;
  if (date) deliverCard.date = date;

  await deliverCard.save();

  res.status(200).json({
    success: true,
    message: "Deliver card updated successfully",
    deliverCard,
  });
};

// @desc    Delete deliver card
// @route   DELETE /api/cards/deliver/:id
// @access  Private
const deleteDeliverCard = async (req, res, next) => {
  const deliverCard = await DeliverCard.findById(req.params.id);

  if (!deliverCard) {
    return next(new AppError("Deliver card not found", 404));
  }

  await deliverCard.deleteOne();

  res.status(200).json({
    success: true,
    message: "Deliver card deleted successfully",
  });
};

// @desc    Get current user's deliver cards
// @route   GET /api/cards/deliver/my-cards
// @access  Private
const getMyDeliverCards = async (req, res) => {
  const deliverCards = await DeliverCard.find({ userId: req.user._id }).sort({
    date: -1,
  });

  res.status(200).json({
    success: true,
    count: deliverCards.length,
    deliverCards,
  });
};

module.exports = {
  createDeliverCard,
  getDeliverCards,
  getDeliverCardById,
  updateDeliverCard,
  deleteDeliverCard,
  getMyDeliverCards,
};
