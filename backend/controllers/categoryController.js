const Category = require("../models/Category");

// Default expense categories
const defaultExpenseCategories = [
  "Food",
  "Groceries",
  "Snacks",
  "Travel",
  "Bus",
  "Metro",
  "Fuel",
  "Education",
  "Rent",
  "Electricity",
  "Healthcare",
  "Shopping",
  "Entertainment",
  "Other Expenses",
];

// Default income categories
const defaultIncomeCategories = [
  "Pocket Money",
  "Salary",
  "Freelancing",
  "Business",
  "Investment Returns",
  "Gifts",
  "Other Income",
];

// Create default categories for a device
const createDefaultCategories = async (deviceId) => {
  const categories = [
    ...defaultExpenseCategories.map((name) => ({
      deviceId,
      name,
      nameKey: name.toLowerCase(),
      type: "expense",
      isDefault: true,
    })),

    ...defaultIncomeCategories.map((name) => ({
      deviceId,
      name,
      nameKey: name.toLowerCase(),
      type: "income",
      isDefault: true,
    })),
  ];

  for (const category of categories) {
    await Category.updateOne(
      {
        deviceId,
        type: category.type,
        nameKey: category.nameKey,
      },
      {
        $setOnInsert: category,
      },
      {
        upsert: true,
      }
    );
  }
};

// Get all categories
const getCategories = async (req, res) => {
  try {
    await createDefaultCategories(req.deviceId);

    const { type } = req.query;

    if (type && !["income", "expense"].includes(type)) {
      return res.status(400).json({
        message: "Type must be income or expense",
      });
    }

    const filter = {
      deviceId: req.deviceId,
    };

    if (type) {
      filter.type = type;
    }

    const categories = await Category.find(filter).sort({
      type: 1,
      name: 1,
    });

    res.status(200).json({
      totalCategories: categories.length,
      categories,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get categories",
      error: error.message,
    });
  }
};

// Add custom category
const createCategory = async (req, res) => {
  try {
    const { name, type } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Category name is required",
      });
    }

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({
        message: "Type must be income or expense",
      });
    }

    const trimmedName = name.trim();

    if (trimmedName.length > 40) {
      return res.status(400).json({
        message: "Category name cannot exceed 40 characters",
      });
    }

    const nameKey = trimmedName.toLowerCase();

    const existingCategory = await Category.findOne({
      deviceId: req.deviceId,
      type,
      nameKey,
    });

    if (existingCategory) {
      return res.status(409).json({
        message: "This category already exists",
      });
    }

    const category = await Category.create({
      deviceId: req.deviceId,
      name: trimmedName,
      nameKey,
      type,
      isDefault: false,
    });

    res.status(201).json({
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This category already exists",
      });
    }

    res.status(500).json({
      message: "Failed to create category",
      error: error.message,
    });
  }
};

// Update custom category
const updateCategory = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Category name is required",
      });
    }

    const trimmedName = name.trim();

    if (trimmedName.length > 40) {
      return res.status(400).json({
        message: "Category name cannot exceed 40 characters",
      });
    }

    const category = await Category.findOne({
      _id: req.params.id,
      deviceId: req.deviceId,
    });

    if (!category) {
      return res.status(404).json({
        message: "Category not found",
      });
    }

    if (category.isDefault) {
      return res.status(403).json({
        message: "Default categories cannot be renamed",
      });
    }

    category.name = trimmedName;
    category.nameKey = trimmedName.toLowerCase();

    await category.save();

    res.status(200).json({
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This category already exists",
      });
    }

    res.status(500).json({
      message: "Failed to update category",
      error: error.message,
    });
  }
};

// Delete custom category
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findOne({
      _id: req.params.id,
      deviceId: req.deviceId,
    });

    if (!category) {
      return res.status(404).json({
        message: "Category not found",
      });
    }

    if (category.isDefault) {
      return res.status(403).json({
        message: "Default categories cannot be deleted",
      });
    }

    await category.deleteOne();

    res.status(200).json({
      message: "Category deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete category",
      error: error.message,
    });
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};