// Configure and start the SkillSwap web server.
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const routes = require('./routes');
const notFound = require('./middleware/notFound');
const apiError = require('./middleware/apiError');
require('./db/database');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    }
  })
);

app.use(express.static(path.join(__dirname, 'public')));
app.use('/', routes);
app.use('/api', apiError);
app.use(notFound);

app.listen(port, () => {
  console.log(`SkillSwap is running at http://localhost:${port}`);
});
