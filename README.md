# SkillSwap

**SkillSwap — Trade skills, not money.**

SkillSwap is a beginner-friendly web app where people share skills, find
something new to learn, arrange swaps, and review each other after completing
an exchange. The app name and tagline are configured together in
[`config/appConfig.js`](config/appConfig.js).

## Features

- Register, log in, log out, and edit your profile.
- Browse skill listings, search by keyword, and filter by category or offer/want.
- Create, edit, and delete your own listings.
- Request another member's skill, then accept, reject, or complete the swap.
- Leave one 1-to-5-star review per participant after a swap is completed.
- View profile ratings, completed swaps, community totals, highly rated members,
  and trending categories.
- Responsive pages, a remembered light/dark theme, category icons, loading
  states, and toast notifications.

## Tech stack

- Node.js and Express
- SQLite with `better-sqlite3`
- `bcrypt` password hashing and `express-session` session authentication
- `express-rate-limit` for registration and login throttling
- Plain HTML, CSS, and vanilla JavaScript
- `dotenv` for local configuration and `cors` for optional, allowlisted origins

## Setup

1. Install Node.js (LTS recommended) and open a terminal in this project folder.
2. Install dependencies:

   ```powershell
   npm.cmd install
   ```

3. Create your local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

   Generate a strong session secret:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Put the generated value in `.env` as `SESSION_SECRET`. Keep `.env` private.
   `CORS_ORIGIN` can be left blank for the normal same-origin website. If you
   use a separate frontend origin, list only trusted origins, comma-separated.

4. Create the demo data:

   ```powershell
   npm.cmd run db:seed
   ```

5. Start the server:

   ```powershell
   npm.cmd start
   ```

6. Open <http://localhost:3000>.

PowerShell may block the `npm.ps1` command depending on the machine's execution
policy; using `npm.cmd` avoids changing that policy.

The server creates the SQLite tables on startup. The seed script is safe to run
again and fills in demo users, skills, requests, and reviews without duplicating
them.

## Demo accounts

| Email | Password |
|---|---|
| `demo1@test.com` | `123456` |
| `demo2@test.com` | `123456` |

These are public demonstration credentials. Do not reuse the demo password for
personal accounts.

## Screenshots

Add screenshots to `docs/screenshots/` and use the placeholders below:

![Landing page screenshot](docs/screenshots/home.png)

![Browse skills screenshot](docs/screenshots/browse.png)

![Requests and reviews screenshot](docs/screenshots/requests.png)

![Dashboard screenshot](docs/screenshots/dashboard.png)

## Database and ER diagram description

The database contains four application tables:

- **users** (`id` primary key): account name, unique email, bcrypt password
  hash, optional bio, and creation time.
- **skills** (`id` primary key): a skill listing owned by one user, with title,
  description, category, `offer`/`want` type, and creation time.
- **swap_requests** (`id` primary key): a request linking the sender, receiver,
  and requested skill; it also stores a message, status, and creation time.
- **reviews** (`id` primary key): one participant's rating and comment for a
  completed swap request.

Text ER diagram:

```text
users (1) ──< skills (many)
  │
  ├── (1) ──< swap_requests (many) as sender
  ├── (1) ──< swap_requests (many) as receiver
  └── (1) ──< reviews (many) as reviewer

skills (1) ──< swap_requests (many)
swap_requests (1) ──< reviews (many; at most one per participant)
```

Foreign keys cascade deletes. Database checks constrain skill types, request
statuses, and review ratings. A partial unique index prevents duplicate
pending requests by the same sender for the same skill.

Sessions are stored in the `sessions` table in the same SQLite database and
expire after 24 hours. The database file is `db/skillswap.db` and is ignored by
Git.

## API endpoints

Protected endpoints require the session cookie created by registration or
login. All request data is validated by the server.

| Method | URL | Purpose |
|---|---|---|
| `GET` | `/api/branding` | Read the configured app name and tagline. |
| `POST` | `/api/auth/register` | Validate input, create an account, and sign in. |
| `POST` | `/api/auth/login` | Verify credentials and start a session. |
| `POST` | `/api/auth/logout` | Destroy the current session and clear its cookie. |
| `GET` | `/api/profile` | Get the signed-in user's profile, average rating, and completed swaps. |
| `PUT` | `/api/profile` | Update the signed-in user's name and bio. |
| `GET` | `/api/skills` | List skills newest-first; optional `keyword`, `category`, and `type` filters. |
| `GET` | `/api/skills/:id` | Read one skill. |
| `POST` | `/api/skills` | Create a skill owned by the signed-in user. |
| `PUT` | `/api/skills/:id` | Update a skill; only its owner may do so. |
| `DELETE` | `/api/skills/:id` | Delete a skill; only its owner may do so. |
| `GET` | `/api/requests?direction=sent` or `?direction=received` | List the signed-in user's sent or received requests, with joined names and skill details. |
| `POST` | `/api/requests` | Request another user's skill with a message. |
| `PATCH` | `/api/requests/:id/status` | Accept/reject a pending request as receiver, or complete an accepted request as either participant. |
| `POST` | `/api/requests/:id/reviews` | Submit a 1-to-5 rating and comment for a completed swap. |
| `GET` | `/api/dashboard` | Read community totals, top-rated members, and trending categories. |

