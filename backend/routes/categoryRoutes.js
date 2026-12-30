const express = require("express");

const router = express.Router();

const authenticateDevice = require("../middleware/deviceAuth");

const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");

// Require device authentication
router.use(authenticateDevice);

// Get categories
router.get("/", getCategories);

// Add custom category
router.post("/", createCategory);

// Update custom category
router.put("/:id", updateCategory);

// Delete custom category
router.delete("/:id", deleteCategory);

module.exports = router;