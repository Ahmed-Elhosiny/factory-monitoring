const mongoose = require("mongoose");

const scrapSchema = new mongoose.Schema(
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
    shift: {
      type: String,
      enum: ["A", "B", "C"],
      required: [true, "Shift is required"],
      uppercase: true,
    },
    weight: {
      type: Number,
      required: [true, "Weight is required"],
      min: [0, "Weight cannot be negative"],
    },
    type: {
      type: String,
      enum: ["pvc", "xlpe", "hffr"],
      required: [true, "Scrap type is required"],
      lowercase: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
scrapSchema.index({ date: -1 });
scrapSchema.index({ shift: 1 });
scrapSchema.index({ type: 1 });
scrapSchema.index({ userId: 1 });

module.exports = mongoose.model("Scrap", scrapSchema);
