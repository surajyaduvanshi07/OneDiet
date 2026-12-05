
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// Place New Order
router.post("/", authMiddleware, async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.id;

    const {
      customer,
      items,
      deliveryCharge,
    } = req.body;

    // Validate required details
    if (
      !customer?.fullName ||
      !customer?.phone ||
      !customer?.address ||
      !customer?.city ||
      !customer?.pincode
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required delivery details.",
      });
    }

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.some(
        (item) =>
          !Number.isInteger(Number(item.id)) ||
          !Number.isInteger(Number(item.quantity)) ||
          Number(item.quantity) <= 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order items.",
      });
    }

    if (
      !/^[6-9][0-9]{9}$/.test(customer.phone) ||
      !/^[1-9][0-9]{5}$/.test(customer.pincode)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid phone number or PIN code.",
      });
    }

    // Start database transaction
    await client.query("BEGIN");

    let subtotal = 0;
    const orderItems = [];

    // Verify food items and prices from database
    for (const item of items) {
      const foodResult = await client.query(
        `SELECT id, name, price, is_available
         FROM food_items
         WHERE id = $1`,
        [item.id]
      );

      if (foodResult.rows.length === 0) {
        throw new Error(`Food item ${item.id} not found.`);
      }

      const food = foodResult.rows[0];

      if (!food.is_available) {
        throw new Error(`${food.name} is currently unavailable.`);
      }

      const quantity = Number(item.quantity);
      const unitPrice = Number(food.price);
      const lineTotal = unitPrice * quantity;

      subtotal += lineTotal;

      orderItems.push({
        foodId: food.id,
        foodName: food.name,
        quantity,
        unitPrice,
        lineTotal,
      });
    }

    const calculatedDeliveryCharge = subtotal >= 499 ? 0 : 40;
    const totalAmount = subtotal + calculatedDeliveryCharge;

    // Generate order number
    const orderNumber = `OD${Date.now()}${Math.floor(
      Math.random() * 1000
    )}`;

    // Save order
    const orderResult = await client.query(
      `INSERT INTO orders (
        user_id,
        order_number,
        delivery_name,
        subtotal,
        delivery_charge,
        tax_amount,
        discount_amount,
        total_amount,
        payment_method,
        payment_status,
        order_status,
        delivery_address,
        delivery_city,
        delivery_pincode,
        delivery_phone,
        delivery_instructions
      )
      VALUES (
        $1, $2, $3, $4, $5, 0, 0, $6,
        'Cash on Delivery', 'pending', 'placed',
        $7, $8, $9, $10, $11
      )
      RETURNING id, order_number, total_amount, order_status`,
      [
        userId,
        orderNumber,
        customer.fullName,
        subtotal,
        calculatedDeliveryCharge,
        totalAmount,
        customer.address,
        customer.city,
        customer.pincode,
        customer.phone,
        customer.instructions || null,
      ]
    );

    const order = orderResult.rows[0];

    // Save individual order items
    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id,
          food_item_id,
          food_name,
          quantity,
          unit_price,
          line_total
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          order.id,
          item.foodId,
          item.foodName,
          item.quantity,
          item.unitPrice,
          item.lineTotal,
        ]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Place Order Error:", error.message);

    res.status(500).json({
      success: false,
      message: error.message || "Unable to place order.",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
