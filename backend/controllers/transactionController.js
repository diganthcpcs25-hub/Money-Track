const Transaction = require("../models/Transaction");

// Escape special characters in search input
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Build transaction filters
const buildFilter = (query, deviceId) => {
  const {
    type,
    category,
    classification,
    search,
    minAmount,
    maxAmount,
    startDate,
    endDate,
  } = query;

  const filter = {
    deviceId,
    isDeleted: { $ne: true },
  };

  if (type && !["income", "expense"].includes(type)) {
    return { error: "Invalid transaction type" };
  }

  if (type) {
    filter.type = type;
  }

  if (category) {
    filter.category = category;
  }

  if (
    classification &&
    !["needs", "wants", "unnecessary"].includes(classification)
  ) {
    return { error: "Invalid classification" };
  }

  if (classification) {
    filter.classification = classification;
  }

  if (search) {
    if (typeof search !== "string" || search.length > 100) {
      return { error: "Search text is too long or invalid" };
    }

    const searchRegex = {
      $regex: escapeRegex(search),
      $options: "i",
    };

    filter.$or = [
      { category: searchRegex },
      { merchant: searchRegex },
      { source: searchRegex },
      { description: searchRegex },
    ];
  }

  if (minAmount !== undefined || maxAmount !== undefined) {
    const min = Number(minAmount);
    const max = Number(maxAmount);

    if (
      (minAmount !== undefined &&
        (!Number.isFinite(min) || min < 0)) ||
      (maxAmount !== undefined &&
        (!Number.isFinite(max) || max < 0))
    ) {
      return { error: "Invalid amount filter" };
    }

    if (
      minAmount !== undefined &&
      maxAmount !== undefined &&
      min > max
    ) {
      return {
        error: "Minimum amount cannot exceed maximum amount",
      };
    }

    filter.amount = {};

    if (minAmount !== undefined) {
      filter.amount.$gte = min;
    }

    if (maxAmount !== undefined) {
      filter.amount.$lte = max;
    }
  }

  if (startDate || endDate) {
    filter.date = {};

    if (startDate) {
      const start = new Date(startDate);

      if (Number.isNaN(start.getTime())) {
        return { error: "Invalid start date" };
      }

      filter.date.$gte = start;
    }

    if (endDate) {
      const end = new Date(endDate);

      if (Number.isNaN(end.getTime())) {
        return { error: "Invalid end date" };
      }

      filter.date.$lte = end;
    }

    if (
      filter.date.$gte &&
      filter.date.$lte &&
      filter.date.$gte > filter.date.$lte
    ) {
      return {
        error: "Start date cannot be after end date",
      };
    }
  }

  return { filter };
};

// Add a new transaction
const createTransaction = async (req, res) => {
  try {
    const body = req.body || {};

    const transaction = await Transaction.create({
      amount: body.amount,
      type: body.type,
      category: body.category,
      classification:
        body.type === "expense"
          ? body.classification || "needs"
          : undefined,
      paymentMethod: body.paymentMethod,
      merchant: body.merchant,
      source: body.source,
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
      message:
        statusCode === 400
          ? error.message
          : "Unable to create transaction",
    });
  }
};

