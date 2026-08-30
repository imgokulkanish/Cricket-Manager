# Cricket Manager 🏏

A mobile-first React + Firebase app for your weekly box/turf cricket matches:
captain-drafted teams, live scoring (two modes — ball-by-ball or over-level),
full batting/bowling stats, MVP points, and a Man of the Match suggestion.
Companion app to Shuttle Manager, same tech philosophy, different sport.

## Tech stack

- React (Vite) + React Router
- Tailwind CSS (accent color: `#0F7A6B`, deliberately different from Shuttle
  Manager's green so the two apps are distinguishable in your tabs)
- Firebase Firestore (all persistence — no custom backend)
- jsPDF + jspdf-autotable (scorecard + period-summary PDF export)

## 1. Firebase setup

Same steps as Shuttle Manager — you can reuse one Firebase project for both
apps. Collections are namespaced (`cricketPlayers`/`cricketMatches` here vs
Shuttle Manager's `players`/`sessions`) so the two apps' data never collides,
even sharing a project.

1. Create/open a project at https://console.firebase.google.com
2. Add a **Web app**, copy the config values.
3. Enable **Firestore**.
4. Copy `.env.example` to `.env.local` and fill in the six `VITE_FIREBASE_*` values.
5. Deploy `firestore.rules` (or paste into the console's Rules tab). It's
   fully open (`allow read, write: if true`) — same caveat as Shuttle
   Manager applies before sharing the URL widely.

## 2. Install & run locally

```bash
npm install
npm run dev
```

## 3. (Optional) Seed initial players

```bash
npm run seed
```

Pre-populates a starting roster (edit the `PLAYER_NAMES` list in
`seedFirestore.js` first to match who's actually playing). Skips if the
`players` collection already has data, so it's safe to run once.

## 4. Build & deploy to Netlify

```bash
npm run build
```

Same pattern as Shuttle Manager: drag `dist/` into Netlify, or connect the
repo (build command `npm run build`, publish directory `dist`), and add the
`VITE_FIREBASE_*` env vars in Netlify's site settings.

## How scoring works — two modes

This is the main way Cricket Manager differs from a typical scoring app,
and it's a direct response to a real concern: **entering every single ball
live is a genuine burden if nobody's dedicated to the job.** So every match
picks a mode at setup:

- **Quick Mode** (recommended default) — enter total runs + wickets per
  over, plus who was bowling. Anyone can update it between overs, no
  dedicated scorer needed. Batting figures are *estimated* (split evenly
  across whoever's tagged as at the crease that over) — the UI flags this
  wherever it shows up, including on the PDF scorecard.
- **Full Mode** — ball-by-ball, one tap per delivery (big buttons: 0/1/2/3/4/6,
  Wicket, Extra). Needs one person committed to scoring for the whole
  match. Gives you exact strike rates, economy, and the partnership
  heatmap on the Stats page.

Switch which one you use per match at the toss step — there's no wrong
choice, it's just precision vs. effort.

## Engine internals

- `src/engine/scoringEngine.js` — turns a raw ball log (Full Mode) or
  over-summary log (Quick Mode) into the same shape of derived state
  (totals, batting/bowling figures, partnerships), so the rest of the app
  doesn't care which mode a match used. Derives from the log on every read
  rather than mutating running totals — this is what makes "Undo last
  ball" trivial (just drop the last entry and recompute) instead of a
  separate, bug-prone undo path. Full simplifications list (no-ball free
  hits not modeled, bye/leg-bye crediting rules, etc.) is documented at the
  top of the file.
- `src/engine/mvpEngine.js` — fantasy-cricket-style points (runs, boundary
  bonuses, wickets, economy bonus/penalty, fielding) used to rank
  performances within a match and suggest Man of the Match. Thresholds are
  named constants (`MVP_RULES`) — tune them after a few real matches if the
  suggested MOTM doesn't feel right.
- `src/engine/statsEngine.js` — career batting/bowling averages,
  leaderboards, the partnership heatmap, and the bowler-vs-batsman
  dismissal matrix. Also defines `MIN_RELIABLE_MATCHES` — stats below that
  threshold get a "small sample" tag in the UI rather than being hidden or
  presented with false confidence.

All three were tested in isolation with synthetic match data before any UI
was built — a scripted over (runs, a wide, a leg-bye, a wicket) checked out
exactly against expected totals, overs, maidens, and partnership splits for
both scoring modes.

## Offline safety during live scoring

Same pattern as Shuttle Manager's Live Session: every ball or over entry
mirrors to `localStorage` in addition to Firestore, so a dropped connection
mid-match doesn't lose scores. Clear this cache anytime from **Settings**.

## Known simplifications (by design, not oversight)

- No free-hit mechanics after a no-ball.
- Run-outs don't credit the bowler with a wicket (matches real rules), but
  also don't currently support "which end" nuance — just who got out.
- Quick Mode's per-player batting figures are estimates, clearly labeled as
  such everywhere they appear (Stats, Match Detail, PDF export).
- Partnership heatmap needs Full Mode data (or Quick Mode overs with exactly
  two players tagged at the crease) to populate — it'll show an
  "insufficient data" note otherwise rather than a misleading empty grid.

## Project structure

```
src/
  firebase.js
  App.jsx
  utils.js                  Avatar colors + initials, shared across screens
  engine/
    scoringEngine.js          Ball/over log -> derived innings state
    mvpEngine.js                MVP points + MOTM suggestion
    statsEngine.js                Career averages, leaderboards, heatmap
    pdfExport.js                    Scorecard + period-summary PDF, CSV
  pages/                     Dashboard, Players, NewMatch, LiveScoring,
                              MatchDetail, History, Stats, Settings
  components/                Navbar, PlayerCard, DraftBoard, ScoreInputPad,
                              Scorecard, Leaderboard, Toast, ...
  hooks/                     usePlayers, useMatch(es), useStats
seedFirestore.js
firestore.rules
```

---
Developed by Gokul Kanish
