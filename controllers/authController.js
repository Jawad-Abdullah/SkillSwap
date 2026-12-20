// Handle account registration, login, logout, and the current user's profile.
const bcrypt = require('bcrypt');
const db = require('../db/database');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const maxNameLength = 80;
const maxEmailLength = 254;
const maxPasswordBytes = 72;
const maxBioLength = 1000;

function isValidPassword(password) {
  return typeof password === 'string'
    && password.length >= 6
    && Buffer.byteLength(password, 'utf8') <= maxPasswordBytes;
}

function getPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function getProfileById(id) {
  return db.prepare(`
    SELECT users.id, users.name, users.email, users.bio,
      (
        SELECT AVG(reviews.rating)
        FROM reviews
        JOIN swap_requests ON swap_requests.id = reviews.request_id
        WHERE swap_requests.status = 'completed'
          AND (
            (swap_requests.sender_id = users.id AND reviews.reviewer_id = swap_requests.receiver_id)
            OR (swap_requests.receiver_id = users.id AND reviews.reviewer_id = swap_requests.sender_id)
          )
      ) AS average_rating,
      (
        SELECT COUNT(*)
        FROM swap_requests
        WHERE swap_requests.status = 'completed'
          AND (swap_requests.sender_id = users.id OR swap_requests.receiver_id = users.id)
      ) AS completed_swaps
    FROM users
    WHERE users.id = ?
  `).get(id);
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

  if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > maxNameLength) {
    return res.status(400).json({ error: `Name must be between 1 and ${maxNameLength} characters.` });
  }

  if (
    typeof email !== 'string'
    || email.trim().length > maxEmailLength
    || !emailPattern.test(email.trim())
  ) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  if (!isValidPassword(password)) {
    return res.status(400).json({ error: 'Password must be 6 or more characters and no more than 72 UTF-8 bytes.' });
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

  if (
    typeof email !== 'string'
    || email.trim().length > maxEmailLength
    || !emailPattern.test(email.trim())
  ) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }

  if (!isValidPassword(password)) {
    return res.status(400).json({ error: 'Password must be 6 or more characters and no more than 72 UTF-8 bytes.' });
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

    res.clearCookie('skillswap.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });
    return res.json({ message: 'Logged out.' });
  });
}

function getProfile(req, res, next) {
  try {
    const user = getProfileById(req.session.user.id);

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

  if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > maxNameLength) {
    return res.status(400).json({ error: `Name must be between 1 and ${maxNameLength} characters.` });
  }

  if (typeof bio !== 'string' || bio.trim().length > maxBioLength) {
    return res.status(400).json({ error: `Bio must be text with ${maxBioLength} characters or fewer.` });
  }

  try {
    db.prepare('UPDATE users SET name = ?, bio = ? WHERE id = ?')
      .run(name.trim(), bio.trim(), req.session.user.id);

    const user = getProfileById(req.session.user.id);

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
