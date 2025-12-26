const ShiftReport = require("../models/ShiftReport");
const User = require("../models/User");
const { AppError } = require("../middleware/errorMiddleware");

// Helper to convert decimal hours to {hours, minutes} object
const decimalToTime = (decimalHours) => {
  const hours = Math.floor(decimalHours);
  const minutes = Math.round((decimalHours - hours) * 60);
  return {
    hours: hours.toString(),
    minutes: minutes.toString(),
  };
};

// Normalize incoming date range (inclusive days)
// If only startDate provided -> endDate becomes same day 23:59:59.999
// If both provided -> endDate set to provided day's 23:59:59.999
// Returns { start, end } or nulls
const normalizeDateRange = (startDate, endDate) => {
  let start = null;
  let end = null;
  if (startDate) {
    start = new Date(startDate);
    if (!isNaN(start)) start.setHours(0, 0, 0, 0);
  }
  if (endDate) {
    end = new Date(endDate);
    if (!isNaN(end)) end.setHours(23, 59, 59, 999);
  }
  if (start && !end) {
    end = new Date(start);
    end.setHours(23, 59, 59, 999);
  }
  return { start, end };
};

// @desc    Get dashboard statistics with filtering, pagination, and sorting
// @route   GET /api/dashboard/statistics
// @access  Private
const getDashboardStatistics = async (req, res, next) => {
  const {
    shift,
    startDate,
    endDate,
    machineId,
    userId,
    page = 1,
    limit = 10,
    sortBy = "performance",
    order = "desc",
  } = req.query;

  try {
    // Build match query for filtering
    let matchQuery = {};

    if (shift) {
      matchQuery.shift = shift.toUpperCase();
    }

    if (startDate || endDate) {
      const { start, end } = normalizeDateRange(startDate, endDate);
      matchQuery.date = {};
      if (start) matchQuery.date.$gte = start;
      if (end) matchQuery.date.$lte = end;
    }

    if (machineId) {
      matchQuery.machineId = machineId;
    }

    if (userId) {
      matchQuery.userId = userId;
    }

    // Aggregation pipeline for user performance ranking
    // Convert nested hour/minute objects to decimal hour fields before grouping
    const performanceAggregation = [
      { $match: matchQuery },
      {
        $addFields: {
          runningTimeDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$runningTimeHours.hours", "0"] } },
              {
                $divide: [
                  {
                    $toDouble: { $ifNull: ["$runningTimeHours.minutes", "0"] },
                  },
                  60,
                ],
              },
            ],
          },
          breakdownDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$breakdownHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$breakdownHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
          setupDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$setupHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$setupHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
          otherDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$otherHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$otherHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
        },
      },
      {
        $group: {
          _id: "$userId",
          performanceCount: { $sum: 1 },
          avgProductivity: { $avg: "$productivityKm" },
          avgTarget: { $avg: "$targetKmPerShift" },
          avgRunningTime: { $avg: "$runningTimeDecimal" },
          avgBreakdownTime: { $avg: "$breakdownDecimal" },
          avgSetupTime: { $avg: "$setupDecimal" },
          avgOtherTime: { $avg: "$otherDecimal" },
          totalProductivity: { $sum: "$productivityKm" },
          totalRunningTime: { $sum: "$runningTimeDecimal" },
          totalBreakdownTime: { $sum: "$breakdownDecimal" },
          totalSetupTime: { $sum: "$setupDecimal" },
          totalOtherTime: { $sum: "$otherDecimal" },
          lastShiftDate: { $max: "$date" },
          firstShiftDate: { $min: "$date" },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 1,
          userId: "$_id",
          userName: {
            $concat: ["$user.firstName", " ", "$user.lastName"],
          },
          userEmail: "$user.email",
          userRole: "$user.role",
          performanceCount: 1,
          avgProductivity: {
            $round: ["$avgProductivity", 2],
          },
          avgTarget: {
            $round: ["$avgTarget", 2],
          },
          avgRunningTime: {
            $round: ["$avgRunningTime", 2],
          },
          avgBreakdownTime: {
            $round: ["$avgBreakdownTime", 2],
          },
          avgSetupTime: {
            $round: ["$avgSetupTime", 2],
          },
          avgOtherTime: {
            $round: ["$avgOtherTime", 2],
          },
          totalProductivity: {
            $round: ["$totalProductivity", 2],
          },
          totalRunningTime: {
            $round: ["$totalRunningTime", 2],
          },
          totalBreakdownTime: {
            $round: ["$totalBreakdownTime", 2],
          },
          totalSetupTime: {
            $round: ["$totalSetupTime", 2],
          },
          totalOtherTime: {
            $round: ["$totalOtherTime", 2],
          },
          lastShiftDate: 1,
          firstShiftDate: 1,
          // Calculate achievement percentage
          achievementPercentage: {
            $cond: [
              { $gt: ["$avgTarget", 0] },
              {
                $round: [
                  {
                    $multiply: [
                      { $divide: ["$avgProductivity", "$avgTarget"] },
                      100,
                    ],
                  },
                  2,
                ],
              },
              0,
            ],
          },
          // Calculate availability percentage (runningTime / 8 hours per shift)
          availabilityPercentage: {
            $round: [
              { $multiply: [{ $divide: ["$avgRunningTime", 8] }, 100] },
              2,
            ],
          },
        },
      },
    ];

    // Determine sort field and order
    let sortField = "avgProductivity";
    let sortOrder = order === "asc" ? 1 : -1;

    switch (sortBy.toLowerCase()) {
      case "performance":
        sortField = "avgProductivity";
        break;
      case "achievement":
        sortField = "achievementPercentage";
        break;
      case "availability":
        sortField = "availabilityPercentage";
        break;
      case "count":
        sortField = "performanceCount";
        break;
      case "date":
        sortField = "lastShiftDate";
        break;
      case "name":
        sortField = "userName";
        break;
      default:
        sortField = "avgProductivity";
    }

    // Add sort to aggregation
    performanceAggregation.push({
      $sort: { [sortField]: sortOrder },
    });

    // Get total count before pagination
    const totalCount = await ShiftReport.aggregate([
      { $match: matchQuery },
      { $group: { _id: "$userId" } },
      { $count: "total" },
    ]);

    const total = totalCount.length > 0 ? totalCount[0].total : 0;

    // Add pagination
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.max(1, parseInt(limit));
    const skip = (pageNum - 1) * limitNum;

    performanceAggregation.push({ $skip: skip }, { $limit: limitNum });

    // Execute aggregation
    const userPerformance = await ShiftReport.aggregate(performanceAggregation);

    // Get overall statistics (convert time objects to decimals first)
    const overallStats = await ShiftReport.aggregate([
      { $match: matchQuery },
      {
        $addFields: {
          runningTimeDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$runningTimeHours.hours", "0"] } },
              {
                $divide: [
                  {
                    $toDouble: { $ifNull: ["$runningTimeHours.minutes", "0"] },
                  },
                  60,
                ],
              },
            ],
          },
          breakdownDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$breakdownHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$breakdownHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
          setupDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$setupHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$setupHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
          otherDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$otherHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$otherHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          totalReports: { $sum: 1 },
          avgProductivity: { $avg: "$productivityKm" },
          totalProductivity: { $sum: "$productivityKm" },
          avgRunningTime: { $avg: "$runningTimeDecimal" },
          totalRunningTime: { $sum: "$runningTimeDecimal" },
          avgBreakdownTime: { $avg: "$breakdownDecimal" },
          totalBreakdownTime: { $sum: "$breakdownDecimal" },
          avgSetupTime: { $avg: "$setupDecimal" },
          totalSetupTime: { $sum: "$setupDecimal" },
          avgOtherTime: { $avg: "$otherDecimal" },
          totalOtherTime: { $sum: "$otherDecimal" },
          avgTarget: { $avg: "$targetKmPerShift" },
          uniqueUsers: { $sum: 1 },
          uniqueMachines: { $addToSet: "$machineId" },
        },
      },
      {
        $project: {
          _id: 0,
          totalReports: 1,
          uniqueUsersCount: { $size: { $ifNull: [[], []] } }, // Placeholder, will calculate separately
          uniqueMachinesCount: { $size: "$uniqueMachines" },
          avgProductivity: { $round: ["$avgProductivity", 2] },
          totalProductivity: { $round: ["$totalProductivity", 2] },
          avgRunningTime: { $round: ["$avgRunningTime", 2] },
          totalRunningTime: { $round: ["$totalRunningTime", 2] },
          avgBreakdownTime: { $round: ["$avgBreakdownTime", 2] },
          totalBreakdownTime: { $round: ["$totalBreakdownTime", 2] },
          avgSetupTime: { $round: ["$avgSetupTime", 2] },
          totalSetupTime: { $round: ["$totalSetupTime", 2] },
          avgOtherTime: { $round: ["$avgOtherTime", 2] },
          totalOtherTime: { $round: ["$totalOtherTime", 2] },
          avgTarget: { $round: ["$avgTarget", 2] },
          overallAchievementPercentage: {
            $cond: [
              { $gt: ["$avgTarget", 0] },
              {
                $round: [
                  {
                    $multiply: [
                      { $divide: ["$avgProductivity", "$avgTarget"] },
                      100,
                    ],
                  },
                  2,
                ],
              },
              0,
            ],
          },
          overallAvailabilityPercentage: {
            $round: [
              { $multiply: [{ $divide: ["$avgRunningTime", 8] }, 100] },
              2,
            ],
          },
        },
      },
    ]);

    // Get unique users count
    const uniqueUsersCount = await ShiftReport.distinct("userId", matchQuery);

    // Add uniqueUsersCount to overallStats
    if (overallStats.length > 0) {
      overallStats[0].uniqueUsersCount = uniqueUsersCount.length;
    }

    const statistics = overallStats.length > 0 ? overallStats[0] : null;

    // Calculate MTTR and MTTF for tickets matching the same filters
    const Ticket = require("../models/Ticket");
    let ticketMatchQuery = {};
    
    if (shift) {
      ticketMatchQuery.shift = shift.toUpperCase();
    }

    if (startDate || endDate) {
      const { start, end } = normalizeDateRange(startDate, endDate);
      ticketMatchQuery.date = {};
      if (start) ticketMatchQuery.date.$gte = start;
      if (end) ticketMatchQuery.date.$lte = end;
    }

    if (machineId) {
      // Get machine number for the given machineId
      const Machine = require("../models/Machine");
      const machine = await Machine.findById(machineId);
      if (machine) {
        ticketMatchQuery.machineNumber = machine.machineNumber;
      }
    }

    // Get all tickets for MTTR and MTTF calculation
    const allTickets = await Ticket.find(ticketMatchQuery)
      .select('status createdAt updatedAt')
      .sort({ createdAt: 1 })
      .lean();

    // Calculate MTTR (Mean Time To Repair)
    const closedTickets = allTickets.filter(t => t.status === 'closed');
    let mttrHours = 0;
    if (closedTickets.length > 0) {
      const totalRepairTime = closedTickets.reduce((sum, ticket) => {
        const repairTime = (new Date(ticket.updatedAt) - new Date(ticket.createdAt)) / (1000 * 60 * 60);
        return sum + repairTime;
      }, 0);
      mttrHours = totalRepairTime / closedTickets.length;
    }

    // Calculate MTTF (Mean Time To Failure)
    let mttfHours = 0;
    if (allTickets.length > 1) {
      const timeBetweenFailures = [];
      for (let i = 1; i < allTickets.length; i++) {
        const timeDiff = (new Date(allTickets[i].createdAt) - new Date(allTickets[i-1].createdAt)) / (1000 * 60 * 60);
        timeBetweenFailures.push(timeDiff);
      }
      if (timeBetweenFailures.length > 0) {
        mttfHours = timeBetweenFailures.reduce((sum, time) => sum + time, 0) / timeBetweenFailures.length;
      }
    }

    // Calculate MTBF (Mean Time Between Failures)
    const mtbfHours = mttfHours + mttrHours;

    // Add reliability metrics to statistics
    const reliabilityMetrics = {
      mttr: {
        hours: Math.round(mttrHours * 100) / 100,
        description: "Mean Time To Repair - Average time to resolve tickets"
      },
      mttf: {
        hours: Math.round(mttfHours * 100) / 100,
        description: "Mean Time To Failure - Average time between ticket creations"
      },
      mtbf: {
        hours: Math.round(mtbfHours * 100) / 100,
        description: "Mean Time Between Failures - MTTF + MTTR"
      },
      totalTickets: allTickets.length,
      closedTickets: closedTickets.length
    };

    res.status(200).json({
      success: true,
      data: {
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(total / limitNum),
          totalResults: total,
          resultsPerPage: limitNum,
        },
        filters: {
          shift: shift || null,
          startDate: startDate || null,
          endDate: endDate || null,
          machineId: machineId || null,
          userId: userId || null,
        },
        overallStatistics: statistics,
        reliabilityMetrics: reliabilityMetrics,
        userPerformanceRanking: userPerformance,
      },
    });
  } catch (error) {
    console.error("Dashboard statistics error:", error);
    return next(new AppError("Error fetching dashboard statistics", 500));
  }
};

