// Open the local SQLite database and prepare a starter users table.
const path = require('path');
const Database = require('better-sqlite3');

const databasePath = path.join(__dirname, 'skillswap.db');
const db = new Database(databasePath);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

module.exports = db;
