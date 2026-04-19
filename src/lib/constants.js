// ─── TEAM CONFIGURATION ───────────────────────────────────────────────────────
export const COLORS = {
  red:    { label: 'Red',    hex: '#ff2244', players: 1 },
  orange: { label: 'Orange', hex: '#ff8800', players: 1 },
  green:  { label: 'Green',  hex: '#00ff88', players: 6 },
  blue:   { label: 'Blue',   hex: '#2299ff', players: 4 },
  purple: { label: 'Purple', hex: '#cc44ff', players: 3 },
  black:  { label: 'Spies',  hex: '#c0c0c0', players: null },
}
// Yellow: Item color only — no Team, no point value
export const YELLOW_HEX = '#ffd600'

export const PLAYER_COLORS = ['red', 'orange', 'green', 'blue', 'purple']
export const WILDCARD_COLORS = ['red', 'orange']

// ─── BEAN VALUES (Standard Beans only — Yellow has no point value) ────────────
export const BEAN_VALUES = {
  red:    7,
  orange: 7,
  purple: 5,
  blue:   4,
  green:  3,
}
export const STANDARD_BEAN_COLORS = ['red', 'orange', 'green', 'blue', 'purple']

// Team-color bean addition per player at game start
export const TEAM_BEAN_ADDITION = {
  green:  { color: 'green',  count: 2 },
  blue:   { color: 'blue',   count: 3 },
  purple: { color: 'purple', count: 4 },
  red:    { color: 'red',    count: 6 },
  orange: { color: 'orange', count: 6 },
}

// Universal starting mix (10 standard beans per player)
export const STARTING_BEANS = { red: 1, orange: 1, green: 3, blue: 3, purple: 2 }
export const STARTING_POINTS = 0  // All players start at 0; starting value = bean conversion

// ─── SPY CONFIG ───────────────────────────────────────────────────────────────
export const SPY_RATIO = 0.33
export const SPY_BONUS_MULTIPLIER = 1.05   // 5% bonus while undiscovered
export const SPY_PENALTY_MULTIPLIER = 0.95 // 5% penalty after exposure
export const SPY_TOP3_BONUS_BLACK = 50     // Black pts bonus for Spy finishing in Individual Top 3
export const SPY_DOUBLE_AGENT_BONUS = 50   // Black pts for Double Agent passive trigger
export const SPY_VERBAL_REVEAL_BONUS = 5   // Pts for intercepting a verbal Spy reveal
export const RESTORATIVE_ACTION_THRESHOLD = 150  // pts in one Cycle to reverse Spy penalty
export const ACCUSATION_WINDOW_SECONDS = 300     // 5 minutes

// ─── SCORING ──────────────────────────────────────────────────────────────────
export const INTERCOLOR_BONUS = 25   // default Intercolor interaction bonus
export const CORRECT_ACCUSATION_BONUS = 100
export const WRONG_ACCUSATION_PENALTY = 25
export const SUPERLATIVE_BONUS = 50
export const POINT_DIST_DEFAULT_TEAM_PCT = 50  // default % of earned pts routed to Team

// ─── ACT CATEGORIES ───────────────────────────────────────────────────────────
export const ACT_CATEGORIES = [
  { id: 'field_social', label: 'Field & Social', emoji: '🌿', actNumber: 1 },
  { id: 'drinking',     label: 'Drinking Games', emoji: '🍺', actNumber: 2 },
  { id: 'arts',         label: 'Arts & Crafts',  emoji: '🎨', actNumber: 3 },
]

