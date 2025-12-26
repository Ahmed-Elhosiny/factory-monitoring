const SalesMan = require("../models/SalesMan");

// @desc    Create a new sales man
// @route   POST /api/sales-men
// @access  Private
exports.createSalesMan = async (req, res) => {
  const { name, phoneNumber, email } = req.body;

  // Check if email already exists
  const existingSalesMan = await SalesMan.findOne({ email });

  if (existingSalesMan) {
    return res.status(400).json({
      success: false,
      message: "Email already exists",
    });
  }

  const salesMan = await SalesMan.create({
    name,
    phoneNumber,
    email,
  });

  res.status(201).json({
    success: true,
    data: salesMan,
  });
};

// @desc    Get all sales men
// @route   GET /api/sales-men
// @access  Private
exports.getSalesMen = async (req, res) => {
  const salesMen = await SalesMan.find({}).sort({ name: 1 });

  res.status(200).json({
    success: true,
    count: salesMen.length,
    data: salesMen,
  });
};

// @desc    Get a single sales man by ID
// @route   GET /api/sales-men/:id
// @access  Private
exports.getSalesManById = async (req, res) => {
  const salesMan = await SalesMan.findById(req.params.id);

  if (!salesMan) {
    return res.status(404).json({
      success: false,
      message: "Sales man not found",
    });
  }

  res.status(200).json({
    success: true,
    data: salesMan,
  });
};

// @desc    Update a sales man
// @route   PUT /api/sales-men/:id
// @access  Private
exports.updateSalesMan = async (req, res) => {
  let salesMan = await SalesMan.findById(req.params.id);

  if (!salesMan) {
    return res.status(404).json({
      success: false,
      message: "Sales man not found",
    });
  }

  // Check if email is being changed and if it already exists
  if (req.body.email && req.body.email !== salesMan.email) {
    const existingSalesMan = await SalesMan.findOne({ email: req.body.email });

    if (existingSalesMan) {
      return res.status(400).json({
        success: false,
        message: "Email already exists",
      });
    }
  }

  salesMan = await SalesMan.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    data: salesMan,
  });
};

// @desc    Delete a sales man
// @route   DELETE /api/sales-men/:id
// @access  Private
exports.deleteSalesMan = async (req, res) => {
  const salesMan = await SalesMan.findById(req.params.id);

  if (!salesMan) {
    return res.status(404).json({
      success: false,
      message: "Sales man not found",
    });
  }

  await salesMan.deleteOne();

  res.status(200).json({
    success: true,
    message: "Sales man deleted successfully",
    data: {},
  });
};
