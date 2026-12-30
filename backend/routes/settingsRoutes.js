const express = require("express");

const router = express.Router();

const authenticateDevice = require("../middleware/deviceAuth");

const {
  getSettings,
  updateSettings,
} = require("../controllers/settingsController");

router.use(authenticateDevice);

router.get("/", getSettings);

router.put("/", updateSettings);

module.exports = router;