const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// Protect all routes - Admin only
router.use(authMiddleware, adminMiddleware);

// Get All Food Items
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        f.*,
        c.name AS category_name
      FROM food_items f
      LEFT JOIN food_categories c
        ON f.category_id = c.id
      ORDER BY f.id DESC
    `);

    res.json({
      success: true,
      foods: result.rows,
    });
  } catch (error) {
    console.error("Get Admin Foods Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch food items.",
    });
  }
});

// Add New Food
router.post("/", async (req, res) => {
  try {
    const {
      category_id,
      name,
      description,
      image_url,
      price,
      serving_size,
      calories,
      protein,
      carbs,
      fat,
      fiber,
      sugar,
      sodium,
      ingredients,
      allergens,
      is_available,
    } = req.body;

    if (!category_id || !name || price === undefined) {
      return res.status(400).json({
        success: false,
        message: "Category, food name and price are required.",
      });
    }

    const result = await pool.query(
      `INSERT INTO food_items (
        category_id, name, description, image_url, price,
        serving_size, calories, protein, carbs, fat,
        fiber, sugar, sodium, ingredients, allergens, is_available
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13, $14, $15, $16
      )
      RETURNING *`,
      [
        category_id,
        name,
        description || null,
        image_url || null,
        price,
        serving_size || null,
        calories ?? null,
        protein ?? null,
        carbs ?? null,
        fat ?? null,
        fiber ?? null,
        sugar ?? null,
        sodium ?? null,
        ingredients || null,
        allergens || null,
        is_available ?? true,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Food added successfully.",
      food: result.rows[0],
    });
  } catch (error) {
    console.error("Add Food Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to add food item.",
    });
  }
});

// Update Existing Food
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const {
      category_id,
      name,
      description,
      image_url,
      price,
      serving_size,
      calories,
      protein,
      carbs,
      fat,
      fiber,
      sugar,
      sodium,
      ingredients,
      allergens,
      is_available,
    } = req.body;

    const result = await pool.query(
      `UPDATE food_items
       SET
         category_id = COALESCE($1, category_id),
         name = COALESCE($2, name),
         description = COALESCE($3, description),
         image_url = COALESCE($4, image_url),
         price = COALESCE($5, price),
         serving_size = COALESCE($6, serving_size),
         calories = COALESCE($7, calories),
         protein = COALESCE($8, protein),
         carbs = COALESCE($9, carbs),
         fat = COALESCE($10, fat),
         fiber = COALESCE($11, fiber),
         sugar = COALESCE($12, sugar),
         sodium = COALESCE($13, sodium),
         ingredients = COALESCE($14, ingredients),
         allergens = COALESCE($15, allergens),
         is_available = COALESCE($16, is_available)
       WHERE id = $17
       RETURNING *`,
      [
        category_id ?? null,
        name ?? null,
        description ?? null,
        image_url ?? null,
        price ?? null,
        serving_size ?? null,
        calories ?? null,
        protein ?? null,
        carbs ?? null,
        fat ?? null,
        fiber ?? null,
        sugar ?? null,
        sodium ?? null,
        ingredients ?? null,
        allergens ?? null,
        is_available ?? null,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Food item not found.",
      });
    }

    res.json({
      success: true,
      message: "Food updated successfully.",
      food: result.rows[0],
    });
  } catch (error) {
    console.error("Update Food Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update food item.",
    });
  }
});


// Delete Food
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "DELETE FROM food_items WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Food item not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Food deleted successfully.",
      food: result.rows[0],
    });
  } catch (error) {
    console.error("Delete Food Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete food item.",
    });
  }
});


// Toggle Food Availability
router.patch("/:id/availability", async (req, res) => {
  try {
    const { id } = req.params;
    const { is_available } = req.body;

    if (typeof is_available !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "is_available must be true or false.",
      });
    }

    const result = await pool.query(
      `UPDATE food_items
       SET is_available = $1
       WHERE id = $2
       RETURNING *`,
      [is_available, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Food item not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Food availability updated successfully.",
      food: result.rows[0],
    });
  } catch (error) {
    console.error("Availability Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update food availability.",
    });
  }
});

module.exports = router;
