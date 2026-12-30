const UserSettings = require("../models/UserSettings");

// Get device settings
const getSettings = async (req, res) => {
  try {
    let settings = await UserSettings.findOne({
      deviceId: req.deviceId,
    });

    if (!settings) {
      settings = await UserSettings.create({
        deviceId: req.deviceId,
      });
    }

    res.status(200).json(settings);
  } catch (error) {
    res.status(500).json({
      message: "Failed to get settings",
      error: error.message,
    });
  }
};

// Update device settings
const updateSettings = async (req, res) => {
  try {
    const allowedFields = [
      "monthlyBudget",
      "dailySpendingLimit",
      "savingsGoal",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        const value = Number(req.body[field]);

        if (!Number.isFinite(value) || value < 0) {
          return res.status(400).json({
            message: `${field} must be a valid non-negative number`,
          });
        }

        updates[field] = value;
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "Provide at least one valid setting",
      });
    }

    const settings = await UserSettings.findOneAndUpdate(
      { deviceId: req.deviceId },
      {
        $set: updates,
        $setOnInsert: { deviceId: req.deviceId },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      message: "Settings updated successfully",
      settings,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update settings",
      error: error.message,
    });
  }
};

module.exports = {
  getSettings,
  updateSettings,
};