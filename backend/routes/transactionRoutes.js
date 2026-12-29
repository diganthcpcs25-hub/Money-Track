const express = require("express");

const router = express.Router();

const authenticateDevice = require("../middleware/deviceAuth");

const {
  createTransaction,
  getTransactions,
  getDashboard,
  getHistorySummary,
  updateTransaction,
  deleteTransaction,
  restoreTransaction,
} = require("../controllers/transactionController");

// Require device authentication for all transaction routes
router.use(authenticateDevice);

// Add transaction
router.post("/", createTransaction);

// Get transactions
router.get("/", getTransactions);

// Dashboard summary
router.get("/dashboard", getDashboard);

// Transaction history summary
router.get("/history-summary", getHistorySummary);

// Update transaction
router.put("/:id", updateTransaction);

// Soft-delete transaction
router.delete("/:id", deleteTransaction);

// Restore transaction
router.patch("/:id/restore", restoreTransaction);

module.exports = router;