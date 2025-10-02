require('dotenv').config();
const sql = require('mssql');

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  server: process.env.DB_HOST,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT, 10),
  options: {
    encrypt: true,
    trustServerCertificate: true
  }
};

sql.connect(config)
  .then(() => console.log("✅ SQL Server connected!"))
  .catch(err => console.error("❌ SQL Server connection failed:", err));

module.exports = sql;
