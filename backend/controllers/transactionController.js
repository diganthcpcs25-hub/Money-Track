const Transaction = require("../models/Transaction");

// Add a new transaction
const createTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.create({
      ...req.body,
      deviceId: req.deviceId,
    });
    res.status(201).json(transaction);
  } catch (error) {
    const statusCode =
      error.name === "ValidationError" ||
      error.name === "CastError"
        ? 400
        : 500;

    res.status(statusCode).json({
      message: error.message,
    });
  }
};

// Get all transactions
// Get all non-deleted transactions
// Get transactions with search and filters
const getTransactions = async (req, res) => {
  try {
    const {
      type,
      category,
      search,
      minAmount,
      maxAmount,
      startDate,
      endDate,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {
  deviceId: req.deviceId,
  isDeleted: { $ne: true },
};

    if (type) {
      filter.type = type;
    }

    if (category) {
      filter.category = category;
    }

    if (search) {
      filter.description = {
        $regex: search,
        $options: "i",
      };
    }

    if (minAmount || maxAmount) {
      filter.amount = {};

      if (minAmount) {
        filter.amount.$gte = Number(minAmount);
      }

      if (maxAmount) {
        filter.amount.$lte = Number(maxAmount);
      }
    }

    if (startDate || endDate) {
      filter.date = {};

      if (startDate) {
        filter.date.$gte = new Date(startDate);
      }

      if (endDate) {
        filter.date.$lte = new Date(endDate);
      }
    }

    const pageNumber = Math.max(1, Number(page));
const limitNumber = Math.min(100, Math.max(1, Number(limit)));

const skip = (pageNumber - 1) * limitNumber;

const totalTransactions = await Transaction.countDocuments(filter);

const transactions = await Transaction.find(filter)
  .sort({ date: -1 })
  .skip(skip)
  .limit(limitNumber);

res.status(200).json({
  totalTransactions,
  currentPage: pageNumber,
  totalPages: Math.ceil(totalTransactions / limitNumber),
  transactions,
});
  } catch (error) {
    res.status(400).json({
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

    const transaction = await Transaction.findOneAndUpdate(
  {
    _id: req.params.id,
    deviceId: req.deviceId,
    isDeleted: { $ne: true },
  },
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
  deviceId: req.deviceId,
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

// Restore a deleted transaction
const restoreTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndUpdate(
  {
    _id: req.params.id,
    deviceId: req.deviceId,
    isDeleted: true,
  },
      {
        $set: {
          isDeleted: false,
          deletedAt: null,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!transaction) {
      return res.status(404).json({
        message: "Deleted transaction not found",
      });
    }

    res.status(200).json({
      message: "Transaction restored successfully",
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
  restoreTransaction,
};