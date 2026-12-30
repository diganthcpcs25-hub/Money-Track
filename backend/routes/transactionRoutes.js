const express = require("express");
const router = express.Router();

const authenticateDevice = require("../middleware/deviceAuth");

const {
  createTransaction,
  getTransactions,
  updateTransaction,
  deleteTransaction,
  restoreTransaction,
  getDashboard,
} = require("../controllers/transactionController");

const {
  getHistorySummary,
} = require("../controllers/historySummaryController");

const {
  getFinancialReport,
} = require("../controllers/reportController");

// Require device authentication for all transaction routes
router.use(authenticateDevice);

// Add transaction
router.post("/", createTransaction);

// Get transactions
router.get("/", getTransactions);

// Dashboard
router.get("/dashboard", getDashboard);

// History summary
router.get("/history-summary", getHistorySummary);

// Financial reports
router.get("/reports", getFinancialReport);

// Update transaction
router.put("/:id", updateTransaction);

// Delete transaction
router.delete("/:id", deleteTransaction);

// Restore transaction
router.patch("/:id/restore", restoreTransaction);

module.exports = router;