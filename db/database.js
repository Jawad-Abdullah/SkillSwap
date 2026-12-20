// Open SkillSwap's SQLite database and create or update its tables.
const path = require('path');
const Database = require('better-sqlite3');

const databasePath = path.join(__dirname, 'skillswap.db');
const db = new Database(databasePath);

// Users have accounts; skills belong to users; requests connect people;
// reviews record feedback about a completed request.
const schema = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    bio TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('offer', 'want')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS swap_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    skill_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'accepted', 'rejected', 'completed')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_swap_requests_pending_sender_skill
    ON swap_requests (sender_id, skill_id)
    WHERE status = 'pending';

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    reviewer_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES swap_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_request_reviewer
    ON reviews (request_id, reviewer_id);

  CREATE TABLE IF NOT EXISTS sessions (
    session_id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_expires_at
    ON sessions (expires_at);
`;

// Turn on foreign-key checks for this database connection.
db.pragma('foreign_keys = ON');

// Migrate the original starter table without discarding any saved accounts.
const userColumns = db
  .prepare('PRAGMA table_info(users)')
  .all()
  .map((column) => column.name);

if (userColumns.length > 0 && !userColumns.includes('email')) {
  db.transaction(() => {
    db.exec('ALTER TABLE users RENAME TO users_legacy');
    db.exec(schema);

    const legacyColumns = db
      .prepare('PRAGMA table_info(users_legacy)')
      .all()
      .map((column) => column.name);

    if (legacyColumns.includes('username') && legacyColumns.includes('password_hash')) {
      db.exec(`
        INSERT INTO users (id, name, email, password, bio, created_at)
        SELECT id, username, username, password_hash, '',
          COALESCE(created_at, CURRENT_TIMESTAMP)
        FROM users_legacy
      `);
    }

    db.exec('DROP TABLE users_legacy');
  })();
} else {
  db.exec(schema);
}

module.exports = db;
