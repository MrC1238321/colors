import {
  BEAN_VALUES, STANDARD_BEAN_COLORS, STARTING_BEANS, STARTING_POINTS,
  TEAM_BEAN_ADDITION, SPY_RATIO, SPY_BONUS_MULTIPLIER, SPY_PENALTY_MULTIPLIER,
  SPY_TOP3_BONUS_BLACK, CORRECT_ACCUSATION_BONUS, WRONG_ACCUSATION_PENALTY,
  POINT_DIST_DEFAULT_TEAM_PCT, INTERCOLOR_BONUS, PENALTIES, POWERS,
  RESTORATIVE_ACTION_THRESHOLD, COLORS,
} from './constants'

// ─── SPY ASSIGNMENT ───────────────────────────────────────────────────────────
export function calcSpyCount(playerCount) {
  return Math.round(playerCount * SPY_RATIO)
}

export function assignSpies(players) {
  const eligible = players.filter(p => !p.is_host)
  const count    = calcSpyCount(eligible.length)
  const shuffled = [...eligible].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count).map(p => p.id)
}

// Draw a random starting Power ID for each Spy
export function assignSpyStartingPowers(spyIds) {
  const pool    = POWERS.map(p => p.id)
  const result  = {}
  spyIds.forEach(id => {
    const idx   = Math.floor(Math.random() * pool.length)
    result[id]  = pool[idx]
    // Don't remove from pool — multiple Spies can hold the same Power type
  })
  return result
}

// ─── STARTING INVENTORY ───────────────────────────────────────────────────────
export function buildStartingBeans(color) {
  const base     = { ...STARTING_BEANS }
  const addition = TEAM_BEAN_ADDITION[color]
  if (addition) base[addition.color] = (base[addition.color] || 0) + addition.count
  return base
}

export function calcStartingPoints(beans) {
  // Starting points = value of starting bean collection
  return Object.entries(beans).reduce((total, [color, count]) => {
    return total + (count || 0) * (BEAN_VALUES[color] || 0)
  }, 0)
}

// ─── BEAN MATH ────────────────────────────────────────────────────────────────
export function calcBeanValue(beans) {
  return Object.entries(beans).reduce((total, [color, count]) => {
    return total + (count || 0) * (BEAN_VALUES[color] || 0)
  }, 0)
}

export function beanDelta(before, after) {
  const delta = {}
  const allColors = new Set([...Object.keys(before), ...Object.keys(after)])
  allColors.forEach(c => { delta[c] = (after[c] || 0) - (before[c] || 0) })
  return delta
}

// Points earned from bean delta (positive gains only; spends don't cost points)
export function pointsFromDelta(delta) {
  return Object.entries(delta).reduce((sum, [color, change]) => {
    if (change > 0) return sum + change * (BEAN_VALUES[color] || 0)
    return sum
  }, 0)
}

// ─── SPY MODIFIER ─────────────────────────────────────────────────────────────
export function applySpyModifier(rawPoints, player) {
  if (!player.is_spy) return rawPoints
  if (player.spy_penalty_active) {
    return Math.floor(rawPoints * SPY_PENALTY_MULTIPLIER)
  }
  return Math.floor(rawPoints * SPY_BONUS_MULTIPLIER)
}

// At Reconciliation, check if exposed Spy has hit restoration threshold
export function checkRestorativeAction(player, cyclePointsEarned) {
  if (!player.is_spy || !player.spy_penalty_active) return false
  return cyclePointsEarned >= RESTORATIVE_ACTION_THRESHOLD
}

// ─── POINT DISTRIBUTION ───────────────────────────────────────────────────────
// Split earned Individual points between Individual score and Team aggregate
// teamPct: 0-100 (percent routed to Team)
// On odd numbers: round in Team's favor
export function splitPoints(earnedPts, teamPct = POINT_DIST_DEFAULT_TEAM_PCT) {
  const teamShare       = Math.ceil(earnedPts * teamPct / 100)
  const individualShare = earnedPts - teamShare
  return { teamShare, individualShare }
}

// ─── CYCLE SCORING ────────────────────────────────────────────────────────────
export function processCycleSubmission(player, submission) {
  const beansBefore = {
    red:    player.bean_red    || 0,
    orange: player.bean_orange || 0,
    green:  player.bean_green  || 0,
    blue:   player.bean_blue   || 0,
    purple: player.bean_purple || 0,
  }
  const beansAfter = {
    red:    submission.bean_red_after    || 0,
    orange: submission.bean_orange_after || 0,
    green:  submission.bean_green_after  || 0,
    blue:   submission.bean_blue_after   || 0,
    purple: submission.bean_purple_after || 0,
  }
  const delta        = beanDelta(beansBefore, beansAfter)
  const beanPts      = pointsFromDelta(delta)
  const directPts    = submission.points_delta || 0
  const totalEarned  = directPts + beanPts
  const modifiedPts  = applySpyModifier(totalEarned, player)
  const { teamShare, individualShare } = splitPoints(modifiedPts, player.point_dist_team_pct ?? POINT_DIST_DEFAULT_TEAM_PCT)

  return {
    newPoints:        player.points + individualShare,
    teamPointsDelta:  teamShare,
    newBeans:         beansAfter,
    pointsFromBeans:  beanPts,
    totalEarned,
    modifiedPts,
    individualShare,
    teamShare,
    restorationMet:   checkRestorativeAction(player, modifiedPts),
  }
}

