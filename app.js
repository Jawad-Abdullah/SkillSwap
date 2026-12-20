// Configure and start the SkillSwap web server.
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const routes = require('./routes');
const notFound = require('./middleware/notFound');
const apiError = require('./middleware/apiError');
const db = require('./db/database');
const SQLiteSessionStore = require('./db/sqliteSessionStore');
const APP_BRANDING = require('./config/appConfig');

const app = express();
const port = process.env.PORT || 3000;
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET must contain at least 32 characters.');
}

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length > 0 ? allowedOrigins : false,
  credentials: true
}));
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));
app.use(
  session({
    name: 'skillswap.sid',
    secret: sessionSecret,
    store: new SQLiteSessionStore({ db }),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);

app.use(express.static(path.join(__dirname, 'public')));
app.use('/', routes);
app.use('/api', apiError);
app.use(notFound);

app.listen(port, () => {
  console.log(`${APP_BRANDING.appName} is running at http://localhost:${port}`);
});
