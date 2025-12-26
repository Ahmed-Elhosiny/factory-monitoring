const mongoose = require("mongoose");

const deliverCardSchema = new mongoose.Schema(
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
    customerName: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
    },
    lotNumber: {
      type: String,
      required: [true, "Lot number is required"],
      trim: true,
    },
    cableDescription: {
      type: String,
      required: [true, "Cable description is required"],
      trim: true,
    },
    ratedVoltage: {
      type: String,
      required: [true, "Rated voltage is required"],
      trim: true,
    },
    netWeight: {
      type: String,
      required: [true, "Net weight is required"],
      trim: true,
    },
    grossWeight: {
      type: String,
      required: [true, "Gross weight is required"],
      trim: true,
    },
    size: {
      type: String,
      required: [true, "Size is required"],
      trim: true,
    },
    reelDimensions: {
      type: String,
      required: [true, "Reel dimensions are required"],
      trim: true,
    },
    length: {
      type: String,
      required: [true, "Length is required"],
      trim: true,
    },
    drumNumber: {
      type: String,
      required: [true, "Drum number is required"],
      trim: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
deliverCardSchema.index({ date: -1 });
deliverCardSchema.index({ lotNumber: 1 });
deliverCardSchema.index({ customerName: 1 });
deliverCardSchema.index({ drumNumber: 1 });
deliverCardSchema.index({ userId: 1 });

module.exports = mongoose.model("DeliverCard", deliverCardSchema);
