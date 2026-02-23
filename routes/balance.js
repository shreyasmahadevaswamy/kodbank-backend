const express = require("express");
const { pool } = require("../config/db");
const verifyToken = require("../middleware/auth");

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// GET /getBalance
// Protected: JWT token required (via CJWT cookie)
// ─────────────────────────────────────────────────────────────
router.get("/getBalance", verifyToken, async (req, res) => {
  try {
    // req.user is populated by verifyToken middleware
    const { username } = req.user;

    // Fetch balance using username extracted from the verified JWT
    const [rows] = await pool.execute(
      "SELECT balance, username FROM KodUser WHERE username = ?",
      [username]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "User not found." });
    }

    const { balance } = rows[0];

    return res.status(200).json({
      success: true,
      username,
      balance: parseFloat(balance),
      message: `Your balance is : ₹${parseFloat(balance).toLocaleString("en-IN")}`,
    });
  } catch (err) {
    console.error("GetBalance error:", err);
    return res.status(500).json({ error: "Server error. Please try again." });
  }
});

module.exports = router;
