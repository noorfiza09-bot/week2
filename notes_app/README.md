# Notes App Backend

A secure REST API for a notes-taking app, built with Express.js. Supports
user registration/login, JWT-based authentication (with refresh-token
rotation), and full CRUD on notes scoped to the logged-in user.

No external database server is required — data is persisted to a local
JSON file (`data/notes.json`), so it runs anywhere `npm install` works.

## Features

- JWT authentication (short-lived access token + rotating refresh token)
- Passwords hashed with bcrypt
- Full notes CRUD: create, read (list + single), update, delete
- Pin / archive notes, search by title or content, sort & filter
- Notes are strictly scoped to their owner (one user can never see/edit another's notes)
- Security middleware: Helmet, CORS, JSON body-size limit, rate limiting on auth routes
- Centralized error handling and input validation

## Project structure

```
notes-app-backend/
├── src/
│   ├── config/db.js          # lightweight JSON file "database"
│   ├── controllers/          # authController.js, noteController.js
│   ├── middleware/           # auth.js (JWT guard), errorHandler.js
│   ├── models/                # User.js, Note.js
│   ├── routes/                # authRoutes.js, noteRoutes.js
│   ├── utils/jwt.js          # token sign/verify helpers
│   ├── app.js                 # Express app & middleware wiring
│   └── server.js              # entry point
├── .env.example
└── package.json
```

## Setup

```bash
npm install
cp .env.example .env
# edit .env and set strong random values for JWT_ACCESS_SECRET / JWT_REFRESH_SECRET
npm start          # or: npm run dev (with nodemon)
```

Server runs on `http://localhost:5000` by default (`PORT` in `.env`).

## Auth flow

1. `POST /api/auth/register` or `/api/auth/login` → returns `accessToken` (short-lived, 15m default) and `refreshToken` (long-lived, 7d default).
2. Send the access token on every protected request:
   `Authorization: Bearer <accessToken>`
3. When the access token expires, call `POST /api/auth/refresh` with the refresh token to get a new pair (refresh tokens are rotated — the old one is invalidated).
4. `POST /api/auth/logout` invalidates a given refresh token.

## API Reference

### Auth — `/api/auth`

| Method | Route       | Auth? | Body                              | Description                     |
|--------|-------------|-------|------------------------------------|----------------------------------|
| POST   | `/register` | No    | `{ name, email, password }`        | Create account, returns tokens  |
| POST   | `/login`    | No    | `{ email, password }`              | Returns tokens                  |
| POST   | `/refresh`  | No    | `{ refreshToken }`                 | Rotate tokens                   |
| POST   | `/logout`   | No    | `{ refreshToken }`                 | Invalidate refresh token        |
| GET    | `/me`       | Yes   | —                                   | Current user profile            |

### Notes — `/api/notes` (all routes require `Authorization: Bearer <token>`)

| Method | Route                 | Body / Query                                              | Description                  |
|--------|------------------------|-------------------------------------------------------------|--------------------------------|
| GET    | `/`                    | `?archived=true\|false&search=text&sortBy=updated_at&order=DESC` | List the user's notes |
| POST   | `/`                    | `{ title, content?, tags?, isPinned? }`                     | Create a note                |
| GET    | `/:id`                 | —                                                             | Get one note                 |
| PUT    | `/:id`                 | any of `{ title, content, tags, isPinned, isArchived }`      | Update a note (partial)      |
| DELETE | `/:id`                 | —                                                             | Delete a note                |
| PATCH  | `/:id/pin`             | —                                                             | Toggle pinned state          |
| PATCH  | `/:id/archive`         | —                                                             | Toggle archived state        |

All responses follow `{ success, message?, data? }`. Errors return
`{ success: false, message }` with an appropriate HTTP status code
(400 validation, 401 auth, 404 not found, 409 conflict, 500 server error).

## Example usage

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com","password":"secret123"}'

# Create a note (replace TOKEN with the accessToken from above)
curl -X POST http://localhost:5000/api/notes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"title":"My First Note","content":"Hello world","tags":["personal"]}'

# List notes
curl http://localhost:5000/api/notes -H "Authorization: Bearer TOKEN"
```

## Notes on the storage layer

The included `src/config/db.js` is a minimal synchronous JSON-file store —
good for development, demos, and learning. For production, swap it out for
a real database (PostgreSQL, MySQL, MongoDB, etc.) behind the same
`User`/`Note` model interface; the controllers and routes won't need to
change.
