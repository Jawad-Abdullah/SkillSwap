// Slow repeated sign-in and account-creation attempts from one client.
const { rateLimit } = require('express-rate-limit');

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many account attempts. Please try again later.' }
});

module.exports = authRateLimit;