// ─── POWERS POOL P1–P36 ───────────────────────────────────────────────────────
export const POWERS = [
  { id: 'P1',  name: "Fool's Veto",
    effect: 'Once per Round: anonymously void one active Contract, Challenge, or Wager proposal in PROPOSED or COUNTER-PROPOSED state. No Consequences triggered. Both parties notified; holder anonymous. Locks both parties out of Deals for 5 minutes.',
    activation: 'Immediate; once per Round', singleUse: false, usesPerAct: 1 },
  { id: 'P2',  name: 'Shield',
    effect: 'Block one incoming Consequence of any type. Once per Act. POWER STACKING: Blue Player + Shield = invulnerable to all Consequences once per Cycle. Does not block Reconciliation Penalties.',
    activation: 'Immediate on incoming Consequence', singleUse: false, usesPerAct: 1 },
  { id: 'P3',  name: 'Show Me Your Beans!',
    effect: 'View any one Player\'s current Bean count by color in-app. Must say "Show Me Your Beans!" aloud in a commanding way before designating target.',
    activation: 'Immediate on vocal declaration', singleUse: false, usesPerAct: null },
  { id: 'P4',  name: 'Reversal',
    effect: 'Redirect one incoming Penalty Consequence back to its source. Once per Act.',
    activation: 'Must invoke at moment of Penalty', singleUse: false, usesPerAct: 1 },
  { id: 'P5',  name: 'Double Dip',
    effect: 'Bean conversions earn 2× Points at next Reconciliation. One-time. POWER STACKING: + Bean Doubler (P11) = 4× for designated color.',
    activation: 'Automatic at next Reconciliation', singleUse: true },
  { id: 'P6',  name: 'Team Bean Tap',
    effect: 'Receive 1 Bean of your color choice from each member of one designated Team. Targets cannot refuse. One-time.',
    activation: 'Immediate on activation', singleUse: true },
  { id: 'P7',  name: 'Skim',
    effect: 'At end of Reconciliation: half of one designated Player\'s Cycle-earned Points transfer to you; they receive the other half. One-time.',
    activation: 'Applied at Reconciliation', singleUse: true },
  { id: 'P8',  name: 'Detach',
    effect: 'Exit one Active Contract without triggering Breach Consequences. One-time.',
    activation: 'Immediate on activation', singleUse: true },
  { id: 'P9',  name: 'Slow Down',
    effect: 'Target Player must physically move in slow-motion for the entire current Event. Once per Act.',
    activation: 'Immediate; lasts current Event', singleUse: false, usesPerAct: 1 },
  { id: 'P10', name: 'Iron Will',
    effect: 'Your Contracts cannot be voided, suspended, or disrupted externally for the current Cycle. Once per Act.',
    activation: 'Declared at Cycle start', singleUse: false, usesPerAct: 1 },
  { id: 'P11', name: 'Bean Doubler',
    effect: 'Designate one Bean color: all beans of that color you receive this Cycle convert at 2×. POWER STACKING: + Double Dip (P5) = 4×.',
    activation: 'Declared before Cycle Active', singleUse: false, usesPerCycle: 1 },
  { id: 'P12', name: 'Color Mimic',
    effect: 'Use any other Team\'s Power once as if you were a member. Once per Team Power per Act.',
    activation: 'Immediate on activation', singleUse: false },
  { id: 'P13', name: 'Item Mimic',
    effect: 'Copy any one Player\'s active Item-granted Power for the current Cycle. Cannot duplicate a Power you already hold.',
    activation: 'Declared at Cycle start', singleUse: false, usesPerCycle: 1 },
  { id: 'P14', name: 'Cool Off',
    effect: 'Nullify one Wildcard\'s registered Alliance this Cycle. Wildcard keeps 0.5× multiplier but points don\'t route to Alliance Team.',
    activation: 'Immediate on activation', singleUse: false, usesPerCycle: 1 },
  { id: 'P15', name: 'Deal Echo',
    effect: 'You earn 2× whatever Points you agree to in any Deal/Contract this Cycle. Once per Cycle.',
    activation: 'At Deal/Contract acceptance', singleUse: false, usesPerCycle: 1 },
  { id: 'P16', name: 'Dimonochromaticize',
    effect: 'End of Game (before other EOG Consequences): designate any Player not in Individual Top 3. They remove all beans of their highest-quantity color. You receive half the conversion value as Points.',
    activation: 'End of Game; fires before other EOG Consequences', singleUse: true },
  { id: 'P17', name: 'Blind Thief',
    effect: 'Steal one Bean from any designated Player. Color is random for both — neither can look in advance. Exempt from Reconciliation-only trade rule. Once per Cycle.',
    activation: 'Immediate; once per Cycle', singleUse: false, usesPerCycle: 1 },
  { id: 'P18', name: 'Show Yourself',
    effect: 'Force one designated Player to publicly announce their Individual Point total aloud. Power-holder must also say "Show Yourself" aloud. Once per Act.',
    activation: 'Immediate on vocal declaration; once per Act', singleUse: false, usesPerAct: 1 },
  { id: 'P19', name: 'Tag',
    effect: 'Transfer one Penalty Consequence from one of your Items to any one Player immediately. The Item returns to Host pool for WoC reassignment. Single-use.',
    activation: 'Immediate; Item returns to Host pool', singleUse: true },
  { id: 'P20', name: 'Leech',
    effect: 'At Reconciliation: 20% of one designated Player\'s Cycle-earned Bean conversion Points redirect to you. Once per Act.',
    activation: 'Applied at Reconciliation; once per Act', singleUse: false, usesPerAct: 1 },
  { id: 'P21', name: 'Backpack',
    effect: 'Carry one additional Item Power beyond the standard Stack limit (3 instead of 2). If lost, oldest overflow Power returns to Host pool. App shows Backpack icon. Leaderboard shows Backpack holder and stored Items (not Powers).',
    activation: 'Continuous while in possession', singleUse: false },
  { id: 'P22', name: 'Penance Stare',
    effect: 'Maintain unbroken eye contact with one designated Player for 5 seconds (witnessed). Success: +10 pts for you, -10 pts for them. Continuous; no limit.',
    activation: 'Immediate; requires witness; continuous', singleUse: false },
  { id: 'P23', name: 'Sup?',
    effect: 'If any Player clearly reciprocates your deliberate "Sup" nod, you earn +5 pts and they lose 5 pts. Continuous; no limit.',
    activation: 'Immediate on reciprocation; continuous', singleUse: false },
  { id: 'P24', name: 'Screen Peek',
    effect: 'View Spy designation status of any one Player in-app. Cannot chain directly to an immediate Accusation. Once per Act.',
    activation: 'Immediate; cannot chain to Accusation; once per Act', singleUse: false, usesPerAct: 1 },
  { id: 'P25', name: 'Gloves',
    effect: 'Add or subtract 5 pts from any Player when you touch them. Declare effect before touching. Continuous. POWER STACKING: + Powerful Handshake (P30) = effect doubled.',
    activation: 'Immediate on contact; declare before; continuous', singleUse: false },
  { id: 'P26', name: 'Ring',
    effect: 'Force any one Player to complete a Task or mini-game with you. Terms set like a Deal/Contract but acceptance is mandatory. Once per Act.',
    activation: 'Immediate; once per Act', singleUse: false, usesPerAct: 1 },
  { id: 'P27', name: 'Teleport',
    effect: 'Switch physical locations and contractual obligations with any one Player. Liability transfers fully to the new holder. Once per Act.',
    activation: 'Immediate; once per Act', singleUse: false, usesPerAct: 1 },
  { id: 'P28', name: 'Tactical Vest',
    effect: 'Store up to one additional Item per Player beyond the Stack limit. Consequences attributed to original holder, not Vest holder. App shows Vest icon. Leaderboard shows both Vest holder and original attributed Players.',
    activation: 'Continuous while in possession; storage only', singleUse: false },
  { id: 'P29', name: 'Combat Boots',
    effect: 'Points earned during competitive Tasks, Events, and Challenges increased by 50%. Individual Points only. Continuous.',
    activation: 'Continuous while in possession', singleUse: false },
  { id: 'P30', name: 'Powerful Handshake',
    effect: 'Add or subtract 5 pts from any Player when you shake hands or embrace. Declare effect before interaction. Continuous. POWER STACKING: + Gloves (P25) = effect doubled.',
    activation: 'Immediate on interaction; declare before; continuous', singleUse: false },
  { id: 'P31', name: 'Telepathy',
    effect: 'Persistent Team-wide Power. Wrong Accusations filed against you earn you and your Team a Point Bonus. Incorrect Accusations you file trigger an additional Penalty. Both effects apply to your whole Team while held.',
    activation: 'Continuous while in possession; Team-wide', singleUse: false },
  { id: 'P32', name: 'Detect',
    effect: 'App alerts you once if a Spy is engaged in any of your active Tasks/Contracts/Challenges at activation. Single-use.',
    activation: 'Immediate on activation; single-use', singleUse: true },
  { id: 'P33', name: 'Bang',
    effect: 'Initiate a 1v1 Duel: both Players at confirmed distance, countdown begins, first to photograph the other and upload to Leaderboard wins. Terms registered as Deal/Contract before start.',
    activation: 'Active on Deal/Contract registration', singleUse: false },
  { id: 'P34', name: 'Check-in',
    effect: 'If any Player answers your exact phrase "How are you doing?" you earn +5 pts. Continuous; unlimited.',
    activation: 'Immediate on verbal response; continuous', singleUse: false },
  { id: 'P35', name: 'Captain Planet',
    effect: 'All Intercolor Bonuses earned by you and cooperating Players are 2× for one Cycle, Challenge, or Event. Once per Act.',
    activation: 'Declared before Cycle/Challenge/Event; once per Act', singleUse: false, usesPerAct: 1 },
  { id: 'P36', name: 'Ransack',
    effect: 'Designate one Item held by any Player. It enters a public Contested state for the Cycle. Any Player may claim it via Host-designated mini-game before Reconciliation. Unclaimed: returns to original holder. Once per game.',
    activation: 'Immediate; publicly visible; once per game', singleUse: true },
]

