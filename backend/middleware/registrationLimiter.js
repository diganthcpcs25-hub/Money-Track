const rateLimit = require("express-rate-limit");

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,

  message: {
    message: "Too many registration attempts. Please try again later.",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});

module.exports = registrationLimiter;