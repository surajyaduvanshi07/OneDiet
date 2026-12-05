
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const transporter = require("../config/email");

// Signup API
router.post("/signup", async (req, res) => {
  try {
    const { full_name, email, phone, password } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields",
      });
    }

    const existingUser = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, phone, role`,
      [full_name, email, phone || null, hashedPassword]
    );

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      user: result.rows[0],
    });

  } catch (error) {
    console.error("Signup Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Signup failed",
    });
  }
});



// Login API - Send OTP
router.post("/login", async (req, res) => {
  let createdOtpId = null;

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const result = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: "Account is inactive",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Generate 6-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    const otpHash = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // Remove previous login OTPs
    await pool.query(
      "DELETE FROM login_otps WHERE user_id = $1",
      [user.id]
    );

    // Save new OTP
    const otpResult = await pool.query(
      `INSERT INTO login_otps
       (user_id, otp_hash, expires_at, attempts)
       VALUES ($1, $2, $3, 0)
       RETURNING id`,
      [user.id, otpHash, expiresAt]
    );

    createdOtpId = otpResult.rows[0].id;

    // Send OTP email
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: user.email,
      subject: "OneDiet Login Verification OTP",
      text: `Hello ${user.full_name},

Your OneDiet login verification OTP is: ${otp}

This OTP is valid for 5 minutes.

If you did not attempt to login, please ignore this email.`,
    });

    res.status(200).json({
      success: true,
      requiresOTP: true,
      message: "OTP sent successfully to your email.",
      email: user.email,
    });

  } catch (error) {
    console.error("Login Error:", error.message);

    if (createdOtpId !== null) {
      try {
        await pool.query(
          "DELETE FROM login_otps WHERE id = $1",
          [createdOtpId]
        );
      } catch (cleanupError) {
        console.error("OTP Cleanup Error:", cleanupError.message);
      }
    }

    res.status(500).json({
      success: false,
      message: "Unable to process login",
    });
  }
});


// Verify Login OTP API
router.post("/verify-login-otp", async (req, res) => {
  const client = await pool.connect();

  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    await client.query("BEGIN");

    const userResult = await client.query(
      `SELECT id, full_name, email, phone, role, is_active
       FROM users
       WHERE email = $1`,
      [email]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].is_active) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    const user = userResult.rows[0];

    const otpResult = await client.query(
      `SELECT id, otp_hash, attempts
       FROM login_otps
       WHERE user_id = $1
         AND expires_at > CURRENT_TIMESTAMP
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [user.id]
    );

    if (otpResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "OTP expired. Please login again.",
      });
    }

    const otpRecord = otpResult.rows[0];

    if (otpRecord.attempts >= 5) {
      await client.query(
        "DELETE FROM login_otps WHERE id = $1",
        [otpRecord.id]
      );

      await client.query("COMMIT");

      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Please login again.",
      });
    }

    const isMatch = await bcrypt.compare(
      String(otp),
      otpRecord.otp_hash
    );

    if (!isMatch) {
      await client.query(
        `UPDATE login_otps
         SET attempts = attempts + 1
         WHERE id = $1`,
        [otpRecord.id]
      );

      await client.query("COMMIT");

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again.",
      });
    }

    // OTP verified - consume OTP
    await client.query(
      "DELETE FROM login_otps WHERE id = $1",
      [otpRecord.id]
    );

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    await client.query("COMMIT");

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Login OTP Verification Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to verify login OTP",
    });

  } finally {
    client.release();
  }
});



// Protected Profile API
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, phone, role
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      user: result.rows[0],
    });

  } catch (error) {
    console.error("Profile Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch profile",
    });
  }
});


// Update Profile API
router.put("/profile", authMiddleware, async (req, res) => {
  try {
    const { full_name, phone } = req.body;

    if (!full_name || !full_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Full name is required",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET full_name = $1,
           phone = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, full_name, email, phone, role`,
      [full_name.trim(), phone || null, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: result.rows[0],
    });

  } catch (error) {
    console.error("Update Profile Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update profile",
    });
  }
});


// Change Password API
router.put("/change-password", authMiddleware, async (req, res) => {
  try {
    const {
      current_password,
      new_password,
      confirm_password,
    } = req.body;

    if (!current_password || !new_password || !confirm_password) {
      return res.status(400).json({
        success: false,
        message: "Please fill all password fields",
      });
    }

    if (typeof new_password !== "string" || new_password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters",
      });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match",
      });
    }

    const result = await pool.query(
      "SELECT password_hash FROM users WHERE id = $1",
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const isMatch = await bcrypt.compare(
      current_password,
      result.rows[0].password_hash
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);

    await pool.query(
      `UPDATE users
       SET password_hash = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [hashedPassword, req.user.id]
    );

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });

  } catch (error) {
    console.error("Change Password Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to change password",
    });
  }
});


