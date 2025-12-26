const mongoose = require("mongoose");

const machineSchema = new mongoose.Schema(
  {
    machineNumber: {
      type: String,
      required: [true, "Machine number is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    machineName: {
      type: String,
      trim: true,
    },
    targetKmPerShift: {
      type: Number,
      min: [0, "Target cannot be negative"],
    },
    machineImage: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Machine", machineSchema);
