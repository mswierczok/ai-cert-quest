# AI CERT QUEST

A retro world map for Marcel’s AI learning journey. Six provider worlds, a quest log, XP and ranks, LinkedIn tracking, achievements, and world trophies. The German interface and opening route come from the original dashboard.

## Play locally

Serve the repository over HTTP. The app has no build step or runtime dependencies.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open `http://127.0.0.1:3000/`. On an iPhone, open the deployed HTTPS site in Safari and choose **Share → Add to Home Screen**. After the first successful load, the app shell and saved progress are available offline. External courses require a connection.

Progress stays in the browser. The **Spielstand** section exports and imports a JSON backup, including quests from the original v1 app. Use a backup to transfer progress between origins, devices, or browsers. XP reflects the current saved quest states. Undoing progress, deleting custom quests, or revising their XP updates the totals and associated milestones.

## Catalogue

The catalogue retains the original quest IDs and adds official provider learning materials and exam links. The opening route takes priority. A course marked **Zugang / Nachweis prüfen** needs a check of access, cost, or credential availability with the provider. Practice quests built around open materials may still incur tool, API, or lab fees. Formal exams are marked separately.

Official sources are linked in the app. **Spielregeln & Quellen** explains the credential types and the XP calculation.

n8n’s documentation confirms that its Academy offers badges and completion certificates for passing courses. The course catalogues remain the source for individual enrolment terms and availability. [n8n learning paths](https://docs.n8n.io/get-started/learning-paths)

## Tests

`npm test` runs the game and legacy save tests with Node.js. For the browser suite, install Playwright and its Chromium build.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
```

The browser suite uses the GitHub Pages subpath, checks desktop and iPhone-sized touch layouts, exercises save and quest interactions, and tests offline reloads and Chromium PWA installability. Set `CHROMIUM` to use an existing browser executable.

## GitHub Pages

In the repository’s **Settings → Pages**, select **Deploy from a branch**, choose **main** and **/ (root)**, and save. Check the Pages deployment in the **Actions** tab, then open the project URL. Relative asset paths support hosting under `/ai-cert-quest/`.

When releasing updates to the cached app shell, increment `CACHE_NAME` in `sw.js` and add any new app assets to its list. Closing old tabs lets the new service worker activate.
