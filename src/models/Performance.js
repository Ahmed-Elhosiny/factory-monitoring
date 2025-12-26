const mongoose = require('mongoose');

const performanceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    shiftReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShiftReport',
      required: [true, 'Shift Report ID is required'],
      unique: true, // One performance record per shift report
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      index: true,
    },
    // Performance metrics
    targetAchievementPercentage: {
      type: Number,
      required: true,
      min: 0,
    },
    availabilityPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    efficiency: {
      type: Number,
      required: true,
      min: 0,
    },
    downtimePercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    utilizationPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    // Raw data for reference
    productivityKm: {
      type: Number,
      required: true,
    },
    targetKmPerShift: {
      type: Number,
      required: true,
    },
    runningTimeHours: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries
performanceSchema.index({ userId: 1, date: -1 });
performanceSchema.index({ date: -1 });

module.exports = mongoose.model('Performance', performanceSchema);