// ─── PENALTIES POOL N1–N18 ────────────────────────────────────────────────────
export const PENALTIES = [
  { id: 'N1',  name: 'Bean Drain',
    effect: 'Lose all beans of your current lowest-quantity color. Host adjudicates ties.', activation: 'Immediate' },
  { id: 'N2',  name: 'Point Split',
    effect: 'Your earned Points this Cycle are halved at Reconciliation.', activation: 'Applied at Reconciliation' },
  { id: 'N3',  name: 'Silence',
    effect: 'Cannot communicate verbally during one current Event. Host adjudicates violations. Non-compliance triggers automatic Penalty for Color/Team.', activation: 'Immediate; current Event' },
  { id: 'N4',  name: 'Point Drain',
    effect: 'Immediately subtract 10% of your current Individual Point total.', activation: 'Immediate' },
  { id: 'N5',  name: 'Team Point Drain',
    effect: 'Subtract 10% of your current Team Aggregate at next Reconciliation.', activation: 'Delayed; next Reconciliation' },
  { id: 'N6',  name: 'Exposed',
    effect: 'Your current Bean count by color is publicly displayed on the Leaderboard for one full Cycle.', activation: 'Immediate; lasts one Cycle' },
  { id: 'N7',  name: 'Power Block',
    effect: 'Your Team Power is disabled for the current Cycle.', activation: 'Immediate; current Cycle' },
  { id: 'N8',  name: 'Bean Lock',
    effect: 'You cannot trade, transfer, or wager Beans this Cycle. Power-forced transfers (P17, P25, P30) are exempt.', activation: 'Immediate; current Cycle' },
  { id: 'N9',  name: 'Team Setback',
    effect: 'Your Team suffers a 25% loss in total Earned Points at the next Reconciliation.', activation: 'Delayed; next Reconciliation' },
  { id: 'N10', name: 'Cascade',
    effect: 'One of your Active Contracts immediately transitions to Expired, triggering expiry Consequences. You select which if multiple active.', activation: 'Immediate' },
  { id: 'N11', name: 'Static',
    effect: 'Your Bean values are each reduced by 1 pt/bean at your next Reconciliation. (e.g., Green converts at 2 instead of 3.)', activation: 'Applied at next Reconciliation' },
  { id: 'N12', name: 'Fumble',
    effect: 'All Beans you acquire this Cycle from any source are immediately passed to a randomly selected other Player upon receipt.', activation: 'Immediate; persists for current Cycle' },
  { id: 'N13', name: 'Debt',
    effect: 'At next Reconciliation, your Cycle-earned Points are credited to a randomly selected other Player instead of your own score.', activation: 'Applied at next Reconciliation' },
  { id: 'N14', name: 'Marked',
    effect: 'You cannot earn Points from any Contract, Challenge, or Wager resolution this Cycle. Bean conversions unaffected.', activation: 'Immediate; current Cycle' },
  { id: 'N15', name: 'Glass Jaw',
    effect: 'The next Power activated against you this Cycle has double its stated effect.', activation: 'Immediate; expires after first Power targeting you resolves' },
  { id: 'N16', name: 'Dead Weight',
    effect: 'Your individual Point contributions do not count toward your Team Aggregate for two consecutive Cycles. Personal score unaffected.', activation: 'Immediate; lasts two Cycles' },
  { id: 'N17', name: 'Shake Down',
    effect: 'Your highest-value held Item is immediately surrendered to Host pool and enters next WoC spin. If no Items beyond Beans: Bean Forfeit triggers instead (all beans of highest-quantity color).', activation: 'Immediate; Item enters WoC' },
  { id: 'N18', name: 'Purge Bell',
    effect: 'All active PROPOSED/COUNTER-PROPOSED Deal/Contract proposals suspended for next Cycle. New Challenge acceptances also frozen that Cycle. All affected Players drink. Suspended Cycles do not count against Contract Duration.',
    activation: 'Applied at Reconciliation; affects next Cycle' },
]

