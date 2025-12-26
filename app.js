require("dotenv").config();
require("express-async-errors");
const express = require("express");
const cors = require("cors");
const connectDB = require("./src/config/config_db");
const { errorHandler, notFound } = require("./src/middleware/errorMiddleware");

// Import routes
const authRoutes = require("./src/routes/authRoutes");
const userRoutes = require("./src/routes/userRoutes");
const machineRoutes = require("./src/routes/machineRoutes");
const shiftReportRoutes = require("./src/routes/shiftReportRoutes");
const ticketRoutes = require("./src/routes/ticketRoutes");
const dashboardRoutes = require("./src/routes/dashboardRoutes");
const scrapRoutes = require("./src/routes/scrapRoutes");
const guideRoutes = require("./src/routes/guideRoutes");
const cardRoutes = require("./src/routes/cardRoutes");
const logRoutes = require("./src/routes/logRoutes");
const salesManRoutes = require("./src/routes/salesManRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection middleware for serverless
let isConnected = false;

app.use(async (req, res, next) => {
  if (!isConnected) {
    try {
      await connectDB();
      isConnected = true;
    } catch (error) {
      console.error("Failed to connect to database:", error);
      return res.status(503).json({
        success: false,
        message: "Database connection failed",
      });
    }
  }
  next();
});

// Request logging middleware (development)
if (process.env.NODE_ENV === "development") {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });
}

// Health check route
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/machines", machineRoutes);
app.use("/api/shift-reports", shiftReportRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/scraps", scrapRoutes);
app.use("/api/guides", guideRoutes);
app.use("/api/cards", cardRoutes);
app.use("/api/logs", logRoutes);
app.use("/api/sales-men", salesManRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
