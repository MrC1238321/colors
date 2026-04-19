# CHROMATIC — Party Game

Real-time multiplayer party game. Jackbox-style phone controls, Resistance-style hidden Spies, TV leaderboard with live line charts.

---

## Stack

- **React + Vite (JavaScript)** — no TypeScript
- **Supabase** — Postgres + real-time WebSocket subscriptions
- **Vercel** — hosting + SPA routing
- **Recharts** — Team + Individual line charts

---

## Setup (~10 minutes)

### 1. Supabase project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Open **SQL Editor** → paste the full contents of `supabase/schema.sql` → Run
3. Copy your **Project URL** and **anon public key** from Settings → API

### 2. Local setup

```
git clone <your-repo>
cd chromatic-party-game
cp .env.example .env
```

Edit `.env`:
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

```
npm install
npm run dev
```

### 3. Deploy to Vercel

1. Push to GitHub
2. Import repo in [vercel.com](https://vercel.com)
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables
4. Deploy — `vercel.json` handles SPA routing automatically

---

## Game Flow

### Host

1. Go to `/` → **HOST — CREATE SESSION** → you get a 6-char session code
2. Add all 15 players by name + color in the **Lobby** tab
3. Share your URL: `your-app.vercel.app/join/<sessionId>` or the join code
4. Click **Start Game** — spies are auto-assigned, beans distributed
5. Go to **Game** tab → start Act 1 → pick events from the pool → manage rounds
6. After each round: click **Open Reconciliation**, wait for player submissions, click **Conclude Round**
7. After all 3 Acts: **End Game & Reveal Spies**

### Players

1. Go to `/join/<sessionId>` → claim their pre-registered name
2. **Dashboard** — personal score, bean inventory, Spy panel (if applicable)
3. **Round** — submit points + current bean counts during Reconciliation; file Spy accusations
4. **Deals** — compose contracts, accept/decline incoming deals
5. **Alliance** — Red/Orange only: register Temporary Alliance or Mercenary Hire per round

### Display (TV)

1. Go to `/display/<sessionId>` — cast from laptop to TV
2. Auto-rotates every 30s: Leaderboard → Team Chart → Player Chart
3. Team leaderboard shows 6 lines including Black (Spy aggregate — always visible, identities hidden)
4. End of game: full overlay with team/individual podium + spy reveal

---

## Bean Economy

| Color  | Pts/bean | Team size | Starting addition |
|--------|----------|-----------|-------------------|
| Yellow | 10       | —         | Found only         |
| Red    | 7        | 1         | +6 Red             |
| Orange | 7        | 1         | +6 Orange          |
| Purple | 5        | 3         | +4 Purple          |
| Blue   | 4        | 4         | +3 Blue            |
| Green  | 3        | 6         | +2 Green           |

Every player starts with 10 mixed beans (no Yellow) plus their team-color addition.
Points from beans are awarded at round reconciliation based on the **delta** (new count − previous count). Spending beans costs no points — only gains convert.

---

## Spy System

- 5 Spies (= `round(15 × 0.33)`) assigned randomly at game start
- Each Spy gets a secret Yellow Bonus (one of 6, randomly drawn)
- Spy Top-5 bonus: any Spy finishing in the top 5 individual ranking earns +150 Black pts at game end
- Black team total is publicly visible on charts/leaderboard throughout; individual Spy identities are hidden until game end
1. Go to [supabase.com](https://supabase.com) and create a free project.
2. Once provisioned, go to **SQL Editor** and paste the entire contents of `supabase/schema.sql`. Run it.
3. Go to **Project Settings → API** and copy:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon` public key → `VITE_SUPABASE_ANON_KEY`

### 2. Environment Variables

```bash
cp .env.example .env
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
```

### 3. Local Dev

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

### 4. Deploy to Vercel

```bash
npm install -g vercel
vercel
```

When prompted, add your two environment variables. Vercel will give you a production URL — share that URL with your players.

Alternatively, push to GitHub and connect the repo in the Vercel dashboard. Environment variables are set under **Project → Settings → Environment Variables**.

---

## Game Flow

### Before the Party

1. Open the URL on your laptop/phone and click **HOST**.
2. **Create Session** — you'll get a 4-char code and a host password. Save both.
3. Go to the **Roster** tab and add all 15 players with their color.
4. Open the **Display** view on your TV (enter the session code, cast the tab).

### Party Start

1. Share the URL + session code with all guests. They open it on their phones and tap **Player**.
2. Players claim their name from the roster.
3. In **Pre-Game**, review the bean distribution guide and hand out physical jelly bean bags.
4. Click **Start Game** — spies are assigned, Yellow bonuses distributed.
5. Each spy sees a **SPY** badge in their player view and can tap it to read their private Yellow bonus.

### Running the Game

**Acts run in this order:** Scavenger Hunt → Drinking Games → Arts & Crafts

For each Round:
1. In **Round Control**, choose an event from the pool and click **Start Round**.
2. Announce the event to the room — players do the real-world activity.
3. Click **Open Submissions** — players' phones unlock the submission form.
4. Players enter points earned and reconcile their physical bean count.
5. Review submissions in the **Submissions** tab; use **Manual Point Adjustments** as needed.
6. Click **Conclude Round** — scores update, charts update on the TV.

To end an Act, click **Conclude Act** in Round Control.

### End of Game

1. After the last Round of Act 3, click **End Game (Spy Reveal)**.
2. The TV display goes dark, then reveals all Spy identities dramatically.
3. Final podium shows Top 3 individual players.
4. The spy Top-5 bonus (+75 pts each) is applied automatically.

---

## Views

| URL | Purpose | Who uses it |
|---|---|---|
| `/` | Entry — choose role | Everyone |
| `/host` | Admin — game management | Host only |
| `/play` | Player interface | Each guest's phone |
| `/display` | TV leaderboard + charts | Cast to TV |

---

## Key Mechanics Reference

### Jelly Bean Values

| Color | pts/bean | Notes |
|---|---|---|
| Yellow | 10 | Wild — found only via Scavenger Hunt |
| Red | 7 | Solo wildcard |
| Orange | 7 | Solo wildcard |
| Purple | 5 | Small team |
| Blue | 4 | Mid team |
| Green | 3 | Large team |

### Starting Bean Bags (per player, distributed physically)

| Team | Per-player starting beans |
|---|---|
| Green (×6) | 10 mixed + 2 green = 12 total |
| Blue (×4) | 10 mixed + 3 blue = 13 total |
| Purple (×3) | 10 mixed + 4 purple = 14 total |
| Red (×1) | 10 mixed + 6 red = 16 total |
| Orange (×1) | 10 mixed + 6 orange = 16 total |

### Spy Rules
- `round(playerCount × 0.33)` spies drawn randomly at game start.
- No color constraint — the entire Green team could theoretically all be Spies.
- Spies earn points for their own color team **and** accumulate a parallel Black team total.
- Black team total is visible on the leaderboard/charts throughout — individual spy identities are hidden until End of Game.
- If a Spy finishes in the Top 5 individual players, they earn +75 bonus points (applied at game end).

### Red & Orange Wildcards
- Can register a **Temporary Alliance** with any color team for a round (points feed allied team's total that round).
- Have **double-vote** in any voting mechanic round — flagged automatically in the app.
- Can accept **Mercenary contracts** from other teams via the Deals system.

### Deals & Contracts
- All deals are logged in-app for accountability — free-form terms + optional bean value.
- Contracts are **honorable** (honor system), not binding — the app records and receipts them, but doesn't auto-execute.
- Spies making deals with other Spies (unknowingly) may trigger **Double Agent** bonus if one of them has that Yellow bonus.

---

## Customization

**Adding/editing events:** Edit `src/lib/constants.ts` → `EVENT_POOLS`. Each event has an `id`, `name`, `description`, and `scoring_type` (`self_report` or `host_assigns`).

**Point scale:** Adjust `ROUND_POINTS` in `src/lib/constants.ts`.

**Adding players beyond 15:** The app is fully dynamic — add as many players as you want. Spy count scales automatically via `round(n × 0.33)`.

**Removing Yellow:** Already done on Partiful — Yellow has no team and no players, but Yellow beans enter circulation via Scavenger Hunt finds only.

---

## Troubleshooting

**Players can't claim their name:** Host can click **reset** next to a player in the Roster tab to clear a stale claim.

**Scores didn't update after a round:** Make sure the Host clicked **Conclude Round** (not just Open Submissions). Scores apply at Conclude.

**Realtime stopped updating:** Reload the page — Supabase WebSocket connections can drop on mobile sleep. The state will re-hydrate on load.

**"Session not found" on join:** Double-check the 4-char code. Codes are uppercase — the app auto-uppercases input but verify the code on the Host screen.

**Supabase RPC errors:** Make sure you ran the full `schema.sql` including all `CREATE OR REPLACE FUNCTION` blocks. If you added players after initial setup, re-run just the function blocks.
