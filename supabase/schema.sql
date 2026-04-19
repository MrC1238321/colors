-- ─── CHROMATIC SCHEMA v2 ────────────────────────────────────────────────────
-- Full rewrite aligned with Handbook v0.6
-- Run in Supabase SQL Editor. Safe to re-run (uses IF NOT EXISTS).

-- ─── SESSIONS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  join_code       TEXT UNIQUE NOT NULL,
  status          TEXT NOT NULL DEFAULT 'lobby'
                    CHECK (status IN ('lobby','active','ended')),
  host_token      TEXT NOT NULL,
  spy_count       INTEGER NOT NULL DEFAULT 5,
  all_spies_found BOOLEAN NOT NULL DEFAULT FALSE,
  game_ended_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── PLAYERS ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS players (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id            UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  registered_name       TEXT NOT NULL,
  display_name          TEXT NOT NULL,
  color                 TEXT NOT NULL CHECK (color IN ('red','orange','green','blue','purple')),
  is_host               BOOLEAN NOT NULL DEFAULT FALSE,
  is_spy                BOOLEAN NOT NULL DEFAULT FALSE,
  is_exposed            BOOLEAN NOT NULL DEFAULT FALSE,  -- exposed Spy (correctly accused or voluntarily revealed)
  spy_penalty_active    BOOLEAN NOT NULL DEFAULT FALSE,  -- 5% penalty in effect post-exposure
  points                INTEGER NOT NULL DEFAULT 0,
  black_points          INTEGER NOT NULL DEFAULT 0,
  bean_red              INTEGER NOT NULL DEFAULT 0,
  bean_orange           INTEGER NOT NULL DEFAULT 0,
  bean_green            INTEGER NOT NULL DEFAULT 0,
  bean_blue             INTEGER NOT NULL DEFAULT 0,
  bean_purple           INTEGER NOT NULL DEFAULT 0,
  immunity_used         BOOLEAN NOT NULL DEFAULT FALSE,  -- Blue Team: has activation been used
  point_dist_team_pct   INTEGER NOT NULL DEFAULT 50,     -- % of earned points routed to Team (0-100)
  alias_symbol_url      TEXT,                            -- Act 3 Alias Symbol image URL
  claim_token           TEXT,
  claimed_at            TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, registered_name)
);

-- ─── ACTS ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS acts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  number       INTEGER NOT NULL CHECK (number IN (1,2,3)),
  category     TEXT NOT NULL CHECK (category IN ('field_social','drinking','arts')),
  status       TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','active','completed')),
  started_at   TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, number)
);

-- ─── CYCLES (replaces "rounds") ───────────────────────────────────────────────
-- A Cycle is the period of open play between two Reconciliations.
-- Multiple Events may run concurrently within a Cycle.
CREATE TABLE IF NOT EXISTS cycles (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  act_id                 UUID NOT NULL REFERENCES acts(id) ON DELETE CASCADE,
  session_id             UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  number                 INTEGER NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'active'
                           CHECK (status IN ('active','reconciling','completed')),
  reconciliation_penalty_id TEXT,  -- ID of Penalty drawn for this Reconciliation (N1-N18)
  accusation_window_open BOOLEAN NOT NULL DEFAULT FALSE,
  started_at             TIMESTAMPTZ DEFAULT NOW(),
  completed_at           TIMESTAMPTZ,
  created_at             TIMESTAMPTZ DEFAULT NOW()
);

-- ─── CYCLE EVENTS (concurrent events within a cycle) ─────────────────────────
CREATE TABLE IF NOT EXISTS cycle_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id    UUID NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
  session_id  UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  event_id    TEXT NOT NULL,  -- references EVENT_POOLS key in constants
  event_name  TEXT NOT NULL,
  act_pool    TEXT NOT NULL CHECK (act_pool IN ('field_social','drinking','arts')),
  started_by  UUID REFERENCES players(id),
  started_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── CYCLE SUBMISSIONS ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cycle_submissions (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id           UUID NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
  player_id          UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  session_id         UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  points_delta       INTEGER NOT NULL DEFAULT 0,
  bean_red_after     INTEGER NOT NULL DEFAULT 0,
  bean_orange_after  INTEGER NOT NULL DEFAULT 0,
  bean_green_after   INTEGER NOT NULL DEFAULT 0,
  bean_blue_after    INTEGER NOT NULL DEFAULT 0,
  bean_purple_after  INTEGER NOT NULL DEFAULT 0,
  notes              TEXT,
  submitted_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cycle_id, player_id)
);

