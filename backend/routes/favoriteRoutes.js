const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// Get user's favorites
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT f.*, fi.*
       FROM favorites f
       JOIN food_items fi ON f.food_item_id = fi.id
       WHERE f.user_id = $1
       ORDER BY f.created_at DESC`,
      [userId]
    );

    res.status(200).json({
      success: true,
      favorites: result.rows,
    });
  } catch (error) {
    console.error("Get Favorites Error:", error.message);
    res.status(500).json({ success: false, message: "Unable to fetch favorites" });
  }
});

// Add food to favorites
// Add food to favorites
router.post("/:foodId", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { foodId } = req.params;

    const result = await pool.query(
      `INSERT INTO favorites (user_id, food_item_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, food_item_id) DO NOTHING
       RETURNING id`,
      [userId, foodId]
    );

    res.status(200).json({
      success: true,
      message: result.rows.length > 0
        ? "Added to favorites"
        : "Already in favorites",
    });

  } catch (error) {
    console.error("Add Favorite Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to add favorite",
    });
  }
});

// Remove food from favorites
router.delete("/:foodId", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { foodId } = req.params;

    await pool.query(
      "DELETE FROM favorites WHERE user_id = $1 AND food_item_id = $2",
      [userId, foodId]
    );

    res.status(200).json({
      success: true,
      message: "Removed from favorites",
    });
  } catch (error) {
    console.error("Remove Favorite Error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to remove favorite",
    });
  }
});

module.exports = router;