// @desc    Get shift statistics summary
// @route   GET /api/dashboard/shift-summary
// @access  Private
const getShiftSummary = async (req, res, next) => {
  const { shift, startDate, endDate, machineId } = req.query;

  try {
    let matchQuery = {};

    if (shift) {
      matchQuery.shift = shift.toUpperCase();
    }

    if (startDate || endDate) {
      const { start, end } = normalizeDateRange(startDate, endDate);
      matchQuery.date = {};
      if (start) matchQuery.date.$gte = start;
      if (end) matchQuery.date.$lte = end;
    }

    if (machineId) {
      matchQuery.machineId = machineId;
    }

    const shiftSummary = await ShiftReport.aggregate([
      { $match: matchQuery },
      {
        $addFields: {
          runningTimeDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$runningTimeHours.hours", "0"] } },
              {
                $divide: [
                  {
                    $toDouble: { $ifNull: ["$runningTimeHours.minutes", "0"] },
                  },
                  60,
                ],
              },
            ],
          },
          breakdownDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$breakdownHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$breakdownHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
          setupDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$setupHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$setupHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
          otherDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$otherHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$otherHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
        },
      },
      {
        $group: {
          _id: "$shift",
          count: { $sum: 1 },
          avgProductivity: { $avg: "$productivityKm" },
          totalProductivity: { $sum: "$productivityKm" },
          avgRunningTime: { $avg: "$runningTimeDecimal" },
          avgBreakdownTime: { $avg: "$breakdownDecimal" },
          avgSetupTime: { $avg: "$setupDecimal" },
          avgOtherTime: { $avg: "$otherDecimal" },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          shift: "$_id",
          reportsCount: "$count",
          avgProductivity: { $round: ["$avgProductivity", 2] },
          totalProductivity: { $round: ["$totalProductivity", 2] },
          avgRunningTime: { $round: ["$avgRunningTime", 2] },
          avgBreakdownTime: { $round: ["$avgBreakdownTime", 2] },
          avgSetupTime: { $round: ["$avgSetupTime", 2] },
          avgOtherTime: { $round: ["$avgOtherTime", 2] },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: shiftSummary,
    });
  } catch (error) {
    console.error("Shift summary error:", error);
    return next(new AppError("Error fetching shift summary", 500));
  }
};

