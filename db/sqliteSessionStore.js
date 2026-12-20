// Persist signed-in sessions in the same local SQLite database.
const session = require('express-session');

class SQLiteSessionStore extends session.Store {
  constructor(options) {
    super();
    this.db = options.db;
    this.getSession = this.db.prepare(`
      SELECT data FROM sessions
      WHERE session_id = ? AND expires_at > ?
    `);
    this.saveSession = this.db.prepare(`
      INSERT INTO sessions (session_id, data, expires_at)
      VALUES (?, ?, ?)
      ON CONFLICT(session_id) DO UPDATE SET
        data = excluded.data,
        expires_at = excluded.expires_at
    `);
    this.deleteSession = this.db.prepare('DELETE FROM sessions WHERE session_id = ?');
    this.updateExpiry = this.db.prepare(`
      UPDATE sessions SET expires_at = ?
      WHERE session_id = ?
    `);
    this.deleteExpiredSessions = this.db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

    this.pruneTimer = setInterval(() => {
      this.deleteExpiredSessions.run(Date.now());
    }, 60 * 60 * 1000);
    this.pruneTimer.unref();
  }

  get(sessionId, callback) {
    try {
      const row = this.getSession.get(sessionId, Date.now());
      callback(null, row ? JSON.parse(row.data) : null);
    } catch (error) {
      callback(error);
    }
  }

  set(sessionId, sessionData, callback) {
    try {
      const expiresAt = sessionData.cookie && sessionData.cookie.expires
        ? new Date(sessionData.cookie.expires).getTime()
        : Date.now() + 24 * 60 * 60 * 1000;

      this.saveSession.run(sessionId, JSON.stringify(sessionData), expiresAt);
      this.deleteExpiredSessions.run(Date.now());
      if (callback) {
        callback(null);
      }
    } catch (error) {
      if (callback) {
        callback(error);
      }
    }
  }

  touch(sessionId, sessionData, callback) {
    try {
      const expiresAt = sessionData.cookie && sessionData.cookie.expires
        ? new Date(sessionData.cookie.expires).getTime()
        : Date.now() + 24 * 60 * 60 * 1000;

      this.updateExpiry.run(expiresAt, sessionId);
      if (callback) {
        callback(null);
      }
    } catch (error) {
      if (callback) {
        callback(error);
      }
    }
  }

  destroy(sessionId, callback) {
    try {
      this.deleteSession.run(sessionId);
      if (callback) {
        callback(null);
      }
    } catch (error) {
      if (callback) {
        callback(error);
      }
    }
  }

  close() {
    clearInterval(this.pruneTimer);
  }
}

module.exports = SQLiteSessionStore;
