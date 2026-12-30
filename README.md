# Sweety

Sweety is a blood glucose tracker. You can record up to four readings a day, correct earlier entries, and compare daily and monthly results. Each account has its own reading history.

[Run locally](#run-locally) · [Try the demo](#try-the-demo) · [Run tests](#run-tests) · [Notes](#notes) · [API reference](#api-reference)

## Development and AI use

I wrote the backend myself using Node.js, Express, and PostgreSQL. I designed the database schema and implemented authentication, reading validation, and the report calculations.

I used AI to help me build the [React frontend](frontend/Sweety/README.md), including the responsive layouts, reading form, charts, and interactive calendar. The frontend uses Vite and connects to the REST API.

## Using Sweety

![Sweety dashboard showing four readings, a glucose trend chart, and a daily average of 135.0 mg/dL](docs/screenshots/dashboard.png)

| Screen | What you can do |
| --- | --- |
| **Account** | Register with your name, email, and password. Log in to see your readings or use the account menu to log out. |
| **[Dashboard](docs/screenshots/dashboard.png)** | Choose a date and review its average, highest and lowest values, reading count, and trend. Add a reading in an empty slot, edit an existing entry, or confirm a deletion. |
| **[Add reading](docs/screenshots/add-reading.png)** | Choose a date and an available time slot. Enter a whole number from 40 to 600 mg/dL. The form marks occupied slots and rejects future dates. |
| **[History](docs/screenshots/history.png)** | Filter by date or time slot, browse ten readings per page, and open a date to see its dashboard. |
| **[Reports](docs/screenshots/reports.png)** | Switch between **Month to date** and **Previous month**. Select a chart point or calendar day to review the individual readings. |

The screenshots use sample data. The history and report screenshots include extra readings to demonstrate pagination and trends across a month.

## Run locally

I tested with Node.js 22.22.0, npm, and a running PostgreSQL server. The commands below use PowerShell. Start at the repository root, where you can see the `backend` and `frontend` folders.

### 1. Install dependencies

```powershell
Set-Location backend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Stay in `backend/` for steps 2–4 so `dotenv` can find `.env`.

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

### 5. Start the frontend

Leave the backend running. In a second PowerShell window, start from the repository root. The React project's [package.json](frontend/Sweety/package.json) is inside `frontend/Sweety/`. If you are already in `frontend/`, use `Set-Location Sweety` for the first command.

```powershell
Set-Location frontend/Sweety
npm ci
npm run dev
```

Open the URL Vite prints, usually [http://localhost:5173](http://localhost:5173). Vite forwards `/api` requests to `http://localhost:5000`. If the API runs on a different port, set `$env:API_TARGET` to its origin before starting Vite, for example `$env:API_TARGET = "http://localhost:5001"`.

## Try the demo

After seeding, select **Try demo account** or log in with `demo@example.com` and `Demo@123`. Anyone using that account can see and change its entries, so use sample readings only.

1. On a fresh seed, today's dashboard shows **110, 140, 160, and 130 mg/dL**. The average is **135.0 mg/dL**.
2. Select the previous day and add **125 mg/dL** in the **After breakfast** slot. The count changes from two to three.
3. Open **History** and filter by **After breakfast**. Select the date to return to the dashboard and edit or delete the entry.
4. Choose **Back to today**, open **Reports**, and switch to **Previous month**. Select a highlighted day to see the readings behind its average.

<details>
<summary>Try the daily report directly in PowerShell</summary>

This example logs in with the local demo account and requests the daily report for its most recent reading date.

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

</details>

## Run tests

After installing both sets of dependencies, run these commands from the repository root. Neither development server needs to be running.

```powershell
npm --prefix backend test
npm --prefix frontend/Sweety test
npm --prefix frontend/Sweety run lint
npm --prefix frontend/Sweety run build
```

- The [backend tests](backend/test/) require PostgreSQL and the connection settings in `backend/.env`. They start Express on a temporary port and use [temporary tables](backend/test-support/api.js) to check authentication, account isolation, reading validation, and report date ranges. The tables disappear when the connection closes.
- The [frontend tests](frontend/Sweety/test/) use Node's test runner and simulated API responses. They cover time slot ordering, missing readings, monthly averages, conflicting entries, and restoring the selected view from the URL.
- The last two commands run Oxlint and build the production frontend in `frontend/Sweety/dist/`.

## Notes

### Assumptions

- I treated **Morning** as the fasting reading. Each of the four slots is optional and can be recorded once per day. Missing slots leave gaps in the chart and do not count toward the average.
- I used calendar dates for readings. The browser, API server, and PostgreSQL instance should agree on the current date when checking for future entries.
- **Previous month** means the full calendar month before the selected date. For example, selecting October 15 shows September 1–30. The period average gives each reading equal weight. The chart and calendar show a separate average for each day.

### What I would improve with more time

- Move history filters and pagination into the API. The frontend currently downloads the full history and displays ten rows per page.
- Return daily averages with the monthly report so the chart and calendar can load without a second request for all readings.
- Add React Testing Library tests for the reading form, especially for cases where another session fills a slot while the form is open.

## Request flow

The [frontend API client](frontend/Sweety/src/api.js) sends requests to `/api`. After login, the [auth module](frontend/Sweety/src/auth.js) keeps the JWT in the tab's session storage. The app checks the profile when the page reloads and clears the token on logout.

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

The two monthly endpoints return a summary. PostgreSQL calculates it with `MAX`, `MIN`, `AVG`, and `COUNT`. For the previous month, the query includes the first day of the previous month and excludes the first day of the selected month. This handles leap years and January's year boundary. The [frontend](frontend/Sweety/src/readings.js) groups individual readings by date for the chart and calendar.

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