// ─── EVENT POOLS ─────────────────────────────────────────────────────────────
export const EVENT_POOLS = {
  field_social: [
    { id: 'fs_01', name: 'Jelly Bean Hunt', tags: [],
      description: 'Jelly Beans scattered individually around the venue. Players search and claim. Beans added to inventory at Reconciliation.' },
    { id: 'fs_02', name: 'I Spy...', tags: ['yellow'],
      description: 'Host pre-registered Items hidden among miscellaneous decoys. Players select one object. Reconciliation determines: registered Item (kept, Consequence assigned at Act 1 close) or decoy (nothing). Unfound Items enter WoC pool.' },
    { id: 'fs_03', name: 'Photo Proof Challenge', tags: ['intercolor'],
      description: 'Players complete a Checklist of photo prompts — Individual, Team, and cross-Team tasks. [INTERCOLOR] prompts require at least one Player from another Team. Binary pass/fail per prompt. Required prompts trigger Penalty if not submitted.' },
    { id: 'fs_04', name: 'Follow the Yellow Brick Road', tags: ['intercolor'],
      description: 'Host-laid clue chain leading to a final location. Solo completion = choice of any unassigned Item. Intercolor collaboration requires Deal/Contract among collaborators. Collaborative reward split per Deal terms.' },
    { id: 'fs_05', name: 'Dead Drop', tags: ['deal'],
      description: 'A Player hides a registered Item and sets a secret Deal/Contract with a designated target. If target finds Item before Reconciliation, Deal pays out. Item must be registered in-app before hiding.' },
    { id: 'fs_06', name: 'Charades', tags: ['intercolor'],
      description: 'Standard Charades. Teams face off: one Player acts, Team guesses. Points per correct guess. Cross-Team pairs may opt in for Intercolor Bonus. Prompts from Charades Pool (50 prompts, 5 categories).' },
    { id: 'fs_07', name: 'Penance', tags: ['intercolor', 'wager'],
      description: '5-second unbroken stare-down between two Players. First to break loses 10 pts; other earns 10 pts. Must be witnessed. Bystanders may register Wagers before it begins.' },
    { id: 'fs_08', name: "We're Not Really Strangers", tags: ['intercolor'],
      description: 'Participants answer questions from the Questions Pool in-app (private) or aloud (group). Points per answered question. Any question can be skipped. Questions served randomly; filterable by category.' },
    { id: 'fs_09', name: 'Iridescent Hat Hunt', tags: ['yellow'],
      description: 'Multiple iridescent hats distributed around venue. Only one visibly marked hat is active. Player wearing the active hat at Reconciliation earns a Yellow-equivalent Item for that Cycle. Hot-potato dynamic.' },
    { id: 'fs_10', name: 'Bouncy / Ping Pong Ball Relay', tags: [],
      description: 'Players define their own relay or accuracy challenge using bouncy/ping pong balls. May also be listed as a public Challenge on the Bounty Board.' },
    { id: 'fs_11', name: 'Card Games', tags: [],
      description: 'Initiating Player logs participants and game format in-app. Victories logged as they occur so Points distribute appropriately. Also available as a general Challenge on the Bounty Board.' },
  ],
  drinking: [
    { id: 'dg_01', name: 'Flip the Spectrum', tags: ['wager'],
      description: 'Relay flip cup tournament. Host brackets Teams. Winning Team earns pts per member; losing Team drinks. Wager-eligible: bracket outcome.' },
    { id: 'dg_02', name: 'Beer Pong', tags: ['wager'],
      description: 'Standard beer pong. On selection, Players may activate Color Siege Mode: cups are color-coded; sinking earns pts for the shooter\'s Team, final cup earns a bonus. House Rules apply.' },
    { id: 'dg_03', name: '1v1 Challenge', tags: ['deal', 'wager'],
      description: 'Two Players or Teams register a direct challenge via Deal/Contract. Requires a third Player as registered Referee. HORSE Mode available: drink-for-drink mirroring beginning with initiator until one forfeits. Winner earns pts; loser drinks.' },
    { id: 'dg_04', name: 'Taste the Rainbow', tags: ['wager'],
      description: 'Communal waterfall starting from smallest Team, cascading through increasing Team size. Last Player to stop earns bonus pts. Wager-eligible: who lasts longest.' },
    { id: 'dg_05', name: 'Most Likely To', tags: ['vote', 'wager'],
      description: 'Host reads a prompt. Anonymous in-app vote. Plurality recipient drinks AND earns bonus pts. Wildcards cast two votes.' },
    { id: 'dg_06', name: 'Sticky Challenge', tags: [],
      description: 'Players must use sticky hands/feet resources to complete any active Event, Challenge, or Task during this Cycle. May be applied to any concurrent Event in progress.' },
    { id: 'dg_07', name: 'Wheel of Consequence', tags: ['woc'],
      description: 'Any Player triggers a WoC spin as a formal Act 2 Event. Spinning Player selects Top 3 choices from available Powers. One is randomly removed and replaced with a random Penalty. Wheel spins. Result auto-assigned. Acceptance mandatory.' },
  ],
  arts: [
    { id: 'ac_01', name: 'Speed Sculpture', tags: ['wager'],
      description: '3 minutes, one Host-assigned prompt word, modeling clay. Each Team nominates one entry. Host judges. Wager-eligible: who wins.' },
    { id: 'ac_02', name: 'Team Mural', tags: [],
      description: 'Sequential blind contributions to a shared canvas. Group opt-in vote at Event start determines judging format. Contributions may not be seen by others until their turn is complete.' },
    { id: 'ac_03', name: 'Alias Symbol', tags: [],
      description: 'Each Player chooses: Personal Symbol or Team/Color Symbol (collaborative, opt-in). Points for participation and creativity. Final Act only.' },
    { id: 'ac_04', name: 'Balloon Sculpture', tags: [],
      description: 'Each sculptor receives ~15 balloons. Prompt is Host-assigned or Player\'s choice. Group opt-in vote determines judging format. Top piece: +100 pts for creator; assisting Team members earn +25 pts each.' },
    { id: 'ac_05', name: 'Chalk Zone', tags: ['intercolor', 'deal'],
      description: 'Players claim an outdoor/sidewalk section and create their Color\'s territory in chalk. Scope, boundaries, and collaborative arrangements defined via Deal/Contract. Fully Player-driven.' },
    { id: 'ac_06', name: 'Party Hat Decoration', tags: ['vote'],
      description: 'Players decorate provided colored party hats (no iridescent). In-app vote judges creativity. Points only; no Consequences.' },
    { id: 'ac_07', name: 'Group Collaborative Capstone', tags: [],
      description: 'All Players must make at least one visible contribution to a single shared work. Medium and subject decided collectively at Event start.' },
    { id: 'ac_08', name: 'Flower Construction', tags: [],
      description: 'Participants select and build one pre-packaged mechanical flower kit. Completion = points. No Consequences — purely for fun.' },
  ],
}

