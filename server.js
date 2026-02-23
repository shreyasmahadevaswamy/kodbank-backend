require("dotenv").config();
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const { initDB } = require("./config/db");

const authRoutes = require("./routes/auth");
const balanceRoutes = require("./routes/balance");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ───────────────────────────────────────────────
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true, // Allow cookies
}));

// ── Routes ───────────────────────────────────────────────────
// POST /register  → Register a new customer
// POST /login     → Login and receive JWT cookie
app.use("/", authRoutes);

// GET  /getBalance → Fetch balance (JWT protected)
app.use("/", balanceRoutes);

// ── Health check ─────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({ status: "ok", app: "KodBank API", time: new Date().toISOString() });
});

// ── Start ────────────────────────────────────────────────────
initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🏦 KodBank API running on http://localhost:${PORT}`);
      console.log(`   POST /register  → Create account`);
      console.log(`   POST /login     → Login & get JWT cookie`);
      console.log(`   GET  /getBalance → Check balance (JWT required)\n`);
    });
  })
  .catch(err => {
    console.error("❌ Failed to initialize DB:", err);
    process.exit(1);
  });
