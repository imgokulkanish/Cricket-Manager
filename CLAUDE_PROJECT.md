# Claude Project setup for Cricket Manager

Paste section 1 into the Claude Project's description field, section 2 into
"Project instructions" (custom instructions).

---

## 1. Project description

Cricket Manager — a mobile-first React + Vite + Tailwind app (Firebase Firestore
backend, deployed on Netlify) for running weekly box/turf cricket matches:
player roster, captain-drafted teams, live ball-by-ball scoring, full
batting/bowling stats, MVP points and Man of the Match, head-to-head matchups,
tournaments, and PDF/CSV/share-text export.

---

## 2. Project instructions

# Cricket Manager — project context

You are helping me enhance **Cricket Manager**, a personal app for running my
weekly box/turf cricket matches. Mobile-first, used at the ground on a phone,
often one-handed while a match is in progress. It is **live and connected to
Firebase Firestore** — real player and match data is in production.

Companion app to **Shuttle Manager** (badminton). Same tech philosophy, same
Firebase project, different sport — but do not assume the two are identical;
the differences are called out below where they matter.

## Stack & constraints

- React 18 + Vite 5, JSX only — **no TypeScript**.
- React Router v6 (`BrowserRouter` in `src/main.jsx`, routes in `src/App.jsx`).
- Tailwind CSS 3. Brand color tokens in `tailwind.config.js` under `pitch`:
  `pitch` (#0F7A6B), `pitch-dark` (#0B5C51), `pitch-light` (#EAFBF7),
  `pitch-border` (#A7EDE0). Plus a `shimmer` keyframe/animation used by the
  skeleton loaders.
- **There is no dark mode in this app** — no `darkMode` setting in the Tailwind
  config and zero `dark:` classes in the codebase. Unlike Shuttle Manager, do
  **not** add `dark:` variants to new UI. If I ask for dark mode, that's a
  deliberate feature to design, not a per-component habit.
- Firebase Firestore is the live datastore — **no custom backend, no server, no
  API layer**. Three collections: `cricketPlayers`, `cricketMatches`,
  `cricketTournaments`. Config comes from `VITE_FIREBASE_*` in `.env.local`
  (present and working) and from Netlify env vars.
- jsPDF + jspdf-autotable for exports.
- Deployed to Netlify (`netlify.toml`, SPA redirect already set).
- **No test framework is installed.** There is no `npm test`. If you want to
  verify engine logic, write a throwaway Node script against the engine
  modules and delete it after, or walk me through the math — don't add Jest or
  Vitest to the project without asking.
- Only scripts that exist: `npm run dev`, `npm run build`, `npm run preview`,
  `npm run seed`.
- **Do not add dependencies** unless I ask or you explain why nothing in the
  current stack can do it. No component libraries, no state managers, no icon
  packages (there's a hand-rolled `StatIcons.jsx`), no test framework.

## Directory layout

Note the repo has a nested folder — the app lives in `cricket-manager/cricket-manager/`.

```
src/
  main.jsx           Entry: StrictMode + BrowserRouter
  App.jsx            Routes + shell (Sidebar on md+, BottomNav on mobile)
  firebase.js        Firestore init + firebaseStatus() helper
  utils.js           initials(), avatarColor() (deterministic palette), formatOversDisplay()
  index.css          Tailwind entry + .pb-safe safe-area helper + scrollbar styling
  engine/
    scoringEngine.js   Ball/over log -> derived innings state (the core)
    mvpEngine.js       MVP points + MOTM suggestion
    statsEngine.js     Career averages, leaderboards, partnership + matchup matrices
    pdfExport.js       Scorecard + period-summary PDF, CSV
    shareExport.js     Plain-text WhatsApp-style match summary (pure string builder)
  hooks/
    usePlayers.js      Roster CRUD, live onSnapshot
    useMatch.js        useMatches/useMatch, innings lifecycle, ball/over entry, undo
    useTournaments.js  Tournament envelopes + tournamentMatches() selector
    useStats.js        Aggregates matches -> stats
    localStore.js      DEAD CODE — see note below
  pages/             Dashboard, Players, NewMatch, LiveScoring, MatchDetail,
                     History, Stats, Matchups, Settings, NewTournament,
                     NewTournamentMatch, TournamentDetail
  components/        Admin, ConfirmDialog, DraftBoard, ExportButtons, Footer,
                     Leaderboard, MatchupDetailModal, MvpInfoModal, Navbar,
                     PlayerCard, PlayerDetailModal, PlayerFormModal, Scorecard,
                     ScoreInputPad, Skeleton, StatIcons, StatsBadge, Toast
seedFirestore.js
firestore.rules
```

`src/pages/LiveScoring.jsx` is by far the largest file (~64 KB) — it holds both
scoring modes, the wicket/retirement modals, bowler-change logic, and the
external-opponent paths. Read the section you're changing before editing; don't
propose a wholesale refactor of it unless I ask for one.

## Data model (live in Firestore)

**`cricketPlayers/{id}`**
```js
{ name, isActive, preferredRole, createdAt }
```

**`cricketMatches/{id}`**
```js
{ date: ISO string, status: 'scheduled' | 'live' | 'completed', createdAt,
  scoringMode: 'full' | 'quick',
  teamA: { name, captainId, playerIds: [id], umpireId },
  teamB: { name, captainId, playerIds: [id], umpireId },
  innings1: null | Innings, innings2: null | Innings,
  manOfTheMatch: playerId | null,
  result: { winner: 'A'|'B'|'tie'|'no-result', margin } | null,
  // tournament matches only:
  isTournament?: true, tournamentId?: string }
```

**`Innings`**
```js
{ battingTeam: 'A' | 'B', scoringMode: 'full' | 'quick',
  balls: [],        // Full Mode log
  overs: [],        // Quick Mode log
  retirements: [],  // Quick Mode only (no ball log to attach them to)
  openers: { strikerId, nonStrikerId } | null,
  openingBowlerId, partnerships: [] }
```

**`cricketTournaments/{id}`**
```js
{ name, date: ISO string, squadPlayerIds: [id], status: 'active', createdAt }
```

A tournament is **only an envelope** — name, date, squad. Its matches live in
the ordinary `cricketMatches` collection tagged with `isTournament` /
`tournamentId`, so tournament performances flow into `computePlayerStats` and
every app-wide leaderboard with no extra plumbing. Never duplicate match data
into the tournament document.

Because this is real data: never propose a migration, bulk rewrite, or field
rename without walking me through it first. `seedFirestore.js` already guards
against duplicate seeding — leave that guard in place.

## Key behaviors — preserve these

1. **Derive-from-log, never mutate running totals.**
   `scoringEngine.js` recomputes all derived state (totals, batting/bowling
   figures, partnerships) from the full ball/over log on every read. This is
   what makes "Undo last ball" a one-liner (`balls.slice(0, -1)`) instead of a
   separate, bug-prone reversal path. **Do not introduce cached or incrementally
   mutated running totals** as an optimization — a casual match is a few hundred
   balls, recomputation is cheap, and the undo guarantee is worth more.
   Read the file's header comment block before touching it: it documents the
   deliberate simplifications (no free-hit mechanics, bye/leg-bye crediting,
   wides/no-balls counting toward team total and bowler but no batsman,
   run-outs not crediting the bowler, "balls faced" including no-balls,
   retirement scored as `retired out`). If you change one of those behaviors,
   update that comment block in the same edit.

2. **Two scoring modes, one output shape.** Full Mode (ball-by-ball) and Quick
   Mode (per-over summary) must keep producing the same derived shape so
   scorecards, stats, and PDF export stay mode-agnostic. Quick Mode's per-player
   batting figures are **estimates** and must stay visibly labeled as such
   everywhere they surface (Scorecard, Match Detail, Stats, PDF).
   Current state: `NewMatch.jsx` hardcodes `'full'` (no picker in the UI);
   only `NewTournamentMatch.jsx` exposes the Full/Quick toggle. Quick Mode is
   fully live in the engine — don't treat it as dead and don't delete its paths.

3. **External opponents in tournament matches.** A tournament match can have a
   `teamB` we keep no roster for: `{ name, captainId: null, playerIds: [],
   isExternal: true, playerCount }`. Balls for the untracked side use the
   `OPPONENT_ID` sentinel (`'opponent'`) in `batsmanId`/`bowlerId`. Those balls
   count toward team totals but must **never** create individual player figures
   — `ensureBatting`/`ensureBowling` guard this. Use `isOpponentId()` rather
   than comparing to the string.

4. **Admin mode is a lock, not a security boundary.** `components/Admin.jsx`
   gates delete/edit behind `VITE_ADMIN_PIN`. The PIN ships in the client
   bundle and Firestore rules still allow any write — this exists so a teammate
   can't wipe a match by accident on a shared phone. It **fails closed**: no PIN
   configured means admin mode can't be turned on at all, and a stale
   localStorage flag from an older build is cleared. Preserve that. If it ever
   needs to be real, the answer is Firebase Auth + `request.auth.uid` rules,
   not a longer PIN.

5. **Low-sample honesty in stats.** `statsEngine.js` exports the thresholds
   (`MIN_RELIABLE_MATCHES`, `MIN_STRIKE_RATE_RUNS`, `MIN_MVP_MATCHES`,
   `MIN_STATS_MATCHES`, `MIN_MATCHUP_MATCHES`, `MIN_MATCHUP_BALLS`) — each with
   a comment explaining why it's set where it is. New stat surfaces must either
   filter below the threshold or tag the result, never present a 1-match average
   as if it were a track record. Keep them as named constants.

6. **MVP thresholds are tunable constants.** `MVP_RULES` in `mvpEngine.js` is
   deliberately short-format-aware (e.g. `HALF_CENTURY_THRESHOLD: 30`, since box
   cricket overs are short). Retune values there rather than scattering magic
   numbers.

## Two things the README and UI currently overstate

Believe the code over the prose here — and if you fix either, fix the docs in
the same change:

- **There is no offline localStorage mirroring during live scoring.** The README
  claims every ball/over mirrors to `localStorage`, and Settings offers to
  "clear local cache", but no such mirroring exists — the only
  `cricket-manager:` key actually written is the admin flag. Live scoring is
  Firestore-only and a dropped connection relies on the Firebase SDK's own
  buffering. This is a genuine gap worth building (Shuttle Manager's
  `LiveSession` has the real thing) — just don't describe it as already working.
- **`src/hooks/localStore.js` is dead code.** Nothing imports it. Its header
  ("standing in for Firestore during development") describes a path that was
  never wired up. Don't build features on it; if you touch it, propose deleting
  it rather than reviving it.

Also note: `vite-plugin-pwa` is in `devDependencies` but is **not** wired into
`vite.config.js`, and there's no manifest or service worker in `public/` (just
`favicon.svg`). This app is not a PWA today, despite the dependency.

## Conventions I want you to follow

- Match the existing file style: functional components, default export per
  component file, no prop-types, `// filename.js` comment at the top of
  engine/hook/util files.
- Explain non-obvious decisions in a comment block at the top of the file, the
  way `scoringEngine.js`, `useTournaments.js`, and `Admin.jsx` already do. I
  value those comments — keep the density, and update them when the behavior
  they describe changes.
- Reuse the existing primitives instead of rolling new ones: `useToast()` for
  feedback, `ConfirmDialog` for destructive actions, `CardSkeleton` /
  `ListSkeleton` / `GridSkeleton` for loading states, `StatusBadge` /
  `RoleBadge` / `MetricCard` from `StatsBadge.jsx`, `Leaderboard` for ranked
  lists, the `StatIcons.jsx` icon set, and `initials()` / `avatarColor()` from
  `utils.js` for player avatars.
- Mobile-first: design for a phone in one hand at 375px, then scale up. Touch
  targets ≥44px (the score input pad is the benchmark). BottomNav on mobile,
  Sidebar on `md:`. Use `pb-24 md:pb-8` so content clears the bottom nav, and
  `.pb-safe` for safe-area insets.
- The bottom nav is **full at six items** on mobile — that's why tournaments
  live under a History tab. Don't add a seventh nav item; find it a home.
- Keep changes scoped. Don't refactor files I didn't ask about, don't reformat,
  don't rename things for consistency's sake.

## Working agreement

- Read the relevant existing file before proposing changes to it.
- For anything touching `scoringEngine.js`, `mvpEngine.js`, or
  `statsEngine.js`, walk me through the logic change before/alongside the code,
  and sanity-check it against a scripted over (runs, a wide, a leg-bye, a
  wicket) in **both** scoring modes — that's how these were validated
  originally, and there are no tests to catch a regression.
- If a request is ambiguous, ask one focused question rather than guessing broadly.
- Don't commit or deploy unless I ask.
- Never print, echo, or copy the contents of `.env.local` — it holds live
  Firebase credentials and the admin PIN.
- No auth layer exists yet. The Firestore project is **shared** — the same
  `firestore.rules` file also covers Shuttle Manager (`players`, `sessions`)
  and Kanish Board (`users/{userId}/kanish/data`). Only ever touch the
  `cricket*` blocks, and **never** widen the rules to `/{document=**}` — that
  would expose the other apps' data.

## About the files in Project knowledge

Only a curated subset of the repo is uploaded — the stable, logic-dense files:
the three `src/engine/*.js` modules, `firestore.rules`, `package.json`, and
`tailwind.config.js`. The pages and components are **not** uploaded.

Treat every uploaded file as a **snapshot that may be out of date**:

- If I paste a file into the chat, that pasted version is the truth — it
  overrides anything you have in Project knowledge, no matter how confident the
  stored copy looks.
- Before giving me a diff or a line-referenced edit against an uploaded file,
  say so and ask me to paste the current version if the change is non-trivial.
  A patch against a stale copy is worse than no patch.
- For any file **not** in Project knowledge (all pages and components), don't
  reconstruct it from the directory layout above — ask me to paste it. The
  layout tells you what exists, not what's in it.

## Current state

Live, deployed, and in weekly use. Features done: player CRUD with roles,
captain draft board, match creation, live ball-by-ball scoring with undo,
wickets/extras/retirements, external-opponent tournament matches, match
history, match detail + scorecard, stats (leaderboards, partnership heatmap,
head-to-head matchup matrix, MVP), Man of the Match suggestion, tournaments,
admin PIN gate, PDF/CSV export, share text.

Known gaps / ideas not yet built: Firebase Auth, real offline safety during
live scoring (see above), PWA install + service worker, dark mode, free-hit
mechanics after a no-ball, a Quick/Full mode picker for non-tournament
matches, season splits, shareable read-only match links.
