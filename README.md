# SkillSwap

**SkillSwap — Trade skills, not money.**

SkillSwap is a beginner-friendly Node.js and Express starter project for a
community where people can exchange skills. Its app name and tagline are
configured together in [config/appConfig.js](config/appConfig.js).

## Getting started

1. Install Node.js.
2. Install the project dependencies with `npm install`.
3. Update the local settings in `.env`, especially `SESSION_SECRET`.
4. Start the server with `npm start`.
5. Open <http://localhost:3000>.

The app uses Express for its server, SQLite for local data, bcrypt for password
hashing in future account features, and Express sessions for session support.

## Project structure

- `app.js` starts and configures the Express server.
- `config/` contains the shared app name and tagline.
- `controllers/` handles page and API responses.
- `db/` initializes the local SQLite database.
- `middleware/` contains reusable Express middleware.
- `public/` contains HTML pages, CSS, and browser JavaScript.
- `routes/` maps URLs to controllers.

## Branding

**SkillSwap — Trade skills, not money.**

Change both values in `config/appConfig.js` to update the branding shown in the
page title, navigation, hero, and footer.
