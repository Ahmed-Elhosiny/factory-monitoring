const express = require("express");
const router = express.Router();
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicketStatus,
  getMyTickets,
} = require("../controllers/ticketController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validationMiddleware");

// Protect all routes
router.use(protect);

// @route   POST /api/tickets
// All authenticated users can create tickets
router.post("/", validate("createTicket"), createTicket);

// @route   GET /api/tickets/my-tickets
// Get current user's tickets
router.get("/my-tickets", getMyTickets);

// @route   GET /api/tickets
// All authenticated users can see all tickets
router.get("/", getTickets);

// @route   GET /api/tickets/:id
// Get ticket by ID
router.get("/:id", getTicketById);

// @route   PATCH /api/tickets/:id/status
// Update ticket status
router.patch("/:id/status", validate("updateTicketStatus"), updateTicketStatus);

module.exports = router;
