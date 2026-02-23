const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// POST /register
// Body: { username, email, password, phone, role }
// ─────────────────────────────────────────────────────────────
router.post("/register", async (req, res) => {
  const { username, email, password, phone, role = "Customer" } = req.body;

  // Validate required fields
  if (!username || !email || !password || !phone) {
    return res.status(400).json({ error: "All fields are required." });
  }

  // Only allow Customer role during self-registration
  if (role !== "Customer") {
    return res.status(403).json({ error: "Role must be Customer during registration." });
  }

  try {
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert into KodUser (balance defaults to 100000 in DB schema)
    await pool.execute(
      "INSERT INTO KodUser (username, email, password, phone, role) VALUES (?, ?, ?, ?, ?)",
      [username, email, hashedPassword, phone, role]
    );

    return res.status(201).json({ success: true, message: "Registration successful! Please login." });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Username or email already exists." });
    }
    console.error("Register error:", err);
    return res.status(500).json({ error: "Server error. Please try again." });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /login
// Body: { username, password }
// ─────────────────────────────────────────────────────────────
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  try {
    // 1. Fetch user from DB
    const [rows] = await pool.execute(
      "SELECT * FROM KodUser WHERE username = ?",
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    const user = rows[0];

    // 2. Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    // 3. Generate JWT token
    //    Subject: username | Claim: role | Signed with HMAC SHA256 secret key
    const expiryMs = Date.now() + 60 * 60 * 1000; // 1 hour
    const token = jwt.sign(
      {
        sub: user.username,   // Subject
        role: user.role,      // Claim
        uid: user.uid,
        exp: Math.floor(expiryMs / 1000), // JWT uses seconds
      },
      process.env.JWT_SECRET
    );

    // 4. Store token in UserToken table
    await pool.execute(
      "INSERT INTO UserToken (token, uid, expiry) VALUES (?, ?, ?)",
      [token, user.uid, expiryMs]
    );

    // 5. Set token as HTTP-only cookie (CJWT) and send success
    res
      .cookie("CJWT", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 1000, // 1 hour
        sameSite: "lax",
      })
      .status(200)
      .json({
        success: true,
        message: "Login successful!",
        user: { uid: user.uid, username: user.username, role: user.role },
      });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Server error. Please try again." });
  }
});

module.exports = router;
