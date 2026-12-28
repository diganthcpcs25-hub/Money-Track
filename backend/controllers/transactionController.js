
const Transaction = require("../models/Transaction");

// Escape special characters in search input
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Add a new transaction
const createTransaction = async (req, res) => {
  try {
    const body = req.body || {};

    const transaction = await Transaction.create({
      amount: body.amount,
      type: body.type,
      category: body.category,
      description: body.description,
      date: body.date,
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
      message: statusCode === 400
        ? error.message
        : "Unable to create transaction",
    });
  }
};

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
      page = "1",
      limit = "10",
    } = req.query;

    const filter = {
      deviceId: req.deviceId,
      isDeleted: { $ne: true },
    };

    if (type && !["income", "expense"].includes(type)) {
      return res.status(400).json({
        message: "Invalid transaction type",
      });
    }

    if (type) filter.type = type;

    if (category) {
      filter.category = category;
    }

    if (search) {
      if (search.length > 100) {
        return res.status(400).json({
          message: "Search text is too long",
        });
      }

      filter.description = {
        $regex: escapeRegex(search),
        $options: "i",
      };
    }

    if (minAmount !== undefined || maxAmount !== undefined) {
      const min = Number(minAmount);
      const max = Number(maxAmount);

      if (
        (minAmount !== undefined && (!Number.isFinite(min) || min < 0)) ||
        (maxAmount !== undefined && (!Number.isFinite(max) || max < 0))
      ) {
        return res.status(400).json({
          message: "Invalid amount filter",
        });
      }

      if (
        minAmount !== undefined &&
        maxAmount !== undefined &&
        min > max
      ) {
        return res.status(400).json({
          message: "Minimum amount cannot exceed maximum amount",
        });
      }

      filter.amount = {};

      if (minAmount !== undefined) filter.amount.$gte = min;
      if (maxAmount !== undefined) filter.amount.$lte = max;
    }

    if (startDate || endDate) {
      filter.date = {};

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            message: "Invalid start date",
          });
        }

        filter.date.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            message: "Invalid end date",
          });
        }

        filter.date.$lte = end;
      }

      if (
        filter.date.$gte &&
        filter.date.$lte &&
        filter.date.$gte > filter.date.$lte
      ) {
        return res.status(400).json({
          message: "Start date cannot be after end date",
        });
      }
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(limitNumber) ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        message: "Invalid page or limit value",
      });
    }

    const skip = (pageNumber - 1) * limitNumber;

    const totalTransactions =
      await Transaction.countDocuments(filter);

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
    res.status(500).json({
      message: "Unable to retrieve transactions",
    });
  }
};

// Update an existing transaction
const updateTransaction = async (req, res) => {
  try {
    const body = req.body || {};
    const allowedFields = [
      "amount",
      "type",
      "category",
      "description",
      "date",
    ];

    const updates = {};

    for (const field of Object.keys(body)) {
      if (!allowedFields.includes(field)) {
        return res.status(400).json({
          message: `Field '${field}' cannot be updated`,
        });
      }

      updates[field] = body[field];
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided for update",
      });
    }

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
    const statusCode =
      error.name === "ValidationError" ||
      error.name === "CastError"
        ? 400
        : 500;

    res.status(statusCode).json({
      message: statusCode === 400
        ? error.message
        : "Unable to update transaction",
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
      { new: true }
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