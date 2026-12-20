// Handle account registration, login, logout, and the current user's profile.
const bcrypt = require('bcrypt');
const db = require('../db/database');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function setSessionUser(req, user, next) {
  req.session.regenerate((error) => {
    if (error) {
      return next(error);
    }

    req.session.user = getPublicUser(user);
    req.session.save((saveError) => {
      if (saveError) {
        return next(saveError);
      }

      return next();
    });
  });
}

async function register(req, res, next) {
  const { name, email, password } = req.body || {};

  if (typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: 'Name is required.' });
  }

  if (typeof email !== 'string' || !emailPattern.test(email.trim())) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  try {
    const existingUser = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(cleanEmail);

    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password, bio) VALUES (?, ?, ?, ?)')
      .run(cleanName, cleanEmail, passwordHash, '');
    const user = { id: result.lastInsertRowid, name: cleanName, email: cleanEmail };

    return setSessionUser(req, user, (error) => {
      if (error) {
        return next(error);
      }

      return res.status(201).json({ message: 'Account created.', user });
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    return next(error);
  }
}

async function login(req, res, next) {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || !emailPattern.test(email.trim())) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  try {
    const user = db
      .prepare('SELECT id, name, email, password FROM users WHERE email = ?')
      .get(email.trim().toLowerCase());

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    return setSessionUser(req, user, (error) => {
      if (error) {
        return next(error);
      }

      return res.json({ message: 'Logged in.', user: getPublicUser(user) });
    });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res, next) {
  if (!req.session) {
    return res.json({ message: 'Logged out.' });
  }

  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie('connect.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });
    return res.json({ message: 'Logged out.' });
  });
}

function getProfile(req, res, next) {
  try {
    const user = db
      .prepare('SELECT id, name, email, bio FROM users WHERE id = ?')
      .get(req.session.user.id);

    if (!user) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    return res.json({ user });
  } catch (error) {
    return next(error);
  }
}

function updateProfile(req, res, next) {
  const { name, bio } = req.body || {};

  if (typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: 'Name is required.' });
  }

  if (typeof bio !== 'string') {
    return res.status(400).json({ error: 'Bio must be text.' });
  }

  try {
    db.prepare('UPDATE users SET name = ?, bio = ? WHERE id = ?')
      .run(name.trim(), bio.trim(), req.session.user.id);

    const user = db
      .prepare('SELECT id, name, email, bio FROM users WHERE id = ?')
      .get(req.session.user.id);

    if (!user) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    req.session.user.name = user.name;
    return res.json({ message: 'Profile updated.', user });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, logout, getProfile, updateProfile };
