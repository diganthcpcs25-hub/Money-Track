const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

const connectDB = require("./config/db");

dotenv.config();

const app = express();

// Allow frontend to communicate with backend
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  })
);

// Allow server to read JSON data
app.use(express.json());

// Transaction routes
app.use(
  "/api/transactions",
  require("./routes/transactionRoutes")
);

// Device routes
app.use(
  "/api/devices",
  require("./routes/deviceRoutes")
);

// Settings routes
app.use(
  "/api/settings",
  require("./routes/settingsRoutes")
);

// Category routes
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