// Get transactions with search and filters
const getTransactions = async (req, res) => {
  try {
    const { page = "1", limit = "10" } = req.query;

    const result = buildFilter(req.query, req.deviceId);

    if (result.error) {
      return res.status(400).json({
        message: result.error,
      });
    }

    const filter = result.filter;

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

// Dashboard calculations
const getDashboard = async (req, res) => {
  try {
    const now = new Date();

    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    const startOfNextMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );

    const result = await Transaction.aggregate([
      {
        $match: {
          deviceId: req.deviceId,
          isDeleted: { $ne: true },
        },
      },
      {
        $group: {
          _id: null,

          totalIncome: {
            $sum: {
              $cond: [
                { $eq: ["$type", "income"] },
                "$amount",
                0,
              ],
            },
          },

          totalExpenses: {
            $sum: {
              $cond: [
                { $eq: ["$type", "expense"] },
                "$amount",
                0,
              ],
            },
          },

          needsSpending: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "expense"] },
                    { $eq: ["$classification", "needs"] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },

          wantsSpending: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "expense"] },
                    { $eq: ["$classification", "wants"] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },

          unnecessarySpending: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "expense"] },
                    { $eq: ["$classification", "unnecessary"] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },

          monthlyIncome: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "income"] },
                    { $gte: ["$date", startOfMonth] },
                    { $lt: ["$date", startOfNextMonth] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },

          monthlyExpenses: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "expense"] },
                    { $gte: ["$date", startOfMonth] },
                    { $lt: ["$date", startOfNextMonth] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
        },
      },
    ]);

    const totals = result[0] || {
      totalIncome: 0,
      totalExpenses: 0,
      needsSpending: 0,
      wantsSpending: 0,
      unnecessarySpending: 0,
      monthlyIncome: 0,
      monthlyExpenses: 0,
    };

    const currentBalance =
      totals.totalIncome - totals.totalExpenses;

    const monthlyNetRemaining =
      totals.monthlyIncome - totals.monthlyExpenses;

    const savingsRate =
      totals.monthlyIncome > 0
        ? Number(
            (
              (monthlyNetRemaining / totals.monthlyIncome) *
              100
            ).toFixed(2)
          )
        : 0;

    res.status(200).json({
      totalIncome: totals.totalIncome,
      totalExpenses: totals.totalExpenses,
      currentBalance,

      classificationBreakdown: {
        needs: totals.needsSpending,
        wants: totals.wantsSpending,
        unnecessary: totals.unnecessarySpending,
      },

      monthlySummary: {
        income: totals.monthlyIncome,
        expenses: totals.monthlyExpenses,
        netRemaining: monthlyNetRemaining,
      },

      savingsRate,
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);

    res.status(500).json({
      message: "Unable to retrieve dashboard data",
    });
  }
};

// Transaction History Summary
const getHistorySummary = async (req, res) => {
  try {
    const result = buildFilter(req.query, req.deviceId);

    if (result.error) {
      return res.status(400).json({
        message: result.error,
      });
    }

    const summary = await Transaction.aggregate([
      {
        $match: result.filter,
      },
      {
        $group: {
          _id: null,

          totalTransactions: {
            $sum: 1,
          },

          totalIncome: {
            $sum: {
              $cond: [
                { $eq: ["$type", "income"] },
                "$amount",
                0,
              ],
            },
          },

          totalExpenses: {
            $sum: {
              $cond: [
                { $eq: ["$type", "expense"] },
                "$amount",
                0,
              ],
            },
          },

          needsSpending: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "expense"] },
                    { $eq: ["$classification", "needs"] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },

          wantsSpending: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "expense"] },
                    { $eq: ["$classification", "wants"] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },

          unnecessarySpending: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$type", "expense"] },
                    { $eq: ["$classification", "unnecessary"] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
        },
      },
    ]);

    const totals = summary[0] || {
      totalTransactions: 0,
      totalIncome: 0,
      totalExpenses: 0,
      needsSpending: 0,
      wantsSpending: 0,
      unnecessarySpending: 0,
    };

    const netRemaining =
      totals.totalIncome - totals.totalExpenses;

    res.status(200).json({
      totalTransactions: totals.totalTransactions,

      totalIncome: totals.totalIncome,

      totalExpenses: totals.totalExpenses,

      netRemaining,

      classificationBreakdown: {
        needs: totals.needsSpending,
        wants: totals.wantsSpending,
        unnecessary: totals.unnecessarySpending,
      },
    });
  } catch (error) {
    console.error("History summary error:", error.message);

    res.status(500).json({
      message: "Unable to retrieve transaction history summary",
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
      "classification",
      "paymentMethod",
      "merchant",
      "source",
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

    if (updates.type === "income") {
      delete updates.classification;
    }

    if (
      updates.type === "expense" &&
      updates.classification === undefined
    ) {
      updates.classification = "needs";
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided for update",
      });
    }

    const updateQuery = {
      $set: updates,
    };

    if (updates.type === "income") {
      updateQuery.$unset = {
        classification: "",
      };
    }

    const transaction = await Transaction.findOneAndUpdate(
      {
        _id: req.params.id,
        deviceId: req.deviceId,
        isDeleted: { $ne: true },
      },
      updateQuery,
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
      message:
        statusCode === 400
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
  getDashboard,
  getHistorySummary,
  updateTransaction,
  deleteTransaction,
  restoreTransaction,
};