// ─── BOUNTY BOARD ALWAYS-AVAILABLE MINI-GAMES ────────────────────────────────
export const BOUNTY_BOARD_GAMES = [
  { id: 'bb_01', name: 'Rock Paper Scissors', description: 'Standard RPS, best of 3. Set stakes via Deal/Contract before starting.' },
  { id: 'bb_02', name: 'Truth or Dare', description: 'Player issues Truth question or Dare. Terms set like a Deal/Contract.' },
  { id: 'bb_03', name: "We're Not Really Strangers", description: 'Public or group opt-in Questions Pool session. Also in Act 1 pool.' },
  { id: 'bb_04', name: 'Bouncy Ball Relay', description: 'Player-defined constraints. Also in Act 1 pool.' },
  { id: 'bb_05', name: 'Card Games', description: 'Open format with cohesive point logging. Also in Act 1 pool.' },
  { id: 'bb_06', name: 'Bang Duel', description: 'Two Players at confirmed distance. First to photograph and upload wins. Requires Deal/Contract before start. Triggered via P33 Bang or as standalone Challenge.' },
  { id: 'bb_07', name: 'High Stakes RPS', description: 'Players ante Beans before each match. Winner takes pot.' },
]

// ─── CHECKLIST PROMPTS ────────────────────────────────────────────────────────
export const CHECKLIST_PROMPTS = [
  { id: 'CL01', text: 'Party Photo: all Players must be included.', required: true, intercolor: true },
  { id: 'CL02', text: 'Team Photo: must include all members of your Team.', required: true, intercolor: false },
  { id: 'CL03', text: 'Selfie with at least one member of each other Team (4 separate photos; Red/Orange may fulfill each other).', required: false, intercolor: true },
  { id: 'CL04', text: 'Guess Who: take a picture of someone at maximum zoom or very close up. Used later in the Guess Who? Voting Game.', required: false, intercolor: true },
  { id: 'CL05', text: 'Nice Face!: capture a candid (unflattering) photo of someone. Must have their consent before uploading.', required: false, intercolor: true },
  { id: 'CL06', text: 'Laughter: capture someone or Players mid-laughter.', required: false, intercolor: true },
  { id: 'CL07', text: 'Gotcha!: capture a Spy being discovered. +Points per unique Spy discovered (no duplicate submissions of the same Spy).', required: false, intercolor: false },
  { id: 'CL08', text: 'Challenge!: upload a picture of any Public or Personal Challenge in action. +5 Individual Points per unique Challenge uploaded.', required: false, intercolor: false },
  { id: 'CL09', text: 'Action!: upload a picture of any Event in action. +5 Individual Points per unique Event uploaded.', required: false, intercolor: false },
  { id: 'CL10', text: "Thanks for coming!: upload a selfie of yourself leaving the party.", required: true, intercolor: false },
]

