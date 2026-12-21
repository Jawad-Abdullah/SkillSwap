<div align="center">

# 🔄 SkillSwap

**Trade skills, not money.**

A web app where people offer what they know, find what they want to learn,
arrange swaps and review each other.

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla-JavaScript-F7DF1E?logo=javascript&logoColor=black)

[Features](#-features) • [Screenshots](#-screenshots) • [Getting started](#-getting-started) • [API](#-api-reference) • [Security](#-security)

</div>

![SkillSwap landing page](docs/screenshots/home.png)

## ✨ Features

- **Accounts:** register, log in, log out and edit your profile.
- **Skill listings:** publish, edit and delete skills you offer or want.
- **Discovery:** search by keyword and filter by category or listing type.
- **Swap requests:** send a request, then accept, reject or complete the swap.
- **Reviews:** each participant can rate a completed swap from 1 to 5 stars.
- **Community dashboard:** member and skill totals, completed swaps, top-rated members and trending categories.
- **Interface:** responsive layout, light and dark themes, loading states and toast notifications.

## 📸 Screenshots

| Categories | Browse skills |
|---|---|
| ![Skill categories](docs/screenshots/categories.png) | ![Browse and search skills](docs/screenshots/browse.png) |

| Community dashboard | Log in |
|---|---|
| ![Community dashboard](docs/screenshots/dashboard.png) | ![Login page](docs/screenshots/login.png) |

## 🛠 Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript |
| Backend | Node.js, Express |
| Database | SQLite (`better-sqlite3`) |
| Authentication | `express-session`, `bcrypt` |
| Protection and config | `express-rate-limit`, `cors`, `dotenv` |

## 🚀 Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 22 or newer
- Git

### Installation

```bash
git clone https://github.com/Jawad-Abdullah/SkillSwap.git
cd SkillSwap
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Generate a session secret and set it as `SESSION_SECRET` in `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Load the demo data and start the server:

```bash
npm run db:seed
npm start
```

Open <http://localhost:3000>.

> **Windows PowerShell:** use `Copy-Item .env.example .env`. If scripts are blocked, run `npm.cmd` in place of `npm`.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `SESSION_SECRET` | Yes | At least 32 characters. The server will not start without it. |
| `PORT` | No | Server port. Defaults to `3000`. |
| `NODE_ENV` | No | Set to `production` for HTTPS-only session cookies. |
| `CORS_ORIGIN` | No | Comma-separated trusted origins. Leave blank for same-origin use. |

### Demo accounts

| Email | Password |
|---|---|
| `demo1@test.com` | `123456` |
| `demo2@test.com` | `123456` |

These credentials are public and meant for local testing only.

## 🔁 How a swap works

```mermaid
stateDiagram-v2
    [*] --> Pending: Member sends request
    Pending --> Accepted: Owner accepts
    Pending --> Rejected: Owner rejects
    Accepted --> Completed: Either participant
    Completed --> [*]: Both can leave a review
    Rejected --> [*]
```

## 📡 API reference

🔒 means a logged-in session is required.

| Method | Endpoint | Description | Auth |
|---|---|---|:---:|
| `GET` | `/api/branding` | App name and tagline | |
| `POST` | `/api/auth/register` | Create an account and sign in | |
| `POST` | `/api/auth/login` | Start a session | |
| `POST` | `/api/auth/logout` | End the session | |
| `GET` | `/api/profile` | Profile, rating and completed swaps | 🔒 |
| `PUT` | `/api/profile` | Update name and bio | 🔒 |
| `GET` | `/api/skills` | List skills (`keyword`, `category`, `type` filters) | |
| `GET` | `/api/skills/:id` | Get one skill | |
| `POST` | `/api/skills` | Create a skill | 🔒 |
| `PUT` | `/api/skills/:id` | Update your skill | 🔒 |
| `DELETE` | `/api/skills/:id` | Delete your skill | 🔒 |
| `GET` | `/api/requests?direction=sent\|received` | List your requests | 🔒 |
| `POST` | `/api/requests` | Request another member's skill | 🔒 |
| `PATCH` | `/api/requests/:id/status` | Accept, reject or complete | 🔒 |
| `POST` | `/api/requests/:id/reviews` | Review a completed swap | 🔒 |
| `GET` | `/api/dashboard` | Community statistics | |

<details>
<summary>Example request bodies</summary>

```jsonc
// POST /api/auth/register
{ "name": "Alex", "email": "alex@example.com", "password": "secret123" }

// POST /api/skills
{ "title": "Guitar basics", "description": "Beginner chords.", "category": "Music", "type": "offer" }

// POST /api/requests
{ "skill_id": 1, "message": "I can trade a design lesson for this." }

// PATCH /api/requests/:id/status
{ "status": "accepted" }

// POST /api/requests/:id/reviews
{ "rating": 5, "comment": "Clear and friendly lesson." }
```

</details>

## 🗄 Database

```mermaid
erDiagram
    users ||--o{ skills : owns
    users ||--o{ swap_requests : sends
    users ||--o{ swap_requests : receives
    skills ||--o{ swap_requests : "is requested in"
    swap_requests ||--o{ reviews : has
    users ||--o{ reviews : writes
```

A separate `sessions` table stores logins, which expire after 24 hours. Tables are created automatically in `db/skillswap.db`, which Git ignores.

## 📁 Project structure

```text
SkillSwap/
├── config/        App name and tagline
├── controllers/   Validation and request handlers
├── db/            Schema, session store and seed script
├── middleware/    Auth guard, rate limiting and error handling
├── public/        HTML, CSS and browser JavaScript
├── routes/        API route map
└── app.js         Server entry point
```

## 🔐 Security

- Passwords are hashed with bcrypt.
- SQL values are passed as bound parameters.
- Session IDs are regenerated at sign-in, and cookies are `HttpOnly` with `SameSite=Lax`.
- Registration and login attempts are rate-limited.
- Ownership and participant checks are enforced on the server.
- Request bodies are limited to 16 KB.

## 👤 Author

**Jawad Abdullah** ([@Jawad-Abdullah](https://github.com/Jawad-Abdullah))
