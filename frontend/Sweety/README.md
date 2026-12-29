# Sweety frontend

The React app uses the [Sweety API](../../README.md) to create accounts, sign in, and load the signed-in user's profile.

## Run locally

Follow the [backend setup](../../README.md#run-locally) first. In a second terminal, run these commands from the repository root.

```powershell
Set-Location frontend/Sweety
npm ci
npm run dev
```

Open the local URL printed by Vite. The default is [http://localhost:5173](http://localhost:5173).

| Path | What happens |
| --- | --- |
| `/` or `/login` | Log in with an email and password or choose **Try demo account** after running the backend seed script. |
| `/register` | Enter a name, email, and matching passwords. Successful registration opens the login form with the email filled in. |
| `/profile` | View the authenticated account and log out. |

[AuthForm.jsx](src/AuthForm.jsx) handles input validation, visibility controls, and messages. [auth.js](src/auth.js) calls the API and keeps the JWT in the browser tab's session storage. [App.jsx](src/App.jsx) checks the saved session through the profile endpoint on reload. Logging out clears the token.

## API connection

The Vite development server forwards `/api` requests to `http://localhost:5000`. If the backend uses a different port, set `$env:API_TARGET` to its full origin before starting Vite. Keep the database credentials and JWT signing secret in the backend.

For deployment, build with `npm run build` and serve `dist/`. Forward `/api` to Express and use `index.html` as the fallback for client routes.

<details>
<summary>Illustration credits and generation prompt</summary>

The [morning walk illustration](src/assets/morning-walk.webp) was created with OpenAI's built-in image generation tool and encoded as WebP.

> Portrait 4:5 full-bleed original editorial illustration for a friendly health app. A young adult South Asian woman with a long dark windblown ponytail, vivid vermilion orange loose jacket, deep teal leggings and white sneakers strides to the right along a curving creamy yellow lakeside path with her small happy cream dog trotting ahead. Her entire figure is visible in side profile near the lower center, about 36% of image height, her face tilted slightly up. Lush stylized oversized deep teal leaves and little golden wildflowers frame the bottom corners, layered soft green hills, a calm turquoise lake with little glints, tall elegant trees, hazy blue mountains, a round warm yellow morning sun and three tiny flying birds. Upper third is spacious quiet pale pastel mint-blue sky for a designer to add a headline later, entirely clear at top center. Place the sun just below the upper third, near the right. Refined mid-century travel poster meets contemporary textured gouache and silkscreen, clean organic cut-paper shapes, subtle grain and dry-brush texture, a fresh mint and emerald palette with sunny chartreuse greens. Uplifting and serene. No text, no lettering, no logo, no interface, no border.

</details>