Example request bodies:

```json
{ "name": "Alex", "email": "alex@example.com", "password": "secret123" }
```

```json
{ "title": "Guitar basics", "description": "Beginner chords and strumming.", "category": "Music", "type": "offer" }
```

```json
{ "skill_id": 1, "message": "I can trade a design lesson for this." }
```

```json
{ "status": "accepted" }
```

## User journey

1. A visitor opens the landing page and browses public skills.
2. They register or log in; the server creates a protected session.
3. They complete their profile and publish an offered or wanted skill.
4. They browse, search, or filter and send a short request for someone else's
   listing.
5. The skill owner reviews received requests and accepts or rejects one.
6. Both participants arrange and perform their exchange; either can mark an
   accepted request completed.
7. Each participant may leave one rating and comment about the other.
8. Profile ratings and community dashboard totals update from the database.

## Project structure

```text
config/       Shared app branding
controllers/  API validation and request handlers
db/           SQLite schema, persistent session store, and seed script
middleware/   Login protection, authentication throttling, and error handling
public/       HTML pages, CSS, favicon, and browser JavaScript
routes/       API route map
app.js        Express app and server startup
```

## Security notes

- SQL statements use bound parameters; the few SQL fragments selected at
  runtime come from fixed server-side allowlists.
- Passwords are hashed with bcrypt; login and registration attempts are
  rate-limited.
- Sessions use a regenerated ID on sign-in, an HTTP-only `SameSite=Lax` cookie,
  a 24-hour expiry, and SQLite persistence.
- The server refuses to start without a `SESSION_SECRET` of at least 32
  characters. Use HTTPS and set `NODE_ENV=production` when deployed.
- Cross-origin access is disabled unless trusted origins are added to
  `CORS_ORIGIN`.
- JSON and form request bodies are limited to 16 KB.

## Viva questions and short answers

### Authentication

1. **Why are passwords hashed?**

   So the database does not store a user's plain password.
2. **What does bcrypt do?**

   It turns a password into a salted hash that is expensive to guess.
3. **What is a session?**

   Server-side data that remembers a user between requests.
4. **Why regenerate a session ID after login?**

   To prevent an attacker from reusing a session ID chosen before login.
5. **How are protected APIs restricted?**

   The `isLoggedIn` middleware checks for a user in the session.

### Skills

6. **Who can edit a skill?**

   Only the user who owns it.
7. **How does skill search work?**

   The API checks the keyword and optional category/type filters.
8. **How is SQL injection prevented?**

   User values are bound as SQL parameters rather than concatenated into queries.
9. **What do `offer` and `want` mean?**

   `offer` is a skill the user can teach; `want` is one they want to learn.
10. **Why validate input on the server?**

    Browser checks can be bypassed, so the server must enforce valid data.

### Swap requests

11. **Can users request their own skills?**

    No, the API rejects requests for the caller's own listing.
12. **Who can accept or reject a request?**

    The receiving skill owner.
13. **Who can mark a swap completed?**

    Either participant, but only after it has been accepted.
14. **How are duplicate pending requests prevented?**

    A partial unique database index allows at most one pending request per sender and skill.
15. **What are the valid request statuses?**

    Pending, accepted, rejected, and completed.

### Reviews and UI

16. **When can a review be submitted?**

    After the swap request is completed.
17. **How many reviews can one participant leave per swap?**

    One, enforced by a unique database index.
18. **How is the average profile rating calculated?**

    SQL `AVG` aggregates reviews received by that user.
19. **How does the theme choice persist?**

    Vanilla JavaScript saves it in browser `localStorage`.
20. **How does the UI display API errors?**

    It shows inline feedback and non-blocking toast notifications.

### Database and general

21. **What database does the project use?**

    SQLite accessed with `better-sqlite3`.
22. **What is a foreign key?**

    A column that refers to a row in another table and keeps their relationship valid.
23. **What does `ON DELETE CASCADE` do?**

    It deletes related rows when the referenced parent row is deleted.
24. **What does the seed script do?**

    It creates repeatable demo users and sample app data.
25. **What is the purpose of the dashboard?**

    To summarize user, skill, swap, rating, and category activity.
