const Transaction = require("../models/Transaction");

// Escape special characters in search input
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Get transaction history summary
const getHistorySummary = async (req, res) => {
  try {
    const {
      type,
      category,
      classification,
      search,
      minAmount,
      maxAmount,
      startDate,
      endDate,
    } = req.query;

    // Base filter: only transactions belonging to this device
    const filter = {
      deviceId: req.deviceId,
      isDeleted: { $ne: true },
    };

    // Validate transaction type
    if (type && !["income", "expense"].includes(type)) {
      return res.status(400).json({
        message: "Invalid transaction type",
      });
    }

    if (type) {
      filter.type = type;
    }

    // Category filter
    if (category) {
      filter.category = category;
    }

    // Validate classification
    if (
      classification &&
      !["needs", "wants", "unnecessary"].includes(classification)
    ) {
      return res.status(400).json({
        message: "Invalid classification",
      });
    }

    if (classification) {
      filter.classification = classification;
    }

    // Search filter
    if (search) {
      if (search.length > 100) {
        return res.status(400).json({
          message: "Search text is too long",
        });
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

    // Amount filters
    if (minAmount !== undefined || maxAmount !== undefined) {
      const min = Number(minAmount);
      const max = Number(maxAmount);

      if (
        (minAmount !== undefined &&
          (!Number.isFinite(min) || min < 0)) ||
        (maxAmount !== undefined &&
          (!Number.isFinite(max) || max < 0))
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

      if (minAmount !== undefined) {
        filter.amount.$gte = min;
      }

      if (maxAmount !== undefined) {
        filter.amount.$lte = max;
      }
    }

    // Date filters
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

    // Calculate summary for all matching transactions
    const result = await Transaction.aggregate([
      {
        $match: filter,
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

          needs: {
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

          wants: {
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

          unnecessary: {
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

    const totals = result[0] || {
      totalTransactions: 0,
      totalIncome: 0,
      totalExpenses: 0,
      needs: 0,
      wants: 0,
      unnecessary: 0,
    };

    const netRemaining =
      totals.totalIncome - totals.totalExpenses;

    res.status(200).json({
      totalTransactions: totals.totalTransactions,

      totalIncome: totals.totalIncome,

      totalExpenses: totals.totalExpenses,

      netRemaining,

      classificationBreakdown: {
        needs: totals.needs,
        wants: totals.wants,
        unnecessary: totals.unnecessary,
      },
    });
  } catch (error) {
    console.error("History summary error:", error.message);

    res.status(500).json({
      message: "Unable to retrieve transaction history summary",
    });
  }
};

module.exports = {
  getHistorySummary,
};