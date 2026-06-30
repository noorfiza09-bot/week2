# User Authentication API

A production-ready REST API for user registration and login, built with Node.js, Express, and MongoDB. Implements password encryption (bcrypt) and JWT-based authentication with refresh tokens.

## Features

- User registration with strong password validation
- Login with brute-force protection (account lockout after 5 failed attempts)
- Password encryption using bcrypt (salted, 12 rounds)
- JWT access tokens (short-lived) + refresh tokens (long-lived, stored in httpOnly cookie)
- Token refresh endpoint to get a new access token without re-login
- Protected routes via middleware (`protect`)
- Role-based authorization (`authorize('admin')`)
- Centralized error handling with consistent JSON responses
- Input validation via `express-validator`
- Security headers via `helmet`, CORS config, request logging

## Tech Stack

| Layer          | Technology              |
|----------------|--------------------------|
| Runtime        | Node.js                  |
| Framework      | Express.js                |
| Database       | MongoDB + Mongoose        |
| Password hash  | bcryptjs                  |
| Auth tokens    | jsonwebtoken (JWT)        |
| Validation     | express-validator         |
| Security       | helmet, cors, cookie-parser |

## Project Structure

```
auth-api/
├── server.js                       # Entry point
├── package.json
├── .env.example                    # Environment variable template
├── .gitignore
└── src/
    ├── app.js                      # Express app config
    ├── config/
    │   └── db.js                   # MongoDB connection
    ├── controllers/
    │   └── authController.js       # Route handler logic
    ├── middleware/
    │   ├── authMiddleware.js       # JWT protect + role authorize
    │   ├── validationMiddleware.js # Input validation rules
    │   └── errorMiddleware.js      # Global error handler, 404 handler
    ├── models/
    │   └── User.js                 # Mongoose schema + password hashing hooks
    ├── routes/
    │   └── authRoutes.js           # /api/auth/* routes
    └── utils/
        ├── tokenUtils.js           # JWT generate/verify helpers
        └── apiResponse.js          # Standard response helpers + ApiError class
```

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and fill in real values
cp .env.example .env

# 3. Start MongoDB (local or update MONGO_URI to point to Atlas)

# 4. Run in development (auto-restart)
npm run dev

# 5. Or run in production
npm start
```

Server starts on `http://localhost:5000` (or your configured `PORT`).

## Environment Variables (`.env`)

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/auth_db
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your_refresh_token_secret_change_this
JWT_REFRESH_EXPIRE=30d
BCRYPT_ROUNDS=12
```

**Important:** generate strong random secrets for `JWT_SECRET` and `JWT_REFRESH_SECRET` before deploying, e.g.:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## API Endpoints

Base URL: `/api/auth`

| Method | Endpoint            | Access   | Description                          |
|--------|----------------------|----------|---------------------------------------|
| POST   | `/register`           | Public   | Create a new account                  |
| POST   | `/login`               | Public   | Authenticate and receive tokens       |
| POST   | `/refresh-token`       | Public*  | Exchange refresh token for new access token |
| POST   | `/logout`              | Private  | Invalidate refresh token              |
| GET    | `/me`                  | Private  | Get current user's profile            |
| PUT    | `/change-password`     | Private  | Change password                       |
| DELETE | `/me`                  | Private  | Delete own account                    |

\* requires a valid refresh token cookie/body, not a login session.

### Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Passw0rd!",
  "confirmPassword": "Passw0rd!"
}
```

Password rules: minimum 8 characters, at least one uppercase, one lowercase, one digit, one special character (`@$!%*?&#`).

**Response `201`:**
```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": { "_id": "...", "name": "Jane Doe", "email": "jane@example.com", "role": "user" },
    "accessToken": "eyJhbGciOi...",
    "expiresIn": "7d"
  }
}
```
A `refreshToken` is also set as an httpOnly cookie.

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "jane@example.com",
  "password": "Passw0rd!"
}
```

Returns the same shape as register. After 5 failed attempts, the account locks for 2 hours.

### Get current user

```http
GET /api/auth/me
Authorization: Bearer <accessToken>
```

### Refresh access token

```http
POST /api/auth/refresh-token
Cookie: refreshToken=<token>
```

### Change password

```http
PUT /api/auth/change-password
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "currentPassword": "Passw0rd!",
  "newPassword": "NewPassw0rd!"
}
```

### Logout

```http
POST /api/auth/logout
Authorization: Bearer <accessToken>
```

## Security Notes

- Passwords are never stored in plaintext; bcrypt hashing happens automatically in a Mongoose `pre('save')` hook.
- Passwords and refresh tokens are excluded from query results by default (`select: false`) and only pulled in explicitly where needed.
- Refresh tokens are stored in httpOnly, `sameSite: strict` cookies so they can't be read or sent cross-site by JavaScript.
- Account lockout after repeated failed logins mitigates brute-force attacks.
- `helmet` sets secure HTTP headers; request body size is capped to prevent payload abuse.
- In production (`NODE_ENV=production`), error responses never leak stack traces.

## Testing the API

You can test with `curl`:

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"Passw0rd!","confirmPassword":"Passw0rd!"}'
```

Or import the endpoints into Postman/Insomnia using the table above.
