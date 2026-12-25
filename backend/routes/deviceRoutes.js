const express = require("express");
const router = express.Router();

const {
  registerDevice,
} = require("../controllers/deviceController");

const registrationLimiter = require("../middleware/registrationLimiter");

// Limit repeated device registration attempts
router.post("/register", registrationLimiter, registerDevice);

module.exports = router;