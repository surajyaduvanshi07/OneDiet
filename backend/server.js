
const pool = require("./config/db");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const foodRoutes = require("./routes/foodRoutes");
const authRoutes = require("./routes/authRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");
const adminFoodRoutes = require("./routes/adminFoodRoutes");
const nutritionChatRoutes = require("./routes/nutritionChatRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/nutrition-chat", nutritionChatRoutes);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/foods", foodRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/foods", adminFoodRoutes);

// Home route
app.get("/", (req, res) => {
  res.send("Welcome to OneDiet Backend API!");
});

// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "OneDiet Backend is running successfully!",
  });
});

// Database test route
app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      success: true,
      message: "OneDiet PostgreSQL connected!",
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Local development server
if (require.main === module) {
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`OneDiet Backend running on port ${PORT}`);
  });
}

// Export Express app for Vercel
module.exports = app;
