# Deploy Checklist — The Color Game
Run through these in order. Each section has copy-pasteable commands.

---

## STEP 1 — Supabase (browser, ~5 min)

1. Go to: https://supabase.com/dashboard
2. Click **New Project** — name it `party-game`, pick region `us-east-1`
3. Wait ~2 min for provisioning
4. Go to **SQL Editor** (left sidebar)
5. Paste entire contents of `supabase/schema.sql` → click **Run**
   - You should see: "Success. No rows returned" for each statement
6. Go to **Project Settings → API** (left sidebar gear icon)
7. Copy two values:
   - **Project URL** → looks like `https://abcdefgh.supabase.co`
   - **anon public** key → long JWT string starting with `eyJ...`

---

## STEP 2 — Environment (terminal in project root)

```bash
cp .env.example .env
```

Open `.env` and fill in:
```
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...your_anon_key...
```

---

## STEP 3 — Install & Build

```bash
npm install
npm run build
```

Expected output:
```
✓ built in ~8s
dist/index.html         0.5 kB
dist/assets/index-[hash].js    ~400 kB
```

If build fails, see TROUBLESHOOT section below.

---

## STEP 4 — Vercel Deploy

### Option A: GitHub (recommended)
```bash
git init
git add .
git commit -m "initial"
# Create repo on github.com, then:
git remote add origin https://github.com/YOUR_USER/party-game.git
git push -u origin main
```
Then go to https://vercel.com/new → Import repository → add env vars:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
Click Deploy.

### Option B: Vercel CLI (fastest)
```bash
npm install -g vercel
vercel
```
When prompted:
- Set up and deploy? **Y**
- Which scope? (your account)
- Link to existing project? **N**
- Project name? `party-game` (or anything)
- Directory? `.`
- Override settings? **N**

Then add env vars:
```bash
vercel env add VITE_SUPABASE_URL
# paste your URL, select all environments

vercel env add VITE_SUPABASE_ANON_KEY
# paste your key, select all environments

vercel --prod
```

---

## STEP 5 — Smoke Test (do Friday)

Open your production URL in three separate browser tabs:

**Tab 1 (Host):**
- Go to `/` → HOST → Create Session
- Note the 4-char code and host password — screenshot them
- Add 3 test players (e.g. Alice/green, Bob/blue, Carol/red)

**Tab 2 (Player):**
- Go to `/` → PLAYER → enter the code
- Claim "Alice"
- Confirm you see your color + 100 pts

**Tab 3 (Display):**
- Go to `/` → DISPLAY → enter the code
- Should show session code in large outline text
- Confirm "Alice" dot appears as claimed

**Tab 1 (Host) — continue:**
- Pre-Game tab → Start Game
- Tab 2: should show SPY badge or normal view
- Round Control → Start Act (Scavenger) → select "Jelly Bean Cache" → Start Round
- Open Submissions
- Tab 2: Submit Results → set 25 pts → Submit
- Host: Conclude Round
- Tab 3 (Display): team + individual charts should show A1R1 data point

If all 5 steps work, you're good for Saturday.

---

## TROUBLESHOOT

**`npm run build` fails with type errors:**
Most likely a TypeScript strict error. Run:
```bash
npx tsc --noEmit 2>&1 | head -40
```
Paste the first error here and we'll fix it.

**Supabase "function does not exist" error:**
You may not have run the full schema.sql. Go back to Supabase SQL Editor and re-run just the `CREATE OR REPLACE FUNCTION` blocks (bottom half of schema.sql).

**Realtime not updating:**
Check Supabase dashboard → Realtime → ensure all tables are enabled.
Go to: Database → Replication → confirm `supabase_realtime` publication includes all 6 tables.

**Players can't join / "session not found":**
Verify the code is 4 uppercase chars. Check Supabase → Table Editor → sessions table to confirm the row exists.

**Vercel 404 on /host or /display:**
Confirm `vercel.json` is in the project root and was committed/deployed.
```bash
cat vercel.json
# should show: { "rewrites": [{ "source": "/(.*)", "destination": "/" }] }
```
