# SkillSwap

**SkillSwap — Trade skills, not money.**

SkillSwap is a beginner-friendly Node.js and Express starter project for a
community where people can exchange skills. Its app name and tagline are
configured together in [config/appConfig.js](config/appConfig.js).

## Getting started

1. Install Node.js.
2. Install the project dependencies with `npm install`.
3. Update the local settings in `.env`, especially `SESSION_SECRET`.
4. Create the demo database records with `npm run db:seed`.
5. Start the server with `npm start`.
6. Open <http://localhost:3000>.

The app uses Express for its server, SQLite for local data, bcrypt for password
hashing, and Express sessions for session support. The seed script can be run
again safely without duplicating its demo records. Demo logins use
`demo1@test.com` or `demo2@test.com` with password `123456`.

## Accounts and profiles

- Visit `/register.html` to create an account or `/login.html` to sign in.
- Visit `/profile.html` to view and edit your name and bio, then log out with
  the button in the navigation.
- `POST /api/auth/register` and `POST /api/auth/login` accept JSON.
- `POST /api/auth/logout` ends the current session.
- `GET /api/profile` and `PUT /api/profile` require a signed-in session. Profile
  updates accept `name` and `bio` as JSON. The profile also includes average
  rating and completed-swap totals.

## Skills

- Visit `/browse.html` to search listings or filter by category and offer/want.
- Signed-in users can send a short request message to another user's skill from
  its listing card.
- `GET /api/skills` lists skills newest first and accepts `keyword`, `category`,
  and `type` query parameters.
- `GET /api/skills/:id` returns one skill.
- `POST /api/skills` creates a skill; `PUT /api/skills/:id` edits one; and
  `DELETE /api/skills/:id` removes one. These three routes require login, and
  only the skill owner can edit or delete it.
- Create and update requests accept `title`, `description`, `category`, and
  `type` (`offer` or `want`) as JSON.

## Swap requests

- Visit `/my-requests.html` to switch between sent and received requests.
- `POST /api/requests` accepts `skill_id` and `message` and requires login.
  Users cannot request their own skill, and a user can have only one pending
  request per skill.
- `GET /api/requests?direction=sent` or `direction=received` returns the
  signed-in user's requests, including the other person's name and skill title.
- `PATCH /api/requests/:id/status` accepts `accepted`, `rejected`, or
  `completed`. Only the skill owner can accept or reject a pending request;
  either participant can complete an accepted request.
- After completion, each participant can submit one 1-to-5 star review and
  comment with `POST /api/requests/:id/reviews`.

## Ratings and dashboard

- The profile API includes the user's average received rating and completed
  swap count; the profile page displays both with star icons.
- Visit `/dashboard.html` for total users, skills, completed swaps, the top
  five rated members, and trending skill categories.
- `GET /api/dashboard` calculates totals with SQL aggregates, ranks users by
  average review rating, and groups skills by category.

## Project structure

- `app.js` starts and configures the Express server.
- `config/` contains the shared app name and tagline.
- `controllers/` handles API responses.
- `db/` initializes the local SQLite database and contains its demo seed script.
- `middleware/` contains login protection and reusable Express middleware.
- `public/` contains HTML pages, CSS, and browser JavaScript, including the
  skills browser, requests page, and dashboard.
- `routes/` maps URLs to controllers.

## Branding

**SkillSwap — Trade skills, not money.**

Change both values in `config/appConfig.js` to update the branding shown in the
page title, navigation, hero, and footer.
