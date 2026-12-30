# Sweety frontend

I wrote the [Sweety backend](../../README.md#development-and-ai-use) myself and used AI to help build this React frontend. The app connects to the API to sign in, manage glucose readings, and review daily and monthly reports.

[Dashboard](../../docs/screenshots/dashboard.png) · [Add a reading](../../docs/screenshots/add-reading.png) · [History](../../docs/screenshots/history.png) · [Reports](../../docs/screenshots/reports.png)

## Run locally

Complete steps 1–4 of the [backend setup](../../README.md#run-locally) first. In a second terminal, run these commands from the repository root.

```powershell
Set-Location frontend/Sweety
npm ci
npm run dev
```

If your terminal is already in `frontend/`, use `Set-Location Sweety` for the first command. Run npm commands in `frontend/Sweety/`, which contains [package.json](package.json).

Open the local URL printed by Vite. The default is [http://localhost:5173](http://localhost:5173).

| Path | What happens |
| --- | --- |
| `/` or `/login` | Log in with an email and password or choose **Try demo account** after running the backend seed script. |
| `/register` | Enter a name, email, and matching passwords. Successful registration opens the login form with the email filled in. |
| `/dashboard` | Select a date, review the daily summary and chart, or add, edit, and delete readings. |
| `/history` | Filter saved readings by date or slot. Select a date to open that day's dashboard. |
| `/reports` | Switch between month to date and the previous calendar month. Select a calendar day or chart point to open its dashboard. |

The account menu shows the signed-in name and email. [auth.js](src/auth.js) keeps the JWT in the browser tab's session storage. [App.jsx](src/App.jsx) checks the session through the profile endpoint on reload. Logging out clears the token.

The [reading form](src/ReadingDialog.jsx) checks which slots are available for the selected date. If another session takes a slot before you save, the form refreshes availability and keeps the value you entered.

[Navigation](src/routes.js) saves the chosen date, report period, history filters, and page number in the URL. For example, `/reports?period=previous&date=2026-01-12` shows all of December 2025. The overall average uses every recorded reading in the period. The [chart](src/GlucoseChart.jsx) and [calendar](src/ReportCalendar.jsx) show each day's average and leave gaps where there are no readings.

## Check the frontend

```powershell
npm test
npm run lint
npm run build
```

The tests run with Node's built-in test runner and simulated API responses. They do not require a running database.

## API connection

The Vite development server forwards `/api` requests to `http://localhost:5000`. If the backend uses a different port, set `$env:API_TARGET` to its full origin before starting Vite. Keep the database credentials and JWT signing secret in the backend.

For deployment, build with `npm run build` and serve `dist/`. Forward `/api` to Express and use `index.html` as the fallback for client routes.

<details>
<summary>Illustration credits and generation prompt</summary>

The [morning walk illustration](src/assets/morning-walk.webp) was created with OpenAI's built-in image generation tool and encoded as WebP.

> Portrait 4:5 full-bleed original editorial illustration for a friendly health app. A young adult South Asian woman with a long dark windblown ponytail, vivid vermilion orange loose jacket, deep teal leggings and white sneakers strides to the right along a curving creamy yellow lakeside path with her small happy cream dog trotting ahead. Her entire figure is visible in side profile near the lower center, about 36% of image height, her face tilted slightly up. Lush stylized oversized deep teal leaves and little golden wildflowers frame the bottom corners, layered soft green hills, a calm turquoise lake with little glints, tall elegant trees, hazy blue mountains, a round warm yellow morning sun and three tiny flying birds. Upper third is spacious quiet pale pastel mint-blue sky for a designer to add a headline later, entirely clear at top center. Place the sun just below the upper third, near the right. Refined mid-century travel poster meets contemporary textured gouache and silkscreen, clean organic cut-paper shapes, subtle grain and dry-brush texture, a fresh mint and emerald palette with sunny chartreuse greens. Uplifting and serene. No text, no lettering, no logo, no interface, no border.

</details>
