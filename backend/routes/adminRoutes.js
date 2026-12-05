
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// Protect all admin routes
router.use(authMiddleware, adminMiddleware);

// Admin Dashboard Statistics
router.get("/stats", async (req, res) => {
  try {
    const [orders, users, foods, revenue] = await Promise.all([
      pool.query("SELECT COUNT(*) FROM orders"),
      pool.query("SELECT COUNT(*) FROM users"),
      pool.query("SELECT COUNT(*) FROM food_items"),
      pool.query(`
        SELECT COALESCE(SUM(total_amount), 0) AS total_revenue
        FROM orders
        WHERE payment_status = 'paid'
      `),
    ]);

    res.json({
      success: true,
      stats: {
        totalOrders: Number(orders.rows[0].count),
        totalUsers: Number(users.rows[0].count),
        totalFoods: Number(foods.rows[0].count),
        totalRevenue: Number(revenue.rows[0].total_revenue),
      },
    });
  } catch (error) {
    console.error("Admin Stats Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard statistics.",
    });
  }
});

// Recent Orders
router.get("/recent-orders", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id,
        o.order_number,
        o.total_amount,
        o.payment_status,
        o.order_status,
        o.created_at,
        u.full_name AS customer_name
      FROM orders o
      LEFT JOIN users u
        ON o.user_id = u.id
      ORDER BY o.created_at DESC
      LIMIT 5
    `);

    res.json({
      success: true,
      orders: result.rows,
    });
  } catch (error) {
    console.error("Recent Orders Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch recent orders.",
    });
  }
});

module.exports = router;
