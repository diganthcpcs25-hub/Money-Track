const crypto = require("crypto");
const Device = require("../models/Device");

const authenticateDevice = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Device authentication required",
      });
    }

    const deviceToken = authHeader.split(" ")[1];

    // A 32-byte token encoded as hexadecimal has 64 characters
    if (!/^[a-f0-9]{64}$/i.test(deviceToken)) {
      return res.status(401).json({
        message: "Invalid device credential",
      });
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(deviceToken)
      .digest("hex");

    const device = await Device.findOne({
      tokenHash,
      isActive: true,
    });

    if (!device) {
      return res.status(401).json({
        message: "Device not authorised",
      });
    }

    device.lastSeenAt = new Date();
    await device.save();

    req.deviceId = device._id;

    next();
  } catch (error) {
    console.error("Device authentication error:", error.message);

    res.status(500).json({
      message: "Authentication failed",
    });
  }
};

module.exports = authenticateDevice;