const Transaction = require("../models/Transaction");

const getFinancialReport = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      type,
      classification,
    } = req.query;

    // Build filters for the current device
    const match = {
      deviceId: req.deviceId,
      isDeleted: false,
    };

    // Filter by transaction type
    if (type) {
      if (!["income", "expense"].includes(type)) {
        return res.status(400).json({
          message: "Invalid transaction type",
        });
      }

      match.type = type;
    }

    // Filter by classification
    if (classification) {
      if (
        !["needs", "wants", "unnecessary"].includes(classification)
      ) {
        return res.status(400).json({
          message: "Invalid classification",
        });
      }

      match.classification = classification;
    }

    // Filter by date range
    if (startDate || endDate) {
      match.date = {};

      if (startDate) {
        const start = new Date(startDate);

        if (isNaN(start.getTime())) {
          return res.status(400).json({
            message: "Invalid start date",
          });
        }

        start.setHours(0, 0, 0, 0);
        match.date.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (isNaN(end.getTime())) {
          return res.status(400).json({
            message: "Invalid end date",
          });
        }

        end.setHours(23, 59, 59, 999);
        match.date.$lte = end;
      }
    }

    // Get overall financial totals
    const summary = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,

          totalTransactions: { $sum: 1 },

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
        },
      },
    ]);

    const totals = summary[0] || {
      totalTransactions: 0,
      totalIncome: 0,
      totalExpenses: 0,
    };

    // Calculate category-wise spending
    const categoryBreakdown = await Transaction.aggregate([
      {
        $match: {
          ...match,
          type: "expense",
        },
      },
      {
        $group: {
          _id: "$category",
          totalAmount: { $sum: "$amount" },
          transactionCount: { $sum: 1 },
        },
      },
      { $sort: { totalAmount: -1 } },
    ]);

    // Find highest individual expenses
    const highestExpenses = await Transaction.find({
      ...match,
      type: "expense",
    })
      .sort({ amount: -1 })
      .limit(5)
      .select("amount category merchant description date");

    // Calculate weekly spending trends
    const weeklyTrends = await Transaction.aggregate([
      {
        $match: {
          ...match,
          type: "expense",
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$date" },
            week: { $week: "$date" },
          },
          totalExpenses: { $sum: "$amount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.week": 1 } },
    ]);

    const netRemaining =
      totals.totalIncome - totals.totalExpenses;

    const savingsRate =
      totals.totalIncome > 0
        ? Number(
            ((netRemaining / totals.totalIncome) * 100).toFixed(2)
          )
        : 0;

    res.status(200).json({
      totalTransactions: totals.totalTransactions,
      totalIncome: totals.totalIncome,
      totalExpenses: totals.totalExpenses,
      netRemaining,
      savingsRate,
      categoryBreakdown,
      highestExpenses,
      weeklyTrends,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to generate financial report",
      error: error.message,
    });
  }
};

module.exports = {
  getFinancialReport,
};