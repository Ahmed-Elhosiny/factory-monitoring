const mongoose = require("mongoose");

// Helper function to convert hours/minutes object to decimal hours
const timeToDecimal = (timeObj) => {
  if (!timeObj || !timeObj.hours || !timeObj.minutes) return 0;
  const hours = parseFloat(timeObj.hours) || 0;
  const minutes = parseFloat(timeObj.minutes) || 0;
  return hours + minutes / 60;
};

// Helper function to convert decimal hours to hours/minutes object
const decimalToTime = (decimalHours) => {
  const hours = Math.floor(decimalHours);
  const minutes = Math.round((decimalHours - hours) * 60);
  return {
    hours: hours.toString(),
    minutes: minutes.toString(),
  };
};

const shiftReportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },
    machineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Machine",
      required: [true, "Machine ID is required"],
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
    },
    runningTimeHours: {
      hours: {
        type: String,
        required: [true, "Running time hours is required"],
      },
      minutes: {
        type: String,
        required: [true, "Running time minutes is required"],
        default: "0",
      },
    },
    breakdownHours: {
      hours: {
        type: String,
        default: "0",
      },
      minutes: {
        type: String,
        default: "0",
      },
    },
    setupHours: {
      hours: {
        type: String,
        default: "0",
      },
      minutes: {
        type: String,
        default: "0",
      },
    },
    otherHours: {
      hours: {
        type: String,
        default: "0",
      },
      minutes: {
        type: String,
        default: "0",
      },
    },
    productivityKm: {
      type: Number,
      required: [true, "Productivity is required"],
      min: [0, "Productivity cannot be negative"],
    },
    targetKmPerShift: {
      type: Number,
      min: [0, "Target cannot be negative"],
      default: null,
    },
    shift: {
      type: String,
      enum: ["A", "B", "C"],
      required: [true, "Shift is required"],
      uppercase: true,
    },
  },
  {
    timestamps: true,
  }
);

// Validate that total hours don't exceed 8
shiftReportSchema.pre("save", function (next) {
  const totalHours =
    timeToDecimal(this.runningTimeHours) +
    timeToDecimal(this.breakdownHours) +
    timeToDecimal(this.setupHours) +
    timeToDecimal(this.otherHours);

  if (totalHours > 8) {
    return next(new Error("Total hours cannot exceed 8 hours per shift"));
  }

  next();
});

// Performance calculation virtual fields
shiftReportSchema.virtual("performance", {
  get: function () {
    const SHIFT_HOURS = 8;

    // Target achievement percentage
    const targetAchievementPercentage =
      this.targetKmPerShift > 0
        ? (this.productivityKm / this.targetKmPerShift) * 100
        : 0;

    // Convert time objects to decimal hours for calculations
    const runningTimeDecimal = timeToDecimal(this.runningTimeHours);
    const breakdownDecimal = timeToDecimal(this.breakdownHours);
    const setupDecimal = timeToDecimal(this.setupHours);
    const otherDecimal = timeToDecimal(this.otherHours);

    // Availability percentage (running time / total shift hours)
    const availabilityPercentage = (runningTimeDecimal / SHIFT_HOURS) * 100;

    // Efficiency (productivity per running hour)
    const efficiency =
      runningTimeDecimal > 0
        ? this.productivityKm / runningTimeDecimal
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
    };
  },
});

// Ensure virtual fields are included in JSON output
shiftReportSchema.set("toJSON", { virtuals: true });
shiftReportSchema.set("toObject", { virtuals: true });

// Index for faster queries
shiftReportSchema.index({ userId: 1, date: -1 });
shiftReportSchema.index({ machineId: 1, date: -1 });

// Export helper functions for use in controllers
shiftReportSchema.statics.timeToDecimal = timeToDecimal;
shiftReportSchema.statics.decimalToTime = decimalToTime;

module.exports = mongoose.model("ShiftReport", shiftReportSchema);
