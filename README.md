# Sweety

Sweety is a blood glucose tracker. Each user can record up to four readings a day, correct earlier entries, and view daily, month-to-date, and previous-month reports.

I built the REST API with **Node.js, Express, and PostgreSQL**. Express handles routing and middleware. The controllers validate input, run parameterized SQL through `pg`, and return JSON.

[Run locally](#run-locally) | [Try the demo](#try-the-demo) | [Request flow](#request-flow) | [API reference](#api-reference) | [Report calculations](#report-calculations)

## Run locally

I used Node.js 22 with npm and a running PostgreSQL server. The commands below use PowerShell and start in the repository root.

### 1. Install dependencies

```powershell
Set-Location backend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Run the remaining setup commands from `backend/` so `dotenv` can find `.env`.

### 2. Configure the environment

Fill in `backend/.env` using the keys in [`.env.example`](backend/.env.example). These example settings assume a local database named `sweety`.

```dotenv
PORT=5000
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=replace_with_your_postgres_password
PGDATABASE=sweety
JWT_SECRET=replace_with_a_random_secret
```

Generate a signing secret with the following command, then paste its output into `JWT_SECRET`. Keep `.env` private.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

### 3. Create the database

For a fresh setup, run these commands once with the PostgreSQL command-line tools. Adjust the host, port, user, and database name if your settings differ.

```powershell
createdb -h localhost -p 5432 -U postgres sweety
psql -h localhost -p 5432 -U postgres -d sweety -v ON_ERROR_STOP=1 -f database/schema.sql
```

With pgAdmin, create the `sweety` database, open its Query Tool, and run [`database/schema.sql`](backend/database/schema.sql) there instead.

The schema creates `users` first because `readings.user_id` references `users.id`. Each email is unique. PostgreSQL also enforces the allowed slots, glucose range, and date limit. The unique constraint on `(user_id, reading_date, slot)` prevents duplicate entries even if two requests arrive together.

### 4. Load sample data and start the server

```powershell
node database/seed.js
npm start
```

The optional [`seedDatabase()`](backend/database/seed.js) function creates a demo account and inserts eight readings on a fresh database. Four are for today, two for yesterday, and two for one month ago. Running it again skips any slot that already has a reading for that user and date.

For development, use `npm run dev` to restart the server when a file changes. Open [http://localhost:5000/](http://localhost:5000/) to see `Backend is running!`.

## Try the demo

After seeding, open a second PowerShell window. This example logs in with the local demo account, gets its saved readings, and requests the daily report for the most recent reading date.

```powershell
$api = "http://localhost:5000/api"
$credentials = @{ email = "demo@example.com"; password = "Demo@123" } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri "$api/auth/login" -ContentType "application/json" -Body $credentials
$headers = @{ Authorization = "Bearer $($login.token)" }

$history = Invoke-RestMethod -Uri "$api/readings" -Headers $headers
$date = $history.readings[0].reading_date
$report = Invoke-RestMethod -Uri "$api/reports/daily?date=$date" -Headers $headers
$report.summary
$report.readings | Format-Table slot, value
```

On a fresh seed, the four values for today are 110, 140, 160, and 130 mg/dL. The summary shows a high of **160**, a low of **110**, and an average of **135**.

## Request flow

[`server.js`](backend/server.js) loads the environment, registers the routes, and starts Express. Before listening on `PORT`, `startServer()` runs `SELECT 1` through the shared [PostgreSQL connection pool](backend/config/db.js). If the connection fails, the server exits.

For a daily report, Express runs the following functions in order.

```js
app.get("/api/reports/daily", authMiddleware, validateReport, getDailyReport);
```

1. **`express.json()`** runs globally and parses JSON request bodies into `req.body`.
2. **[`authMiddleware`](backend/Auth/authMiddleware.js)** reads the Bearer token, verifies its HS256 signature and expiration, and sets `req.user.id` from the token's `sub` claim. Missing or invalid tokens return `401`.
3. **[`validateReport`](backend/reports/validateMiddleware.js)** checks the user ID and requires a single `date` query parameter in `YYYY-MM-DD` format. It verifies the calendar components to catch impossible dates such as `2025-02-29`. It calls `next()` only after validation succeeds.
4. **[`getDailyReport`](backend/reports/reportController.js)** uses the authenticated user ID and the selected date to fetch the readings and calculate the summary.

Profile and reading routes use `authMiddleware`. All three report routes also use `validateReport`. The controllers use the verified user ID for database access, so a client cannot select another account by sending a different `user_id`.

## API reference

Send JSON bodies with `Content-Type: application/json`. The public `GET /` route returns `Backend is running!`. Registration and login are also public. All other routes require the header `Authorization: Bearer <token>`.

### [Authentication](backend/Auth/authController.js)

| Method and path | Function | Behavior |
| --- | --- | --- |
| `POST /api/auth/register` | `register` | Accepts `name`, `email`, and `password`. Trims the name, normalizes the email to lowercase, hashes the password with bcrypt at cost 12, and returns the new user with `201`. |
| `POST /api/auth/login` | `login` | Accepts `email` and `password`. Uses `bcrypt.compare()` and returns a signed JWT in `token` that expires after 24 hours. |
| `GET /api/auth/profile` | `profile` | Returns the signed-in user's ID, name, email, and creation time. |

Registration accepts a name up to 100 characters, an email up to 255 characters, and a password up to 72 UTF-8 bytes. The API omits the password hash from user responses.

### [Glucose readings](backend/reading/readingController.js)

| Method and path | Function | Behavior |
| --- | --- | --- |
| `POST /api/readings` | `addReading` | Creates a reading and returns it in `reading` with `201`. |
| `GET /api/readings` | `getReadings` | Returns all of the user's entries in `readings`, sorted by date and then ID, both descending. |
| `PUT /api/readings/:id` | `updateReading` | Replaces the date, slot, and value, refreshes `updated_at`, and returns the entry in `newReading`. |
| `DELETE /api/readings/:id` | `deleteReadings` | Deletes one matching entry and returns a confirmation message. |

Use the `id` from a saved reading in place of `:id`. Both create and update require all three fields.

```json
{
  "reading_date": "2026-10-15",
  "slot": "After lunch",
  "value": 145
}
```

- **Date** must be a real calendar date in `YYYY-MM-DD` format and cannot be in the future.
- **Slot** must be `Morning` (fasting), `After breakfast`, `After lunch`, or `After dinner`. Each slot can be used once per user per day.
- **Value** must be a JSON integer from 40 to 600 mg/dL, inclusive.

For edits and deletions, the SQL matches both the reading ID and the authenticated user ID. The API returns `404` if the entry is missing or belongs to another user. Reading dates are returned as `YYYY-MM-DD` strings to preserve the calendar day.

### [Reports](backend/reports/reportController.js)

Every report accepts a selected date. For example, `GET /api/reports/monthly?date=2026-10-15` returns September's summary.

| Method and path | Function | Period for `date=2026-10-15` |
| --- | --- | --- |
| `GET /api/reports/daily` | `getDailyReport` | October 15, including each recorded slot and value |
| `GET /api/reports/month-to-date` | `getMonthlyReport` | October 1 through October 15, inclusive |
| `GET /api/reports/monthly` | `getPreviousMonthReport` | September 1 through September 30 |

## Report calculations

I used one query for the daily report because it already needs the individual readings. With at most four rows, JavaScript can calculate the high, low, average, and count from the same values the user sees. Missing slots contribute nothing to the sum or count.

The other two reports only need a summary. PostgreSQL calculates it with `MAX`, `MIN`, `AVG`, and `COUNT`. For the previous month, the query includes the first day of the previous month and excludes the first day of the selected month. This handles leap years and January's year boundary.

All three routes return a `summary` object. Averages are rounded to one decimal place. For three readings of 110, 130, and 160 mg/dL, the summary looks like this.

```json
{
  "highest": 160,
  "lowest": 110,
  "average": 133.3,
  "total_readings": 3
}
```

An empty period returns `200` with a message, `total_readings: 0`, and `null` for all three statistics. The daily response also contains `readings: []`.

## Error responses

Controllers and middleware return a JSON `message` explaining the error.

| Status | When it occurs |
| --- | --- |
| `400` | Missing or invalid input, including an invalid date, slot, glucose value, or reading ID |
| `401` | Incorrect credentials or a missing, invalid, or expired token |
| `404` | Missing profile or a reading the signed-in user cannot edit or delete |
| `409` | Duplicate email, an occupied slot, or an attempt to exceed four readings in a day |
| `500` | An unexpected server or database error |
