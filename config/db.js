import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

let pool;

export async function connectDB() {
  if (pool) return pool;

  // Pehle MySQL server se connect karein bina database select kiye, database create karne ke liye
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  });

  // Database auto create karein agar exist nahi karta
  const dbName = process.env.DB_NAME || 'subscription_db';
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  await connection.end();

  // Ab connection pool select karein database ke sath
  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: dbName,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  // MySQL Table schema define karein check constraints ke sath
  await pool.query(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      subscription_id INT AUTO_INCREMENT PRIMARY KEY,
      user_email VARCHAR(255) NOT NULL,
      plan_name VARCHAR(255) NOT NULL,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      monthly_cost DECIMAL(10, 2) NOT NULL,
      status VARCHAR(50) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT chk_end_date CHECK (end_date >= start_date),
      CONSTRAINT chk_monthly_cost CHECK (monthly_cost >= 0),
      CONSTRAINT chk_status CHECK (status IN ('Active', 'Expired', 'Cancelled'))
    )
  `);

  console.log('MySQL Database Connected & Table Initialized.');
  return pool;
}