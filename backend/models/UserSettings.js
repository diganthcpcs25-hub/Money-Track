const mongoose = require("mongoose");

const userSettingsSchema = new mongoose.Schema(
  {
    deviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Device",
      required: true,
      unique: true,
    },

    monthlyBudget: {
      type: Number,
      min: 0,
      default: 0,
    },

    dailySpendingLimit: {
      type: Number,
      min: 0,
      default: 0,
    },

    savingsGoal: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "UserSettings",
  userSettingsSchema
);