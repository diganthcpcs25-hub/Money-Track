const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    deviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Device",
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than zero"],
    },

    type: {
      type: String,
      enum: ["income", "expense"],
      required: [true, "Transaction type is required"],
    },

    category: {
  type: String,
  required: [true, "Category is required"],
  trim: true,
  minlength: [1, "Category cannot be empty"],
},

    classification: {
  type: String,
  enum: ["needs", "wants", "unnecessary"],
  default: function () {
    return this.type === "expense" ? "needs" : undefined;
  },
},

    

    paymentMethod: {
      type: String,
      enum: ["UPI", "Cash", "Credit Card", "Debit Card", "Other"],
      default: "Other",
    },

    merchant: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    source: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    description: {
      type: String,
      trim: true,
      maxlength: [200, "Description cannot exceed 200 characters"],
      default: "",
    },

    date: {
      type: Date,
      default: Date.now,
      required: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Classification is only applicable to expenses


module.exports = mongoose.model(
  "Transaction",
  transactionSchema
);