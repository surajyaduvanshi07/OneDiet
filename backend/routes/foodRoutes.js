const express = require("express");
const router = express.Router();
const pool = require("../config/db");

// Get all food items
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        f.*,
        c.name AS category_name
      FROM food_items f
      JOIN food_categories c
        ON f.category_id = c.id
      ORDER BY f.id ASC
    `);

    res.status(200).json({
      success: true,
      count: result.rows.length,
      foods: result.rows,
    });
  } catch (error) {
    console.error("Food API Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch food items",
    });
  }
});

module.exports = router;