// ─── ALLIANCE TYPES ──────────────────────────────────────────────────────────
export const ALLIANCE_TYPES = [
  { id: 'temporary_alliance', label: 'Temporary Alliance',
    description: 'Points route to own Color, Individual, and Allied Team simultaneously (carbon copy, post 0.5× multiplier).' },
  { id: 'mercenary', label: 'Mercenary Hire',
    description: 'Team hires Wildcard for a flat Bean fee. Same triple-routing applies.' },
]

// ─── GAME STATUS ENUMS ────────────────────────────────────────────────────────
export const SESSION_STATUS  = { LOBBY: 'lobby', ACTIVE: 'active', ENDED: 'ended' }
export const ACT_STATUS      = { PENDING: 'pending', ACTIVE: 'active', COMPLETED: 'completed' }
export const CYCLE_STATUS    = { ACTIVE: 'active', RECONCILING: 'reconciling', COMPLETED: 'completed' }
export const CONTRACT_STATUS = {
  PROPOSED: 'proposed', COUNTER_PROPOSED: 'counter_proposed',
  ACCEPTED: 'accepted', ACTIVE: 'active',
  COMPLETED: 'completed', BROKEN: 'broken', EXPIRED: 'expired',
  CANCELLED: 'cancelled', VOIDED: 'voided',
}
export const CONTRACT_TYPES  = { CONTRACT: 'contract', CHALLENGE: 'challenge', WAGER: 'wager' }
