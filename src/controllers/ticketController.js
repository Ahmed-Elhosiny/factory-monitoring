const Ticket = require("../models/Ticket");
const Machine = require("../models/Machine");
const { AppError } = require("../middleware/errorMiddleware");
const { sendTicketNotification } = require("../config/config_email");

// @desc    Create a new ticket
// @route   POST /api/tickets
// @access  Private/Operator
const createTicket = async (req, res, next) => {
  const { attachment, cause, type, shift, date } = req.body;
  let { machineNumber } = req.body;
  // Verify machine exists only if machineNumber is provided
  if (machineNumber) {
    const machine = await Machine.findOne({
      machineNumber: machineNumber.toUpperCase().trim(),
    });

    if (!machine) {
      return next(
        new AppError(`Machine with number "${machineNumber}" not found`, 404)
      );
    }
  } else machineNumber = "";

  // Get user's full name
  const userName = `${req.user.firstName} ${req.user.lastName}`;

  // Create ticket
  const ticket = await Ticket.create({
    userId: req.user._id,
    userName,
    date: date || Date.now(),
    attachment: attachment || [],
    cause,
    machineNumber: machineNumber.toUpperCase().trim(),
    type: type.toLowerCase(),
    shift: shift.toUpperCase(),
    status: "pending",
  });

  // Send email notification
  const ticketData = {
    userName,
    machineNumber: ticket.machineNumber,
    shift: ticket.shift,
    date: ticket.date,
    cause: ticket.cause,
    status: ticket.status,
    attachment: ticket.attachment,
  };

  // Send email asynchronously (don't wait for it)
  sendTicketNotification(ticket.type, ticketData).catch((error) => {
    console.error("Failed to send ticket notification email:", error);
    // Don't fail the request if email fails
  });

  res.status(201).json({
    success: true,
    message: "Ticket created successfully",
    ticket,
  });
};

// @desc    Get all tickets
// @route   GET /api/tickets
// @access  Private
const getTickets = async (req, res) => {
  const { type, status, machineNumber, shift, startDate, endDate } = req.query;

  // Build query
  let query = {};

  if (type) query.type = type.toLowerCase();
  if (status) query.status = status.toLowerCase();
  if (machineNumber) query.machineNumber = machineNumber.toUpperCase().trim();
  if (shift) query.shift = shift.toUpperCase();
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  const tickets = await Ticket.find(query)
    .populate("userId", "email phoneNumber firstName lastName role")
    .sort({ date: -1, createdAt: -1 });

  res.status(200).json({
    success: true,
    count: tickets.length,
    tickets,
  });
};

// @desc    Get ticket by ID
// @route   GET /api/tickets/:id
// @access  Private
const getTicketById = async (req, res, next) => {
  const ticket = await Ticket.findById(req.params.id)
    .populate("userId", "email phoneNumber firstName lastName role")
    .populate("updatedBy", "email phoneNumber firstName lastName role");

  if (!ticket) {
    return next(new AppError("Ticket not found", 404));
  }

  res.status(200).json({
    success: true,
    ticket,
  });
};

// @desc    Update ticket status
// @route   PATCH /api/tickets/:id/status
// @access  Private (role-based: quality can edit quality tickets, etc.)
const updateTicketStatus = async (req, res, next) => {
  const { status } = req.body;
  const ticketId = req.params.id;

  // Find ticket
  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return next(new AppError("Ticket not found", 404));
  }

  // Update ticket status and set updatedBy
  ticket.status = status.toLowerCase();
  ticket.updatedBy = req.user._id;
  await ticket.save();

  // Populate updatedBy user details before sending response
  await ticket.populate(
    "updatedBy",
    "email phoneNumber firstName lastName role"
  );

  res.status(200).json({
    success: true,
    message: "Ticket status updated successfully",
    ticket,
  });
};

// @desc    Get my tickets (tickets created by the current user)
// @route   GET /api/tickets/my-tickets
// @access  Private
const getMyTickets = async (req, res) => {
  const tickets = await Ticket.find({ userId: req.user._id }).sort({
    date: -1,
    createdAt: -1,
  });

  res.status(200).json({
    success: true,
    count: tickets.length,
    tickets,
  });
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicketStatus,
  getMyTickets,
};
