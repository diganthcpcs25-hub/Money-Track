const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

dotenv.config();

const app = express();

// Allow the server to read JSON data
app.use(express.json());

// Connect transaction routes
app.use(
  "/api/transactions",
  require("./routes/transactionRoutes")
);

// Connect device routes
app.use(
  "/api/devices",
  require("./routes/deviceRoutes")
);

// Connect settings routes
app.use(
  "/api/settings",
  require("./routes/settingsRoutes")
);

// Connect category routes
app.use(
  "/api/categories",
  require("./routes/categoryRoutes")
);

// Test homepage
app.get("/", (req, res) => {
  res.send("MoneyTrack Backend Running");
});

const PORT = process.env.PORT || 5000;

// Start after connecting to MongoDB
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server Running on Port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
  }
};

startServer();