// ─── WILDCARD ROUTING ─────────────────────────────────────────────────────────
// Carbon-copy routing: post-multiplier amount goes to Individual, own Color, and Alliance Team
export function calcWildcardRouting(rawEventPts) {
  const postMultiplier = Math.floor(rawEventPts * 0.5)
  return {
    individual:   postMultiplier,
    ownTeam:      postMultiplier,
    allianceTeam: postMultiplier,
  }
}

// ─── TEAM TOTALS ─────────────────────────────────────────────────────────────
export function calcTeamTotals(players) {
  const totals = { red: 0, orange: 0, green: 0, blue: 0, purple: 0, black: 0 }
  players.filter(p => !p.is_host).forEach(p => {
    totals[p.color] = (totals[p.color] || 0) + p.points
    if (p.is_spy) totals.black += p.black_points || 0
  })
  return totals
}

// ─── LEADERBOARDS ─────────────────────────────────────────────────────────────
export function buildTeamLeaderboard(players, gameEnded = false) {
  const totals = calcTeamTotals(players)
  const teams  = Object.entries(totals)
    .filter(([color]) => {
      if (color === 'black') return true
      return players.some(p => p.color === color && !p.is_host)
    })
    .map(([color, pts]) => ({
      color,
      pts,
      label: color === 'black' ? (gameEnded ? 'Black' : 'Spies') : (COLORS[color]?.label || color),
    }))
    .sort((a, b) => b.pts - a.pts)
  return teams
}

export function buildIndividualLeaderboard(players) {
  return players
    .filter(p => !p.is_host)
    .map(p => ({ id: p.id, name: p.display_name, color: p.color, pts: p.points }))
    .sort((a, b) => b.pts - a.pts)
}

// ─── INDIVIDUAL → TEAM SECOND PASS ───────────────────────────────────────────
// Applied at End of Game after Individual podium is resolved.
// Returns the additional team pts each Individual Top 3 player contributes.
export function calcTop3TeamContribution(players) {
  const ranked   = buildIndividualLeaderboard(players)
  const top3     = ranked.slice(0, 3)
  const contrib  = {}
  top3.forEach(p => {
    contrib[p.id] = {
      color:     p.color,
      extraTeam: Math.floor(p.pts * (POINT_DIST_DEFAULT_TEAM_PCT / 100)),
    }
  })
  return contrib
}

// ─── SPY TOP-3 BONUS ─────────────────────────────────────────────────────────
// Fires before other EOG Consequences
export function calcSpyTop3Bonuses(players) {
  const ranked   = buildIndividualLeaderboard(players)
  const top3Ids  = new Set(ranked.slice(0, 3).map(p => p.id))
  const bonuses  = {}
  players.forEach(p => {
    if (p.is_spy && top3Ids.has(p.id)) bonuses[p.id] = SPY_TOP3_BONUS_BLACK
  })
  return bonuses
}

// ─── RECONCILIATION PENALTY DRAW ─────────────────────────────────────────────
export function drawReconciliationPenalty() {
  const idx     = Math.floor(Math.random() * PENALTIES.length)
  return PENALTIES[idx]
}

// ─── WOC SPIN ────────────────────────────────────────────────────────────────
// Given player's top 3 choices (Power IDs), replace one randomly with a random Penalty
export function resolveWocSpin(top3PowerIds) {
  const choices    = [...top3PowerIds]
  const replaceIdx = Math.floor(Math.random() * 3)
  const penalty    = PENALTIES[Math.floor(Math.random() * PENALTIES.length)]
  choices[replaceIdx] = { type: 'penalty', ...penalty }
  const resultIdx  = Math.floor(Math.random() * 3)
  const result     = choices[resultIdx]
  return {
    finalChoices: choices,
    result,
    resultType: result.type === 'penalty' ? 'penalty' : 'power',
  }
}

// ─── ALL SPIES DISCOVERED ────────────────────────────────────────────────────
// Distribute Black Team total equally among all correct accusers
export function calcBlackDistribution(players, accusations) {
  const correctAccuserIds = [...new Set(
    accusations.filter(a => a.correct).map(a => a.accuser_id)
  )]
  if (correctAccuserIds.length === 0) return {}

  const spies        = players.filter(p => p.is_spy)
  const totalBlack   = spies.reduce((sum, p) => sum + (p.black_points || 0), 0)
  const share        = Math.floor(totalBlack / correctAccuserIds.length)

  const dist = {}
  correctAccuserIds.forEach(id => { dist[id] = share })
  return dist
}

// ─── PETITION RESOLUTION ─────────────────────────────────────────────────────
export function checkPetitionPassed(votes, totalPlayers) {
  const yesVotes = votes.filter(v => v.vote).length
  return yesVotes > Math.floor(totalPlayers / 2)
}

// ─── UTILITIES ────────────────────────────────────────────────────────────────
export function generateJoinCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export function generateToken() {
  return crypto.randomUUID()
}
