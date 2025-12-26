const ProductCard = require("../models/ProductCard");
const { AppError } = require("../middleware/errorMiddleware");

// @desc    Create a new product card
// @route   POST /api/cards/product
// @access  Private
const createProductCard = async (req, res, next) => {
  const {
    orderNumber,
    size,
    receptionNumber,
    receptionLength,
    machine,
    shift,
    notes,
    qualityNotes,
    operator,
    connectorType,
    nextStage,
    emptySpoolWeight,
    grossSpoolWeight,
    netSpoolWeight,
    date,
    remarks,
  } = req.body;

  // Get user's full name
  const userName = `${req.user.firstName} ${req.user.lastName}`;

  // Create product card
  const productCard = await ProductCard.create({
    userId: req.user._id,
    userName,
    orderNumber,
    size,
    receptionNumber,
    receptionLength,
    machine,
    shift: shift.toUpperCase(),
    notes: notes || "",
    qualityNotes: qualityNotes || "",
    operator,
    connectorType: connectorType || "",
    nextStage: nextStage || "",
    emptySpoolWeight: emptySpoolWeight || 0,
    grossSpoolWeight: grossSpoolWeight || 0,
    netSpoolWeight: netSpoolWeight || 0,
    date: date || Date.now(),
    ...(remarks && { remarks }),
  });

  res.status(201).json({
    success: true,
    message: "Product card created successfully",
    productCard,
  });
};

// @desc    Get all product cards
// @route   GET /api/cards/product
// @access  Private
const getProductCards = async (req, res) => {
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

  const productCards = await ProductCard.find(query)
    .populate("userId", "firstName lastName email")
    .sort({ date: -1 });

  res.status(200).json({
    success: true,
    count: productCards.length,
    productCards,
  });
};

// @desc    Get product card by ID
// @route   GET /api/cards/product/:id
// @access  Private
const getProductCardById = async (req, res, next) => {
  const productCard = await ProductCard.findById(req.params.id).populate(
    "userId",
    "firstName lastName email"
  );

  if (!productCard) {
    return next(new AppError("Product card not found", 404));
  }

  res.status(200).json({
    success: true,
    productCard,
  });
};

// @desc    Update product card
// @route   PATCH /api/cards/product/:id
// @access  Private
const updateProductCard = async (req, res, next) => {
  const productCard = await ProductCard.findById(req.params.id);

  if (!productCard) {
    return next(new AppError("Product card not found", 404));
  }

  const {
    orderNumber,
    size,
    receptionNumber,
    receptionLength,
    machine,
    shift,
    notes,
    qualityNotes,
    operator,
    connectorType,
    nextStage,
    emptySpoolWeight,
    grossSpoolWeight,
    netSpoolWeight,
    date,
    remarks,
  } = req.body;

  if (orderNumber) productCard.orderNumber = orderNumber;
  if (size) productCard.size = size;
  if (receptionNumber) productCard.receptionNumber = receptionNumber;
  if (receptionLength !== undefined) productCard.receptionLength = receptionLength;
  if (machine) productCard.machine = machine;
  if (shift) productCard.shift = shift.toUpperCase();
  if (notes !== undefined) productCard.notes = notes;
  if (qualityNotes !== undefined) productCard.qualityNotes = qualityNotes;
  if (operator) productCard.operator = operator;
  if (connectorType !== undefined) productCard.connectorType = connectorType;
  if (nextStage !== undefined) productCard.nextStage = nextStage;
  if (emptySpoolWeight !== undefined) productCard.emptySpoolWeight = emptySpoolWeight;
  if (grossSpoolWeight !== undefined) productCard.grossSpoolWeight = grossSpoolWeight;
  if (netSpoolWeight !== undefined) productCard.netSpoolWeight = netSpoolWeight;
  if (date) productCard.date = date;
  if (remarks !== undefined) productCard.remarks = remarks;

  await productCard.save();

  res.status(200).json({
    success: true,
    message: "Product card updated successfully",
    productCard,
  });
};

// @desc    Delete product card
// @route   DELETE /api/cards/product/:id
// @access  Private
const deleteProductCard = async (req, res, next) => {
  const productCard = await ProductCard.findById(req.params.id);

  if (!productCard) {
    return next(new AppError("Product card not found", 404));
  }

  await productCard.deleteOne();

  res.status(200).json({
    success: true,
    message: "Product card deleted successfully",
  });
};

// @desc    Get current user's product cards
// @route   GET /api/cards/product/my-cards
// @access  Private
const getMyProductCards = async (req, res) => {
  const productCards = await ProductCard.find({ userId: req.user._id }).sort({
    date: -1,
  });

  res.status(200).json({
    success: true,
    count: productCards.length,
    productCards,
  });
};

module.exports = {
  createProductCard,
  getProductCards,
  getProductCardById,
  updateProductCard,
  deleteProductCard,
  getMyProductCards,
};