// @desc    Get comprehensive ticket statistics with time metrics
// @route   GET /api/dashboard/ticket-statistics
// @access  Private
const getTicketStatistics = async (req, res, next) => {
  const { startDate, endDate, type, status, shift, machineNumber } = req.query;

  try {
    const Ticket = require("../models/Ticket");

    // Build match query for filtering
    let matchQuery = {};

    if (startDate || endDate) {
      const { start, end } = normalizeDateRange(startDate, endDate);
      matchQuery.date = {};
      if (start) matchQuery.date.$gte = start;
      if (end) matchQuery.date.$lte = end;
    }

    if (type) {
      matchQuery.type = type.toLowerCase();
    }

    if (status) {
      matchQuery.status = status.toLowerCase();
    }

    if (shift) {
      matchQuery.shift = shift.toUpperCase();
    }

    if (machineNumber) {
      matchQuery.machineNumber = machineNumber.toUpperCase();
    }

    // Calculate time between status changes (pending to closed)
    const timeMetrics = await Ticket.aggregate([
      { $match: matchQuery },
      {
        $project: {
          _id: 1,
          ticketNumber: 1,
          type: 1,
          status: 1,
          createdAt: 1,
          updatedAt: 1,
          resolutionTimeMs: {
            $cond: [
              { $eq: ["$status", "closed"] },
              { $subtract: ["$updatedAt", "$createdAt"] },
              null,
            ],
          },
          resolutionTimeDays: {
            $cond: [
              { $eq: ["$status", "closed"] },
              {
                $divide: [
                  { $subtract: ["$updatedAt", "$createdAt"] },
                  1000 * 60 * 60 * 24, // Convert ms to days
                ],
              },
              null,
            ],
          },
          resolutionTimeHours: {
            $cond: [
              { $eq: ["$status", "closed"] },
              {
                $divide: [
                  { $subtract: ["$updatedAt", "$createdAt"] },
                  1000 * 60 * 60, // Convert ms to hours
                ],
              },
              null,
            ],
          },
        },
      },
    ]);

    // Get closed tickets only for time calculations
    const closedTickets = timeMetrics.filter((t) => t.status === "closed");

    const resolutionTimes =
      closedTickets.length > 0
        ? {
            avgResolutionTimeHours:
              closedTickets.reduce(
                (sum, t) => sum + (t.resolutionTimeHours || 0),
                0
              ) / closedTickets.length,
            minResolutionTimeHours: Math.min(
              ...closedTickets.map((t) => t.resolutionTimeHours || Infinity)
            ),
            maxResolutionTimeHours: Math.max(
              ...closedTickets.map((t) => t.resolutionTimeHours || -Infinity)
            ),
            totalClosedTickets: closedTickets.length,
          }
        : {
            avgResolutionTimeHours: 0,
            minResolutionTimeHours: 0,
            maxResolutionTimeHours: 0,
            totalClosedTickets: 0,
          };

    // Calculate MTTR (Mean Time To Repair) - Average time to resolve closed tickets
    const mttrHours = closedTickets.length > 0 
      ? closedTickets.reduce((sum, t) => sum + (t.resolutionTimeHours || 0), 0) / closedTickets.length
      : 0;

    // Calculate MTTF (Mean Time To Failure) - Average time between ticket creations
    let mttfHours = 0;
    if (timeMetrics.length > 1) {
      // Sort tickets by creation date
      const sortedTickets = timeMetrics
        .filter(t => t.createdAt)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      
      if (sortedTickets.length > 1) {
        // Calculate time between consecutive failures
        const timeBetweenFailures = [];
        for (let i = 1; i < sortedTickets.length; i++) {
          const timeDiff = (new Date(sortedTickets[i].createdAt) - new Date(sortedTickets[i-1].createdAt)) / (1000 * 60 * 60); // hours
          timeBetweenFailures.push(timeDiff);
        }
        
        // Average time between failures
        if (timeBetweenFailures.length > 0) {
          mttfHours = timeBetweenFailures.reduce((sum, time) => sum + time, 0) / timeBetweenFailures.length;
        }
      }
    }

    // Calculate MTBF (Mean Time Between Failures) - MTTF + MTTR
    const mtbfHours = mttfHours + mttrHours;

    // Status distribution
    const statusDistribution = await Ticket.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Type distribution
    const typeDistribution = await Ticket.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: "$type",
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Overall ticket statistics
    const overallStats = await Ticket.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalTickets: { $sum: 1 },
          pendingTickets: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
          inProgressTickets: {
            $sum: { $cond: [{ $eq: ["$status", "in-progress"] }, 1, 0] },
          },
          closedTickets: {
            $sum: { $cond: [{ $eq: ["$status", "closed"] }, 1, 0] },
          },
          uniqueUsers: { $addToSet: "$userId" },
          uniqueMachines: { $addToSet: "$machineNumber" },
        },
      },
      {
        $project: {
          _id: 0,
          totalTickets: 1,
          pendingTickets: 1,
          inProgressTickets: 1,
          closedTickets: 1,
          uniqueUsersCount: { $size: "$uniqueUsers" },
          uniqueMachinesCount: {
            $size: {
              $filter: {
                input: "$uniqueMachines",
                as: "machine",
                cond: { $ne: ["$$machine", null] },
              },
            },
          },
          pendingPercentage: {
            $round: [
              {
                $multiply: [
                  { $divide: ["$pendingTickets", "$totalTickets"] },
                  100,
                ],
              },
              2,
            ],
          },
          inProgressPercentage: {
            $round: [
              {
                $multiply: [
                  { $divide: ["$inProgressTickets", "$totalTickets"] },
                  100,
                ],
              },
              2,
            ],
          },
          closedPercentage: {
            $round: [
              {
                $multiply: [
                  { $divide: ["$closedTickets", "$totalTickets"] },
                  100,
                ],
              },
              2,
            ],
          },
        },
      },
    ]);

    const stats = overallStats.length > 0 ? overallStats[0] : null;

    res.status(200).json({
      success: true,
      data: {
        filters: {
          startDate: startDate || null,
          endDate: endDate || null,
          type: type || null,
          status: status || null,
          shift: shift || null,
          machineNumber: machineNumber || null,
        },
        overallStatistics: stats,
        statusDistribution: statusDistribution.map((s) => ({
          status: s._id,
          count: s.count,
        })),
        typeDistribution: typeDistribution.map((t) => ({
          type: t._id,
          count: t.count,
        })),
        resolutionMetrics: {
          avgResolutionTimeHours:
            Math.round(resolutionTimes.avgResolutionTimeHours * 100) / 100,
          minResolutionTimeHours:
            Math.round(resolutionTimes.minResolutionTimeHours * 100) / 100,
          maxResolutionTimeHours:
            Math.round(resolutionTimes.maxResolutionTimeHours * 100) / 100,
          totalClosedTickets: resolutionTimes.totalClosedTickets,
          mttr: {
            hours: Math.round(mttrHours * 100) / 100,
            description: "Mean Time To Repair - Average time to resolve tickets"
          },
          mttf: {
            hours: Math.round(mttfHours * 100) / 100,
            description: "Mean Time To Failure - Average time between ticket creations"
          },
          mtbf: {
            hours: Math.round(mtbfHours * 100) / 100,
            description: "Mean Time Between Failures - MTTF + MTTR"
          }
        },
      },
    });
  } catch (error) {
    console.error("Ticket statistics error:", error);
    return next(new AppError("Error fetching ticket statistics", 500));
  }
};

