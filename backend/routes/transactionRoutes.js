const express = require("express");

const router = express.Router();

const {
  createTransaction,
  getTransactions,
  updateTransaction,
  deleteTransaction,
  restoreTransaction,
} = require("../controllers/transactionController");

// Add transaction
router.post("/", createTransaction);

// Get transactions
router.get("/", getTransactions);

// Update transaction
router.put("/:id", updateTransaction);

// Soft-delete transaction
router.delete("/:id", deleteTransaction);

// Restore deleted transaction
router.patch("/:id/restore", restoreTransaction);

module.exports = router;