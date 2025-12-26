const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },
    userName: {
      type: String,
      required: [true, "User name is required"],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
    },
    attachment: {
      type: [String],
      default: [],
    },
    cause: {
      type: String,
      required: [true, "Cause is required"],
      trim: true,
    },
    machineNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    type: {
      type: String,
      enum: [
        "quality",
        "maintenance",
        "electrical",
        "mechanical",
        "cleaning",
        "safety",
        "other",
      ],
      required: [true, "Ticket type is required"],
      lowercase: true,
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "closed"],
      default: "pending",
      lowercase: true,
    },
    shift: {
      type: String,
      enum: ["A", "B", "C"],
      required: [true, "Shift is required"],
      uppercase: true,
    },
    ticketNumber: {
      type: String,
      unique: true,
      sparse: true,
      // Format: "A-100", "B-105", etc.
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
ticketSchema.index({ userId: 1, date: -1 });
ticketSchema.index({ machineNumber: 1, date: -1 });
ticketSchema.index({ type: 1, status: 1 });
ticketSchema.index({ status: 1 });

// Pre-save hook to auto-generate ticketNumber
ticketSchema.pre("save", async function (next) {
  // Only generate ticketNumber on creation (when it's not set)
  if (!this.ticketNumber) {
    try {
      const lastTicket = await this.constructor
        .findOne({ shift: this.shift })
        .sort({ createdAt: -1 })
        .select("ticketNumber");

      let nextNumber = 1;

      if (lastTicket && lastTicket.ticketNumber) {
        // Extract number from ticketNumber (e.g., "A-100" -> "100")
        const match = lastTicket.ticketNumber.match(/-(\d+)$/);
        if (match) {
          nextNumber = parseInt(match[1]) + 1;
        }
      }

      // Format: "A-100", "B-105", etc.
      this.ticketNumber = `${this.shift}-${nextNumber}`;
    } catch (error) {
      return next(error);
    }
  }
  next();
});

module.exports = mongoose.model("Ticket", ticketSchema);
