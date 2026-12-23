const Transaction = require("../models/Transaction");

// Add a new transaction
const createTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.create(req.body);

    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get all transactions
// Get all non-deleted transactions
const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({
      isDeleted: { $ne: true },
    }).sort({
      date: -1,
    });

    res.status(200).json(transactions);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Update an existing transaction
const updateTransaction = async (req, res) => {
  try {
    const { amount, type, category, description } = req.body;

    // Only update fields that were provided
    const updates = {};

    if (amount !== undefined) updates.amount = amount;
    if (type !== undefined) updates.type = type;
    if (category !== undefined) updates.category = category;
    if (description !== undefined) updates.description = description;

    const transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    res.status(200).json(transaction);
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

// Soft delete a transaction
const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndUpdate(
      {
        _id: req.params.id,
        isDeleted: { $ne: true },
      },
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      },
      {
        new: true,
      }
    );

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found or already deleted",
      });
    }

    res.status(200).json({
      message: "Transaction deleted successfully",
      transaction,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

module.exports = {
  createTransaction,
  getTransactions,
  updateTransaction,
  deleteTransaction,
};