// Forgot Password - Send OTP API
router.post("/forgot-password", async (req, res) => {
  let createdOtpId = null;

  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const userResult = await pool.query(
      "SELECT id, full_name, email FROM users WHERE email = $1",
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(200).json({
        success: true,
        message: "If the account exists, an OTP will be sent.",
      });
    }

    const user = userResult.rows[0];

    const otp = crypto.randomInt(100000, 1000000).toString();

    const otpHash = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Invalidate all previous OTPs and reset tokens
    await pool.query(
      "DELETE FROM password_reset_otps WHERE user_id = $1",
      [user.id]
    );

    // Save new OTP
    const otpResult = await pool.query(
      `INSERT INTO password_reset_otps
       (user_id, otp_hash, expires_at)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [user.id, otpHash, expiresAt]
    );

    createdOtpId = otpResult.rows[0].id;

    // Send OTP email
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: user.email,
      subject: "OneDiet Password Reset OTP",
      text: `Hello ${user.full_name},

Your OneDiet password reset OTP is: ${otp}

This OTP is valid for 10 minutes.

If you did not request a password reset, please ignore this email.`,
    });

    res.status(200).json({
      success: true,
      message: "If the account exists, an OTP will be sent.",
    });

  } catch (error) {
    console.error("Forgot Password Error:", error.message);

    // Remove OTP if email sending failed
    if (createdOtpId !== null) {
      try {
        await pool.query(
          "DELETE FROM password_reset_otps WHERE id = $1",
          [createdOtpId]
        );
      } catch (cleanupError) {
        console.error("OTP Cleanup Error:", cleanupError.message);
      }
    }

    res.status(500).json({
      success: false,
      message: "Unable to send OTP",
    });
  }
});


// Verify OTP API
router.post("/verify-reset-otp", async (req, res) => {
  const client = await pool.connect();

  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    await client.query("BEGIN");

    const userResult = await client.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (userResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    const userId = userResult.rows[0].id;

    const otpResult = await client.query(
      `SELECT id, otp_hash
       FROM password_reset_otps
       WHERE user_id = $1
         AND is_used = FALSE
         AND expires_at > CURRENT_TIMESTAMP
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [userId]
    );

    if (otpResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    const otpRecord = otpResult.rows[0];

    const isMatch = await bcrypt.compare(
      String(otp),
      otpRecord.otp_hash
    );

    if (!isMatch) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    const resetTokenHash = await bcrypt.hash(resetToken, 10);

    const resetTokenExpiresAt = new Date(
      Date.now() + 5 * 60 * 1000
    );

    await client.query(
      `UPDATE password_reset_otps
       SET is_used = TRUE,
           verified_at = CURRENT_TIMESTAMP,
           reset_token_hash = $1,
           reset_token_expires_at = $2
       WHERE id = $3`,
      [resetTokenHash, resetTokenExpiresAt, otpRecord.id]
    );

    await client.query("COMMIT");

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
      resetToken,
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Verify OTP Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to verify OTP",
    });

  } finally {
    client.release();
  }
});


// Reset Password API
router.post("/reset-password", async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      email,
      resetToken,
      new_password,
      confirm_password,
    } = req.body;

    if (!email || !resetToken || !new_password || !confirm_password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (
      typeof new_password !== "string" ||
      new_password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    await client.query("BEGIN");

    const userResult = await client.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (userResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    const userId = userResult.rows[0].id;

    const tokenResult = await client.query(
      `SELECT id, reset_token_hash
       FROM password_reset_otps
       WHERE user_id = $1
         AND is_used = TRUE
         AND reset_token_hash IS NOT NULL
         AND reset_token_expires_at > CURRENT_TIMESTAMP
       ORDER BY verified_at DESC
       LIMIT 1
       FOR UPDATE`,
      [userId]
    );

    if (tokenResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    const tokenRecord = tokenResult.rows[0];

    const isTokenMatch = await bcrypt.compare(
      resetToken,
      tokenRecord.reset_token_hash
    );

    if (!isTokenMatch) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    const passwordHash = await bcrypt.hash(new_password, 10);

    await client.query(
      `UPDATE users
       SET password_hash = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [passwordHash, userId]
    );

    // Invalidate reset token after successful password reset
    await client.query(
      `UPDATE password_reset_otps
       SET reset_token_hash = NULL,
           reset_token_expires_at = NULL
       WHERE id = $1`,
      [tokenRecord.id]
    );

    await client.query("COMMIT");

    res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Reset Password Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to reset password",
    });

  } finally {
    client.release();
  }
});


// Admin Only API
router.get(
  "/admin",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome to OneDiet Admin Dashboard",
      user: req.user,
    });
  }
);

module.exports = router;