-- ─── ITEMS ────────────────────────────────────────────────────────────────────
-- Host-registered physical items (Yellow Beans + Host-designated objects).
-- Standard Beans are NOT items and do not appear here.
CREATE TABLE IF NOT EXISTS items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,          -- e.g., "Yellow Bean #1", "Iridescent Hat A"
  item_type       TEXT NOT NULL CHECK (item_type IN ('yellow_bean','host_item')),
  activated       BOOLEAN NOT NULL DEFAULT FALSE,  -- set by Host at setup
  consequence_id  TEXT,                   -- P1-P36 or N1-N18 or points subtype; null until assigned
  consequence_type TEXT CHECK (consequence_type IN ('power','points','penalty')),
  current_holder_id UUID REFERENCES players(id),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ITEM TRANSFERS ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS item_transfers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  item_id      UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  from_player  UUID REFERENCES players(id),  -- null if from Host pool
  to_player    UUID REFERENCES players(id),  -- null if to Host pool
  transfer_type TEXT NOT NULL CHECK (transfer_type IN (
    'reconciliation_trade','power_forced','contract_resolution',
    'challenge_resolution','host_pool','initial_assignment'
  )),
  transferred_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── PLAYER POWERS ────────────────────────────────────────────────────────────
-- Tracks which Powers a Player currently holds (from Items or Spy starting Power).
CREATE TABLE IF NOT EXISTS player_powers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  player_id   UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  power_id    TEXT NOT NULL,   -- P1-P36
  source_item UUID REFERENCES items(id),  -- null for Spy starting Power
  acquired_at TIMESTAMPTZ DEFAULT NOW(),
  consumed_at TIMESTAMPTZ,     -- null = still active; set when Power is used (for single-use Powers)
  consumed_in_cycle UUID REFERENCES cycles(id)
);

