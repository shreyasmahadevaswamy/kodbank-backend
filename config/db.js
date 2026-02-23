const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST,       // Aiven MySQL host
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "kodbank",
  ssl: { rejectUnauthorized: false }, // Required for Aiven
  waitForConnections: true,
  connectionLimit: 10,
});

// Initialize tables
async function initDB() {
  const conn = await pool.getConnection();
  try {
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS KodUser (
        uid       INT AUTO_INCREMENT PRIMARY KEY,
        username  VARCHAR(50)  UNIQUE NOT NULL,
        email     VARCHAR(100) UNIQUE NOT NULL,
        password  VARCHAR(255) NOT NULL,
        balance   DECIMAL(15,2) DEFAULT 100000.00,
        phone     VARCHAR(15),
        role      ENUM('Customer','Manager','Admin') DEFAULT 'Customer',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS UserToken (
        tid     INT AUTO_INCREMENT PRIMARY KEY,
        token   TEXT NOT NULL,
        uid     INT NOT NULL,
        expiry  BIGINT NOT NULL,
        FOREIGN KEY (uid) REFERENCES KodUser(uid) ON DELETE CASCADE
      )
    `);
    console.log("✅ Database tables ready");
  } finally {
    conn.release();
  }
}

module.exports = { pool, initDB };
