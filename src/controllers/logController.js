const Log = require("../models/Log");

// Helper function to normalize dates to midnight UTC
// This ensures dates are saved as-is without timezone conversion
function normalizeDates(data) {
  const dateFields = ['receivedDate', 'holdDate', 'receivedHoldDate', 'releaseDate'];
  const normalizedData = { ...data };

  dateFields.forEach(field => {
    if (normalizedData[field]) {
      const date = new Date(normalizedData[field]);
      // Set to midnight UTC
      normalizedData[field] = new Date(Date.UTC(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        0,
        0,
        0,
        0
      ));
    }
  });

  return normalizedData;
}

// @desc    Create a new log
// @route   POST /api/logs
// @access  Private
exports.createLog = async (req, res) => {
  const {
    rfqNo,
    salesMan,
    noOfItems,
    customerName,
    checker,
    destination,
    country,
    receivedDate,
    holdDate,
    receivedHoldDate,
    releaseDate,
    situation,
    notes,
    maker,
  } = req.body;

  const normalizedData = normalizeDates({
    rfqNo,
    salesMan,
    noOfItems,
    customerName,
    maker: maker || (req.user ? `${req.user.firstName} ${req.user.lastName}` : undefined),
    checker,
    destination,
    country,
    receivedDate,
    holdDate,
    receivedHoldDate,
    releaseDate,
    situation,
    notes,
  });

  const log = await Log.create(normalizedData);

  res.status(201).json({
    success: true,
    data: log,
  });
};

// @desc    Get all logs with optional date filtering
// @route   GET /api/logs?startDate=&endDate=
// @access  Private
exports.getLogs = async (req, res) => {
  const { startDate, endDate } = req.query;

  let filter = {};

  // Add date filtering if provided
  if (startDate || endDate) {
    filter.receivedDate = {};
    
    if (startDate) {
      filter.receivedDate.$gte = new Date(startDate);
    }
    
    if (endDate) {
      // Set to end of day for endDate
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.receivedDate.$lte = end;
    }
  }

  const logs = await Log.find(filter).sort({ receivedDate: -1 });

  res.status(200).json({
    success: true,
    count: logs.length,
    data: logs,
  });
};

// @desc    Get a single log by ID
// @route   GET /api/logs/:id
// @access  Private
exports.getLogById = async (req, res) => {
  const log = await Log.findById(req.params.id);

  if (!log) {
    return res.status(404).json({
      success: false,
      message: "Log not found",
    });
  }

  res.status(200).json({
    success: true,
    data: log,
  });
};

// @desc    Update a log
// @route   PUT /api/logs/:id
// @access  Private
exports.updateLog = async (req, res) => {
  let log = await Log.findById(req.params.id);

  if (!log) {
    return res.status(404).json({
      success: false,
      message: "Log not found",
    });
  }

  const normalizedData = normalizeDates(req.body);

  log = await Log.findByIdAndUpdate(req.params.id, normalizedData, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    data: log,
  });
};

// @desc    Delete a log
// @route   DELETE /api/logs/:id
// @access  Private
exports.deleteLog = async (req, res) => {
  const log = await Log.findById(req.params.id);

  if (!log) {
    return res.status(404).json({
      success: false,
      message: "Log not found",
    });
  }

  await log.deleteOne();

  res.status(200).json({
    success: true,
    message: "Log deleted successfully",
    data: {},
  });
};
