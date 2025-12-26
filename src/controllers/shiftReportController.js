const ShiftReport = require("../models/ShiftReport");
const Machine = require("../models/Machine");
const Performance = require("../models/Performance");
const { AppError } = require("../middleware/errorMiddleware");

// Helper function to convert hours/minutes object to decimal hours
const timeToDecimal = (timeObj) => {
  if (!timeObj || !timeObj.hours || !timeObj.minutes) return 0;
  const hours = parseFloat(timeObj.hours) || 0;
  const minutes = parseFloat(timeObj.minutes) || 0;
  return hours + minutes / 60;
};

// Helper function to calculate performance metrics
const calculatePerformance = (shiftReport) => {
  const SHIFT_HOURS = 8;

  // Convert time objects to decimal hours for calculations
  const runningTimeDecimal = timeToDecimal(shiftReport.runningTimeHours);
  const breakdownDecimal = timeToDecimal(shiftReport.breakdownHours);
  const setupDecimal = timeToDecimal(shiftReport.setupHours);
  const otherDecimal = timeToDecimal(shiftReport.otherHours);

  // Target achievement percentage
  const targetAchievementPercentage =
    shiftReport.targetKmPerShift && shiftReport.targetKmPerShift > 0
      ? (shiftReport.productivityKm / shiftReport.targetKmPerShift) * 100
      : 0;

  // Availability percentage (running time / total shift hours)
  const availabilityPercentage = (runningTimeDecimal / SHIFT_HOURS) * 100;

  // Efficiency (productivity per running hour)
  const efficiency =
    runningTimeDecimal > 0
      ? shiftReport.productivityKm / runningTimeDecimal
      : 0;

  // Total downtime percentage
  const totalDowntimeHours = breakdownDecimal + setupDecimal + otherDecimal;
  const downtimePercentage = (totalDowntimeHours / SHIFT_HOURS) * 100;

  // Utilization percentage (same as availability)
  const utilizationPercentage = availabilityPercentage;

  return {
    targetAchievementPercentage:
      Math.round(targetAchievementPercentage * 100) / 100,
    availabilityPercentage: Math.round(availabilityPercentage * 100) / 100,
    efficiency: Math.round(efficiency * 100) / 100,
    downtimePercentage: Math.round(downtimePercentage * 100) / 100,
    utilizationPercentage: Math.round(utilizationPercentage * 100) / 100,
    runningTimeDecimal, // Store decimal for Performance model
  };
};

// @desc    Create shift report
// @route   POST /api/shift-reports
// @access  Private/Operator
const createShiftReport = async (req, res, next) => {
  const {
    machineNumber,
    date,
    runningTimeHours,
    breakdownHours,
    setupHours,
    otherHours,
    productivityKm,
    shift,
  } = req.body;

  // Find machine by machineNumber (case-insensitive, but stored as uppercase)
  const machine = await Machine.findOne({
    machineNumber: machineNumber.toUpperCase().trim(),
  });

  if (!machine) {
    return next(
      new AppError(`Machine with number "${machineNumber}" not found`, 404)
    );
  }

  // Determine target: prefer request body (entered by user during report),
  // otherwise use machine.targetKmPerShift (may be null)
  const bodyTarget =
    typeof req.body.targetKmPerShift === "number"
      ? req.body.targetKmPerShift
      : null;
  const targetToUse =
    bodyTarget !== null ? bodyTarget : machine.targetKmPerShift ?? null;

  // Create shift report with determined target
  const shiftReport = await ShiftReport.create({
    userId: req.user._id,
    machineId: machine._id,
    date,
    runningTimeHours,
    breakdownHours,
    setupHours,
    otherHours,
    productivityKm,
    targetKmPerShift: targetToUse,
    shift: shift.toUpperCase(),
  });

  // Calculate performance metrics
  const performanceMetrics = calculatePerformance(shiftReport);

  // Create or update performance record
  await Performance.findOneAndUpdate(
    { shiftReportId: shiftReport._id },
    {
      userId: req.user._id,
      shiftReportId: shiftReport._id,
      date: shiftReport.date,
      targetAchievementPercentage: performanceMetrics.targetAchievementPercentage,
      availabilityPercentage: performanceMetrics.availabilityPercentage,
      efficiency: performanceMetrics.efficiency,
      downtimePercentage: performanceMetrics.downtimePercentage,
      utilizationPercentage: performanceMetrics.utilizationPercentage,
      // Store raw data for reference
      productivityKm: shiftReport.productivityKm,
      targetKmPerShift: shiftReport.targetKmPerShift,
      runningTimeHours: performanceMetrics.runningTimeDecimal, // Store as decimal for calculations
    },
    {
      upsert: true, // Create if doesn't exist, update if exists
      new: true,
      runValidators: true,
    }
  );

  res.status(201).json({
    success: true,
    message: "Shift report submitted successfully",
    shiftReport,
  });
};

