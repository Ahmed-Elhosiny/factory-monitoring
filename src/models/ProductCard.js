const mongoose = require("mongoose");

const productCardSchema = new mongoose.Schema(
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
    orderNumber: {
      type: String,
      required: [true, "Order number is required"],
      trim: true,
    },
    size: {
      type: String,
      required: [true, "Size is required"],
      trim: true,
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
    machine: {
      type: String,
      required: [true, "Machine is required"],
      trim: true,
    },
    shift: {
      type: String,
      enum: ["A", "B", "C"],
      required: [true, "Shift is required"],
      uppercase: true,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    qualityNotes: {
      type: String,
      trim: true,
      default: "",
    },
    operator: {
      type: String,
      required: [true, "Operator is required"],
      trim: true,
    },
    connectorType: {
      type: String,
      trim: true,
      default: "",
    },
    nextStage: {
      type: String,
      trim: true,
      default: "",
    },
    emptySpoolWeight: {
      type: String,
      trim: true,
      default: "",
    },
    grossSpoolWeight: {
      type: String,
      trim: true,
      default: "",
    },
    netSpoolWeight: {
      type: String,
      trim: true,
      default: "",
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
productCardSchema.index({ date: -1 });
productCardSchema.index({ orderNumber: 1 });
productCardSchema.index({ machine: 1 });
productCardSchema.index({ shift: 1 });
productCardSchema.index({ userId: 1 });

module.exports = mongoose.model("ProductCard", productCardSchema);
