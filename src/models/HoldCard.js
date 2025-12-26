const mongoose = require("mongoose");

const holdCardSchema = new mongoose.Schema(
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
    machine: {
      type: String,
      required: [true, "Machine is required"],
      trim: true,
    },
    orderNumber: {
      type: String,
      required: [true, "Order number is required"],
      trim: true,
    },
    shift: {
      type: String,
      enum: ["A", "B", "C"],
      required: [true, "Shift is required"],
      uppercase: true,
    },
    receptionNumber: {
      type: String,
      required: [true, "Reception number is required"],
      trim: true,
    },
    receptionLength: {
      type: String,
      required: [true, "Reception length is required"],
      trim: true,
    },
    holdCause: {
      type: String,
      required: [true, "Hold cause is required"],
      trim: true,
    },
    producedBy: {
      type: String,
      required: [true, "Producer name is required"],
      trim: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    remarks: {
      type: String,
      enum: ["Accepted", "Refused"],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
holdCardSchema.index({ date: -1 });
holdCardSchema.index({ orderNumber: 1 });
holdCardSchema.index({ machine: 1 });
holdCardSchema.index({ shift: 1 });
holdCardSchema.index({ userId: 1 });

module.exports = mongoose.model("HoldCard", holdCardSchema);