// @desc    Get all shift reports (with filters)
// @route   GET /api/shift-reports
// @access  Private/Admin
const getShiftReports = async (req, res) => {
  const { machineId, userId, startDate, endDate } = req.query;

  // Build query
  let query = {};

  if (machineId) query.machineId = machineId;
  if (userId) query.userId = userId;
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  const shiftReports = await ShiftReport.find(query)
    .populate("userId", "email phoneNumber firstName lastName")
    .populate("machineId", "machineNumber")
    .sort({ date: -1 });

  res.status(200).json({
    success: true,
    count: shiftReports.length,
    shiftReports,
  });
};

// @desc    Get shift report by ID
// @route   GET /api/shift-reports/:id
// @access  Private
const getShiftReportById = async (req, res, next) => {
  const shiftReport = await ShiftReport.findById(req.params.id)
    .populate("userId", "email phoneNumber firstName lastName")
    .populate("machineId", "machineNumber targetKmPerShift");

  if (!shiftReport) {
    return next(new AppError("Shift report not found", 404));
  }

  res.status(200).json({
    success: true,
    shiftReport,
  });
};

// @desc    Get operator's own shift reports
// @route   GET /api/shift-reports/my-reports
// @access  Private/Operator
const getMyShiftReports = async (req, res) => {
  const shiftReports = await ShiftReport.find({ userId: req.user._id })
    .populate("machineId", "machineNumber targetKmPerShift")
    .sort({ date: -1 });

  res.status(200).json({
    success: true,
    count: shiftReports.length,
    shiftReports,
  });
};

// @desc    Get aggregated metrics
// @route   GET /api/shift-reports/metrics
// @access  Private/Admin
const getMetrics = async (req, res) => {
  const { machineId, period = "daily", startDate, endDate } = req.query;

  // Build match query
  let matchQuery = {};
  if (machineId) matchQuery.machineId = machineId;
  if (startDate || endDate) {
    matchQuery.date = {};
    if (startDate) matchQuery.date.$gte = new Date(startDate);
    if (endDate) matchQuery.date.$lte = new Date(endDate);
  }

  // Define grouping based on period
  let groupBy;
  switch (period) {
    case "weekly":
      groupBy = { $week: "$date" };
      break;
    case "monthly":
      groupBy = { $month: "$date" };
      break;
    case "daily":
    default:
      groupBy = { $dateToString: { format: "%Y-%m-%d", date: "$date" } };
  }

  const metrics = await ShiftReport.aggregate([
    { $match: matchQuery },
    {
      $addFields: {
        // Convert time objects to decimal hours for aggregation
        runningTimeDecimal: {
          $add: [
            {
              $toDouble: {
                $ifNull: ["$runningTimeHours.hours", "0"],
              },
            },
            {
              $divide: [
                {
                  $toDouble: {
                    $ifNull: ["$runningTimeHours.minutes", "0"],
                  },
                },
                60,
              ],
            },
          ],
        },
        breakdownDecimal: {
          $add: [
            {
              $toDouble: {
                $ifNull: ["$breakdownHours.hours", "0"],
              },
            },
            {
              $divide: [
                {
                  $toDouble: {
                    $ifNull: ["$breakdownHours.minutes", "0"],
                  },
                },
                60,
              ],
            },
          ],
        },
      },
    },
    {
      $group: {
        _id: groupBy,
        averageProductivity: { $avg: "$productivityKm" },
        averageAvailability: {
          $avg: {
            $multiply: [{ $divide: ["$runningTimeDecimal", 8] }, 100],
          },
        },
        averageDowntime: { $avg: "$breakdownDecimal" },
        targetAchieved: {
          $avg: {
            $cond: [
              { $gt: ["$targetKmPerShift", 0] },
              {
                $multiply: [
                  { $divide: ["$productivityKm", "$targetKmPerShift"] },
                  100,
                ],
              },
              0,
            ],
          },
        },
        totalReports: { $sum: 1 },
      },
    },
    { $sort: { _id: -1 } },
  ]);

  res.status(200).json({
    success: true,
    period,
    metrics,
  });
};

module.exports = {
  createShiftReport,
  getShiftReports,
  getShiftReportById,
  getMyShiftReports,
  getMetrics,
};