-- ─── CONTRACTS / CHALLENGES / WAGERS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contracts (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id        UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  cycle_id          UUID REFERENCES cycles(id),
  type              TEXT NOT NULL CHECK (type IN ('contract','challenge','wager')),
  initiator_id      UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  target_id         UUID REFERENCES players(id),   -- null for Public
  is_public         BOOLEAN NOT NULL DEFAULT FALSE,
  claim_structure   TEXT CHECK (claim_structure IN ('first_come','multi_player')),
  min_acceptors     INTEGER DEFAULT 1,
  terms             TEXT,
  win_conditions    TEXT,
  wager_outcome_type TEXT,                          -- for Wagers: what outcome is being bet on
  duration_type     TEXT CHECK (duration_type IN ('cycles','acts')),
  duration_value    INTEGER,
  cancellation_terms TEXT,
  consequences_completion TEXT,                     -- free-text Consequence spec
  consequences_breach     TEXT,
  consequences_expiry     TEXT,
  bean_amount       INTEGER DEFAULT 0,
  bean_color        TEXT CHECK (bean_color IN ('red','orange','green','blue','purple')),
  item_stake_id     UUID REFERENCES items(id),      -- Item staked (auto-transfers at resolution)
  power_stake_id    TEXT,                           -- Power ID staked (Host-mediated)
  acceptance_bonus_pts INTEGER DEFAULT 0,           -- Direct Challenges only
  bilateral         BOOLEAN NOT NULL DEFAULT FALSE,
  status            TEXT NOT NULL DEFAULT 'proposed'
                      CHECK (status IN (
                        'proposed','counter_proposed','accepted','active',
                        'completed','broken','expired','cancelled','voided'
                      )),
  converted_from_challenge_id UUID REFERENCES contracts(id),  -- if converted Challenge→Contract
  accepted_at       TIMESTAMPTZ,
  completed_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ─── CONTRACT PARTICIPANTS (for multi-party Challenges) ───────────────────────
CREATE TABLE IF NOT EXISTS contract_participants (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id  UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  player_id    UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  accepted_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ALLIANCES ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alliances (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id     UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  cycle_id       UUID NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
  player_id      UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  allied_color   TEXT NOT NULL,
  type           TEXT NOT NULL CHECK (type IN ('temporary_alliance','mercenary')),
  flat_fee_beans INTEGER DEFAULT 0,
  flat_fee_color TEXT,
  registered_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ACCUSATIONS ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS accusations (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  cycle_id     UUID REFERENCES cycles(id),
  accuser_id   UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  accused_id   UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  correct      BOOLEAN,
  resolved_at  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─── SPY REVEALS ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS spy_reveals (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  player_id   UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  reveal_type TEXT NOT NULL CHECK (reveal_type IN ('voluntary','accused')),
  revealed_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── PETITION VOTES (Spy Restoration) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS petition_votes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  cycle_id     UUID NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
  spy_id       UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  initiator_id UUID NOT NULL REFERENCES players(id),  -- who started petition (spy or other)
  voter_id     UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  vote         BOOLEAN NOT NULL,  -- true = restore, false = deny
  voted_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cycle_id, spy_id, voter_id)
);

-- ─── RECONCILIATION PENALTY LOG ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reconciliation_penalty_log (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  cycle_id     UUID NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
  penalty_id   TEXT NOT NULL,  -- N1-N18
  penalty_name TEXT NOT NULL,
  fired_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─── SCORE HISTORY ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS score_history (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  cycle_id        UUID NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
  snapshot_type   TEXT NOT NULL CHECK (snapshot_type IN ('cycle','act')),
  label           TEXT NOT NULL,
  team_red        INTEGER NOT NULL DEFAULT 0,
  team_orange     INTEGER NOT NULL DEFAULT 0,
  team_green      INTEGER NOT NULL DEFAULT 0,
  team_blue       INTEGER NOT NULL DEFAULT 0,
  team_purple     INTEGER NOT NULL DEFAULT 0,
  team_black      INTEGER NOT NULL DEFAULT 0,
  player_points   JSONB NOT NULL DEFAULT '{}',
  recorded_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─── MESSAGES (Leaderboard Message Board) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  player_id   UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  color       TEXT NOT NULL,   -- attributed by Color, not Player name
  content     TEXT NOT NULL,
  deleted     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── CHECKLIST SUBMISSIONS (Photo Proof Challenge) ───────────────────────────
CREATE TABLE IF NOT EXISTS checklist_submissions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  player_id   UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  item_id     TEXT NOT NULL,        -- checklist prompt ID (CL01-CL10+)
  photo_url   TEXT NOT NULL,        -- Supabase Storage URL
  verified    BOOLEAN DEFAULT NULL, -- null = pending, true = approved, false = rejected
  verified_by UUID REFERENCES players(id),  -- Host player who verified
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, player_id, item_id)  -- deduplication: one submission per player per item
);

-- ─── WOC SPINS (Wheel of Consequence) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS woc_spins (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id    UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  cycle_id      UUID REFERENCES cycles(id),
  player_id     UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  top3_choices  TEXT[] NOT NULL,     -- array of 3 Power IDs the player selected
  replaced_with TEXT NOT NULL,       -- Penalty ID that replaced one of the 3
  result        TEXT NOT NULL,       -- the Power or Penalty ID the wheel landed on
  result_type   TEXT NOT NULL CHECK (result_type IN ('power','penalty')),
  spun_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─── QUESTIONS POOL ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS questions (
  id           TEXT PRIMARY KEY,    -- C01, S01, P01, R01
  text         TEXT NOT NULL,
  category     TEXT NOT NULL CHECK (category IN ('connection','confidence','politics','identity')),
  is_required  BOOLEAN NOT NULL DEFAULT FALSE
);

-- ─── QUESTION SESSION LOG (tracks served/skipped per session) ─────────────────
CREATE TABLE IF NOT EXISTS question_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id),
  player_id   UUID REFERENCES players(id),  -- who was asked / answered
  answered    BOOLEAN NOT NULL DEFAULT FALSE,
  skipped     BOOLEAN NOT NULL DEFAULT FALSE,
  logged_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─── CHARADES PROMPTS ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS charades_prompts (
  id        TEXT PRIMARY KEY,    -- CH01-CH50
  text      TEXT NOT NULL,
  category  TEXT NOT NULL CHECK (category IN ('movies','actions','objects','places','people'))
);

-- ─── CHARADES SESSION LOG ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS charades_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  prompt_id   TEXT NOT NULL REFERENCES charades_prompts(id),
  used_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ENABLE REALTIME ──────────────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE cycles;
ALTER PUBLICATION supabase_realtime ADD TABLE cycle_events;
ALTER PUBLICATION supabase_realtime ADD TABLE cycle_submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE acts;
ALTER PUBLICATION supabase_realtime ADD TABLE items;
ALTER PUBLICATION supabase_realtime ADD TABLE player_powers;
ALTER PUBLICATION supabase_realtime ADD TABLE contracts;
ALTER PUBLICATION supabase_realtime ADD TABLE alliances;
ALTER PUBLICATION supabase_realtime ADD TABLE accusations;
ALTER PUBLICATION supabase_realtime ADD TABLE spy_reveals;
ALTER PUBLICATION supabase_realtime ADD TABLE petition_votes;
ALTER PUBLICATION supabase_realtime ADD TABLE reconciliation_penalty_log;
ALTER PUBLICATION supabase_realtime ADD TABLE score_history;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE checklist_submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE woc_spins;

-- ─── PERMISSIVE RLS (party use) ───────────────────────────────────────────────
DO $$
DECLARE
  t TEXT;
  tables TEXT[] := ARRAY[
    'sessions','players','acts','cycles','cycle_events','cycle_submissions',
    'items','item_transfers','player_powers','contracts','contract_participants',
    'alliances','accusations','spy_reveals','petition_votes',
    'reconciliation_penalty_log','score_history','messages',
    'checklist_submissions','woc_spins','questions','question_log',
    'charades_prompts','charades_log'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('
      DO $inner$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_policies
          WHERE tablename = %L AND policyname = %L
        ) THEN
          CREATE POLICY "open" ON %I FOR ALL USING (true) WITH CHECK (true);
        END IF;
      END $inner$;
    ', t, 'open', t);
  END LOOP;
END $$;

-- ─── SEED: QUESTIONS POOL ─────────────────────────────────────────────────────
INSERT INTO questions (id, text, category) VALUES
-- Connection & Relationships
('C01','What''s been your favorite age so far?','connection'),
('C02','What meal feels like home?','connection'),
('C03','What do you do at the beach?','connection'),
('C04','What do you watch when you can''t fall asleep?','connection'),
('C05','When do your friends come to you for advice?','connection'),
('C06','What three qualities do you admire most in a person?','connection'),
('C07','What childhood traditions still matter to you?','connection'),
('C08','What do all of your best friends have in common?','connection'),
('C09','What do all of your exes have in common?','connection'),
-- Confidence & Self-Reflection
('S01','Describe a time when something unexpectedly worked out for you.','confidence'),
('S02','What''s something that you used to feel insecure about, but don''t anymore?','confidence'),
('S03','What about your life would your childhood self be in awe of?','confidence'),
('S04','Who inspires you? In what ways are you like them?','confidence'),
('S05','Describe a situation where you said "no," and you''re really glad that you did.','confidence'),
('S06','Describe a situation where you said "yes," and you''re really glad that you did.','confidence'),
('S07','What''s something you''re proud of yourself for but haven''t celebrated?','confidence'),
('S08','When was the last time you spoke up for yourself or someone else? How did it make you feel?','confidence'),
('S09','What''s a promise you''ve made to yourself and kept?','confidence'),
('S10','Think of someone who believes in you. What would they say your strengths are?','confidence'),
-- Politics & Society
('P01','How did your upbringing shape your views on politics? How has it evolved?','politics'),
('P02','Do you hold any limiting beliefs when it comes to voting? If so, what are they?','politics'),
('P03','If you could enact one policy today, what would it be and why?','politics'),
('P04','When was the first time you voted? What got you to the voting booth?','politics'),
('P05','Have you ever had the opportunity to vote and not taken it? If so, why?','politics'),
('P06','If you could ask any political leader one question and get an honest answer, what would you ask?','politics'),
('P07','When was the last time you changed your mind about something politically? What prompted the shift?','politics'),
('P08','What''s one thing you feel uninformed about politically? What''s one step toward learning more?','politics'),
('P09','What boundaries feel important to you in conversations about politics?','politics'),
('P10','I do / don''t vote because ________.','politics'),
('P11','What do most people assume about your political views? How accurate are those assumptions?','politics'),
('P12','What do you wish people on the other side of the political spectrum understood about your POV?','politics'),
('P13','The world needs more ________, and less ________.','politics'),
('P14','How has social media influenced your political views, if at all?','politics'),
('P15','How do you want to use your platform to create change that feels authentic to you?','politics'),
('P16','What biases can you recognize in yourself regarding your current political stance?','politics'),
('P17','Where do you get most of your information on current events? How do you check its credibility?','politics'),
('P18','Is there a political view you hold that you feel too afraid to admit publicly?','politics'),
('P19','What''s one thing you know about civic participation today that you didn''t a few years ago?','politics'),
('P20','How would you describe the importance of civic engagement to your younger self?','politics'),
('P21','Was there a moment recently that drastically shaped your perspective on the world?','politics'),
('P22','Do you have open conversations with people who hold differing views? Why or why not?','politics'),
('P23','When did you last think "I don''t have enough information on this to form an opinion yet"?','politics'),
-- Race, Privilege & Identity
('R01','What privileges do you think I have? Explain.','identity'),
('R02','What stereotypes do you think have been made about you, if any?','identity'),
('R03','Write down your biggest fear entering a conversation about race. Compare.','identity'),
('R04','In your day-to-day life, how often do you think about the color of your own skin? Why?','identity'),
('R05','What qualities do you associate with a good listener?','identity'),
('R06','Has your family ever said something you deeply disagreed with about race? How did you respond?','identity'),
('R07','How do you feel about cancel culture in relation to race/racism? How does it help? How does it hurt?','identity'),
('R08','On a scale of 1–10, how would you rate your knowledge of systemic racism and its history? What would move you one point higher?','identity'),
('R09','When was the last time you had a shift in perspective on race? How did that happen?','identity'),
('R10','What''s an unpopular opinion you hold on race/racism that you feel too afraid to voice?','identity'),
('R11','What did the people who raised you teach you about race — directly or indirectly?','identity'),
('R12','What have you always wondered but felt too afraid to ask about race/racism?','identity'),
('R13','Have you ever experienced racism in your friend group? Did you call it out? Why or why not?','identity'),
('R14','What was your first memory of realizing that race existed?','identity'),
('R15','Have you ever created distance from someone you love because of a disconnect on race/racism?','identity'),
('R16','What did you grow up believing "beautiful" looked like? Where did that come from? How has it evolved?','identity'),
('R17','What do you feel when you hear "Black Lives Matter"? "All Lives Matter"?','identity'),
('R18','What has been your personal experience with police? How safe do you feel when pulled over?','identity'),
('R19','Have you ever been called out for saying something insensitive about race? Did it change you?','identity'),
('R20','How do you define "privilege"? Articulate what privileges you think you have.','identity'),
('R21','How can you be a better listener to things you don''t understand?','identity'),
('R22','What do you hope future generations understand about race? What role do you play?','identity'),
('R23','How can you use your privilege toward positive change?','identity'),
('R24','Write down one lesson a recent conversation about this topic taught you. Compare.','identity'),
('R25','How comfortable did you feel in this conversation on a scale of 1–10? Explain.','identity'),
('R26','What question felt the most uncomfortable to answer? Why do you think that is?','identity'),
('R27','What did this conversation teach you about yourself?','identity')
ON CONFLICT (id) DO NOTHING;

-- ─── SEED: CHARADES PROMPTS ───────────────────────────────────────────────────
INSERT INTO charades_prompts (id, text, category) VALUES
('CH01','Titanic','movies'),('CH02','The Lion King','movies'),('CH03','Jurassic Park','movies'),
('CH04','Home Alone','movies'),('CH05','The Matrix','movies'),('CH06','Shrek','movies'),
('CH07','Finding Nemo','movies'),('CH08','The Dark Knight','movies'),('CH09','Forrest Gump','movies'),
('CH10','Inception','movies'),
('CH11','Swimming','actions'),('CH12','Brushing teeth','actions'),('CH13','Taking a selfie','actions'),
('CH14','Parallel parking','actions'),('CH15','Making a sandwich','actions'),('CH16','Falling asleep','actions'),
('CH17','Playing guitar','actions'),('CH18','Doing laundry','actions'),('CH19','Sneaking around','actions'),
('CH20','Weightlifting','actions'),
('CH21','Umbrella','objects'),('CH22','Blender','objects'),('CH23','Fire hydrant','objects'),
('CH24','Hammock','objects'),('CH25','Telescope','objects'),('CH26','Trampoline','objects'),
('CH27','Stapler','objects'),('CH28','Traffic cone','objects'),('CH29','Watering can','objects'),
('CH30','Snow globe','objects'),
('CH31','Airport','places'),('CH32','Laundromat','places'),('CH33','Rooftop','places'),
('CH34','Aquarium','places'),('CH35','Corn maze','places'),('CH36','Hospital waiting room','places'),
('CH37','Drive-through','places'),('CH38','Haunted house','places'),('CH39','Library','places'),
('CH40','Farmers market','places'),
('CH41','Sherlock Holmes','people'),('CH42','Cleopatra','people'),('CH43','SpongeBob SquarePants','people'),
('CH44','Abraham Lincoln','people'),('CH45','Darth Vader','people'),('CH46','Frida Kahlo','people'),
('CH47','James Bond','people'),('CH48','Marie Curie','people'),('CH49','The Grinch','people'),
('CH50','Leonardo da Vinci','people')
ON CONFLICT (id) DO NOTHING;
