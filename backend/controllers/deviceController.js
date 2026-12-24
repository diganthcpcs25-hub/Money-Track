const crypto = require("crypto");
const Device = require("../models/Device");

const registerDevice = async (req, res) => {
  try {
    // Generate a secure random device token
    const deviceToken = crypto.randomBytes(32).toString("hex");

    // Hash the token before storing it
    const tokenHash = crypto
      .createHash("sha256")
      .update(deviceToken)
      .digest("hex");

    // Create a new device
    const device = await Device.create({
      tokenHash,
    });

    res.status(201).json({
      message: "Device registered successfully",
      deviceId: device._id,
      deviceToken,
    });
  } catch (error) {
    console.error("Device registration error:", error.message);

    res.status(500).json({
      message: "Device registration failed",
    });
  }
};

module.exports = {
  registerDevice,
};