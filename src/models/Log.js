const mongoose = require("mongoose");

const logSchema = new mongoose.Schema(
  {
    rating: {
      type: String,
      enum: ["major", "minor", "accurate"],
      required: false,
      trim: true,
    },
  
    rfqNo: {
      type: String,
      required: [true, "RFQ Number is required"],
      trim: true,
    },
    salesMan: {
      type: String,
      required: [true, "Sales Man is required"],
      trim: true,
    },
    noOfItems: {
      type: Number,
      min: [0, "Number of Items must be positive"],
      // Optional field, not required
    },
    customerName: {
      type: String,
      required: [true, "Customer Name is required"],
      trim: true,
    },
    maker: {
      type: String,
      required: [true, "Maker is required"],
      trim: true,
    },
    checker: {
      type: String,
      trim: true,
    },
    destination: {
      type: String,
      enum: ["local", "export"],
      required: [true, "Destination is required"],
    },
    country: {
      type: String,
      trim: true,
    },
    receivedDate: {
      type: Date,
      default: Date.now,
      required: false,
    },
    holdDate: {
      type: Date,
    },
    receivedHoldDate: {
      type: Date,
    },
    releaseDate: {
      type: Date,
    },
    situation: {
      type: String,
      enum: ["Pending", "Hold", "Released", "Repending"],
      default: "Pending",
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Helper function to calculate network days (excluding Fridays)
// NETWORKDAYS.INTL with option 7 excludes only Friday
// Helper function to calculate network days (excluding Fridays)
// NETWORKDAYS.INTL with option 7 excludes only Friday
function calculateNetworkDays(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  // Normalize to midnight UTC
  start.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(0, 0, 0, 0);
  
  // If dates are the same, return 0
  if (start.getTime() === end.getTime()) return 0;
  
  let count = 0;
  const currentDate = new Date(start);
  
  // Start from the day AFTER startDate (exclude start date)
  currentDate.setUTCDate(currentDate.getUTCDate() + 1);
  
  while (currentDate <= end) {
    const dayOfWeek = currentDate.getUTCDay();
    // Exclude Friday (5) AND Saturday (6)
    if (dayOfWeek !== 5 && dayOfWeek !== 6) {
      count++;
    }
    currentDate.setUTCDate(currentDate.getUTCDate() + 1);
  }
  
  return count;
}

// Virtual field for Waiting In Technical
logSchema.virtual("waitingInTechnical").get(function () {
  // If no received date, return 0
  if (!this.receivedDate) return 0;
  
  // Helper to normalize dates to UTC midnight
  const normalizeToUTC = (date) => {
    if (!date) return null;
    const d = new Date(date);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  };
  
  const receivedDate = normalizeToUTC(this.receivedDate);
  const holdDate = normalizeToUTC(this.holdDate);
  const receivedHoldDate = normalizeToUTC(this.receivedHoldDate);
  const releaseDate = normalizeToUTC(this.releaseDate);
  
  let total = 0;
  
  // Add waiting from receivedDate to holdDate
  if (holdDate && receivedDate) {
    total += calculateNetworkDays(receivedDate, holdDate);
  }
  
  // Add waiting from receivedHoldDate to releaseDate
  if (receivedHoldDate && releaseDate) {
    total += calculateNetworkDays(receivedHoldDate, releaseDate);
  }
  
  // If released directly (no hold) and no receivedHoldDate, calculate from receivedDate to releaseDate
  if (releaseDate && !receivedHoldDate && !holdDate) {
    total += calculateNetworkDays(receivedDate, releaseDate);
  }
  
  return total;
});

// Virtual field for Delay
logSchema.virtual("delay").get(function () {
  if (!this.receivedDate) return 0;
  
  const waitingInTechnical = this.waitingInTechnical;
  return Math.max(0, waitingInTechnical - 3);
});
// Set holdDate and releaseDate automatically based on situation changes
logSchema.pre("save", function (next) {
  if (this.isModified("situation")) {
    if (this.situation === "Hold" && !this.holdDate) {
      this.holdDate = new Date();
    }
    if (this.situation === "Released" && !this.releaseDate) {
      this.releaseDate = new Date();
    }
    if (this.situation === "Repending" && !this.receivedHoldDate) {
      this.receivedHoldDate = new Date();
    }
  }
  next();
});

logSchema.pre("findOneAndUpdate", function (next) {
  const update = this.getUpdate();
  if (update && update.situation) {
    if (update.situation === "Hold") {
      update.holdDate = new Date();
    }
    if (update.situation === "Released") {
      update.releaseDate = new Date();
    }
    if (update.situation === "Repending") {
      update.receivedHoldDate = new Date();
    }
    this.setUpdate(update);
  }
  next();
});

module.exports = mongoose.model("Log", logSchema);

