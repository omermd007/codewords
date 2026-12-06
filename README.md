# CODEWORD — Field Operations (Free GitHub Pages PWA)

A free, installable Progressive Web App (PWA) for classic 2-team **Codenames-style** word association gameplay, styled as a **Tactile Spy Dossier** (Warm Linen Light & Midnight Dossier Dark themes).

- **\$0 Hosting:** Runs as a static PWA on **GitHub Pages**.
- **Mobile App-Switch Resilient:** Powered by **Firebase Realtime Database (Spark Free Plan — no credit card)** + Anonymous Auth, so friends can switch apps or lock their phones without dropping the room.
- **Anti-Cheat Keycard Isolation:** Secret 5×5 keycards live under `/rooms/{code}/secret`, restricted via Firebase RTDB Security Rules strictly to the two assigned Spymasters (or everyone once a match finishes).
- **500+ Original Words Across 4 Packs:** *Classic Dossier*, *Tech & Sci-Fi*, *Movies & Pop*, and *Food & Travel*.
- **Spymaster Consensus Deck Refresh:** Any player can propose refreshing the 25-word board; it executes once both Red and Blue Spymasters approve (guaranteed zero word repeats from the current board).
- **Operative Card Voting & Clue History Log:** Tap cards to nominate guesses for your team before locking in, and track every clue + revealed guess in the mission log.
- **No Voice Chat Required:** Designed to play in person around a table or alongside your favorite call/chat app.

---

## Quick Local Play (Zero Setup)

Without Firebase env vars configured, CODEWORD automatically starts in **Local Multi-Tab Demo Mode** (`BroadcastChannel`), so you can test a full 4-player match immediately:

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173`, create a lobby, and open the copied invite link in 3 additional tabs (Red Spymaster, Blue Spymaster, Red Operative, Blue Operative).

---

## 5-Minute Free Online Setup (Firebase Spark + GitHub Pages)

### 1. Create a Free Firebase Project (No Credit Card)
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project on the **Spark (Free)** plan.
2. Open **Build → Authentication → Sign-in method** and enable **Anonymous**.
3. Open **Build → Realtime Database → Create Database** (pick your nearest region and start in locked mode).
4. In Realtime Database, open the **Rules** tab, paste the full contents of [`database.rules.json`](./database.rules.json), and click **Publish**.
5. Open **Project Settings → Your apps → Add Web App (`</>`)** and copy the 7 config values (`apiKey`, `authDomain`, `databaseURL`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

### 2. Test Firebase Locally (Optional)
Copy `.env.example` to `.env.local` and fill in your 7 `VITE_FIREBASE_*` values:

```bash
cp .env.example .env.local
npm run dev
```

The top-right badge will switch to **Firebase Live**.

### 3. Deploy Free to GitHub Pages
1. Push this repository to GitHub (branch `main`).
2. In your GitHub repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Settings → Secrets and variables → Actions → Variables** and add these 7 Repository Variables:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_DATABASE_URL`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
4. Push to `main` (or trigger **Actions → Deploy CODEWORD PWA to GitHub Pages → Run workflow**).

Your live PWA will be available at `https://<your-username>.github.io/<your-repo-name>/`!

---

## Installing as a Mobile PWA

- **iPhone / iPad (Safari):** Open your GitHub Pages URL → tap **Share** → **Add to Home Screen**.
- **Android (Chrome):** Open your GitHub Pages URL → tap **Install App** in the top bar (or Chrome menu → **Install app**).

---

## Security Notes

- **RTDB Security Rules (`database.rules.json`):** Enforce Anonymous Auth, prevent Operatives from reading `/secret/keycard` during active games, lock team/role changes during active play, validate all clue/name/code inputs, and require both Spymasters to approve mid-game deck refreshes.
- **No Sensitive Browser Storage:** Auth tokens and keycards are never stored in `localStorage` or `sessionStorage`.
- **Static Hosting Header Note (`TODO(security)`):** GitHub Pages does not support custom HTTP response headers (`X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy`, or HTTP `Content-Security-Policy: frame-ancestors`). All meta-compatible CSP directives are enforced in `index.html`. If you later place this site behind a custom server or reverse proxy (e.g., Cloudflare), enable those HTTP headers at the edge.

## Scripts

- `npm run dev` — Start Vite dev server on `127.0.0.1:5173`
- `npm run typecheck` — TypeScript strict type-checking
- `npm test` — Run Vitest game engine & validation test suite
- `npm run build` — Build production PWA bundle to `dist/`
- `npm run preview` — Preview production build on `127.0.0.1:4173`