// @desc    Get ticket summary by shift
// @route   GET /api/dashboard/ticket-summary
// @access  Private
const getTicketSummary = async (req, res, next) => {
  const { startDate, endDate, type } = req.query;

  try {
    const Ticket = require("../models/Ticket");

    let matchQuery = {};

    if (startDate || endDate) {
      const { start, end } = normalizeDateRange(startDate, endDate);
      matchQuery.date = {};
      if (start) matchQuery.date.$gte = start;
      if (end) matchQuery.date.$lte = end;
    }

    if (type) {
      matchQuery.type = type.toLowerCase();
    }

    // Tickets by shift
    const ticketsByShift = await Ticket.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: "$shift",
          totalTickets: { $sum: 1 },
          closed: {
            $sum: { $cond: [{ $eq: ["$status", "closed"] }, 1, 0] },
          },
          pending: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
          inProgress: {
            $sum: { $cond: [{ $eq: ["$status", "in-progress"] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          shift: "$_id",
          totalTickets: 1,
          closed: 1,
          pending: 1,
          inProgress: 1,
          closureRate: {
            $round: [
              { $multiply: [{ $divide: ["$closed", "$totalTickets"] }, 100] },
              2,
            ],
          },
        },
      },
    ]);

    // Tickets by type
    const ticketsByType = await Ticket.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: "$type",
          totalTickets: { $sum: 1 },
          closed: {
            $sum: { $cond: [{ $eq: ["$status", "closed"] }, 1, 0] },
          },
          pending: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
          inProgress: {
            $sum: { $cond: [{ $eq: ["$status", "in-progress"] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          type: "$_id",
          totalTickets: 1,
          closed: 1,
          pending: 1,
          inProgress: 1,
          closureRate: {
            $round: [
              { $multiply: [{ $divide: ["$closed", "$totalTickets"] }, 100] },
              2,
            ],
          },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        byShift: ticketsByShift,
        byType: ticketsByType,
      },
    });
  } catch (error) {
    console.error("Ticket summary error:", error);
    return next(new AppError("Error fetching ticket summary", 500));
  }
};

// @desc    Get shift report statistics grouped by machine
// @route   GET /api/dashboard/shift-by-machine
// @access  Private
const getShiftByMachine = async (req, res, next) => {
  const { startDate, endDate, shift } = req.query;

  try {
    const Machine = require("../models/Machine");

    // Build match query
    let matchQuery = {};
    if (startDate || endDate) {
      const { start, end } = normalizeDateRange(startDate, endDate);
      matchQuery.date = {};
      if (start) matchQuery.date.$gte = start;
      if (end) matchQuery.date.$lte = end;
    }
    if (shift) {
      matchQuery.shift = shift.toUpperCase();
    }

    const aggregation = [
      { $match: matchQuery },
      {
        $addFields: {
          runningTimeDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$runningTimeHours.hours", "0"] } },
              {
                $divide: [
                  {
                    $toDouble: { $ifNull: ["$runningTimeHours.minutes", "0"] },
                  },
                  60,
                ],
              },
            ],
          },
          breakdownDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$breakdownHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$breakdownHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
          setupDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$setupHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$setupHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
          otherDecimal: {
            $add: [
              { $toDouble: { $ifNull: ["$otherHours.hours", "0"] } },
              {
                $divide: [
                  { $toDouble: { $ifNull: ["$otherHours.minutes", "0"] } },
                  60,
                ],
              },
            ],
          },
        },
      },
      {
        $group: {
          _id: "$machineId",
          reportsCount: { $sum: 1 },
          avgProductivity: { $avg: "$productivityKm" },
          totalProductivity: { $sum: "$productivityKm" },
          avgRunningTime: { $avg: "$runningTimeDecimal" },
          avgBreakdownTime: { $avg: "$breakdownDecimal" },
          avgSetupTime: { $avg: "$setupDecimal" },
          avgOtherTime: { $avg: "$otherDecimal" },
          lastReportDate: { $max: "$date" },
        },
      },
      {
        $lookup: {
          from: "machines",
          localField: "_id",
          foreignField: "_id",
          as: "machine",
        },
      },
      { $unwind: "$machine" },
      {
        $project: {
          _id: 0,
          machine: "$machine.machineNumber",
          reportsCount: 1,
          avgProductivity: { $round: ["$avgProductivity", 2] },
          totalProductivity: { $round: ["$totalProductivity", 2] },
          avgRunningTime: { $round: ["$avgRunningTime", 2] },
          avgBreakdownTime: { $round: ["$avgBreakdownTime", 2] },
          avgSetupTime: { $round: ["$avgSetupTime", 2] },
          avgOtherTime: { $round: ["$avgOtherTime", 2] },
        },
      },
      { $sort: { machine: 1 } },
    ];

    const results = await ShiftReport.aggregate(aggregation);

    res.status(200).json({ success: true, data: results });
  } catch (error) {
    console.error("Shift by machine error:", error);
    return next(
      new AppError("Error fetching shift by machine statistics", 500)
    );
  }
};

module.exports = {
  getDashboardStatistics,
  getShiftSummary,
  getTicketStatistics,
  getTicketSummary,
  getShiftByMachine,
};
