import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL      = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// ─── SESSION ──────────────────────────────────────────────────────────────────
export async function createSession(joinCode, hostToken, spyCount) {
  const { data, error } = await supabase
    .from('sessions')
    .insert({ join_code: joinCode, host_token: hostToken, spy_count: spyCount })
    .select().single()
  if (error) throw error
  return data
}

export async function getSession(sessionId) {
  const { data, error } = await supabase
    .from('sessions').select('*').eq('id', sessionId).single()
  if (error) throw error
  return data
}

export async function getSessionByCode(code) {
  const { data, error } = await supabase
    .from('sessions').select('*').eq('join_code', code.toUpperCase()).single()
  if (error) throw error
  return data
}

export async function updateSessionStatus(sessionId, status, extra = {}) {
  const { error } = await supabase
    .from('sessions').update({ status, ...extra }).eq('id', sessionId)
  if (error) throw error
}

export async function setAllSpiesFound(sessionId) {
  const { error } = await supabase
    .from('sessions').update({ all_spies_found: true }).eq('id', sessionId)
  if (error) throw error
}

// ─── PLAYERS ──────────────────────────────────────────────────────────────────
export async function addPlayer(sessionId, name, color) {
  const { data, error } = await supabase
    .from('players')
    .insert({ session_id: sessionId, registered_name: name, display_name: name, color })
    .select().single()
  if (error) throw error
  return data
}

export async function getPlayers(sessionId) {
  const { data, error } = await supabase
    .from('players').select('*').eq('session_id', sessionId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data || []
}

export async function claimPlayer(playerId, displayName, token) {
  const { data, error } = await supabase
    .from('players')
    .update({ display_name: displayName, claim_token: token, claimed_at: new Date().toISOString() })
    .eq('id', playerId).select().single()
  if (error) throw error
  return data
}

export async function assignSpy(playerId) {
  const { error } = await supabase
    .from('players').update({ is_spy: true }).eq('id', playerId)
  if (error) throw error
}

export async function exposePlayer(playerId) {
  const { error } = await supabase
    .from('players').update({ is_exposed: true, spy_penalty_active: true }).eq('id', playerId)
  if (error) throw error
}

export async function restoreSpyPenalty(playerId) {
  const { error } = await supabase
    .from('players').update({ spy_penalty_active: false }).eq('id', playerId)
  if (error) throw error
}

export async function applyStartingBeans(playerId, beans) {
  const { error } = await supabase
    .from('players')
    .update({
      bean_red:    beans.red    || 0,
      bean_orange: beans.orange || 0,
      bean_green:  beans.green  || 0,
      bean_blue:   beans.blue   || 0,
      bean_purple: beans.purple || 0,
    })
    .eq('id', playerId)
  if (error) throw error
}

export async function updatePlayerScore(playerId, { points, blackPoints, beans }) {
  const update = {}
  if (points      !== undefined) update.points       = points
  if (blackPoints !== undefined) update.black_points = blackPoints
  if (beans) {
    update.bean_red    = beans.red    || 0
    update.bean_orange = beans.orange || 0
    update.bean_green  = beans.green  || 0
    update.bean_blue   = beans.blue   || 0
    update.bean_purple = beans.purple || 0
  }
  const { error } = await supabase.from('players').update(update).eq('id', playerId)
  if (error) throw error
}

export async function updatePointDistribution(playerId, teamPct) {
  const { error } = await supabase
    .from('players').update({ point_dist_team_pct: teamPct }).eq('id', playerId)
  if (error) throw error
}

export async function useBlueImmunity(playerId) {
  const { error } = await supabase
    .from('players').update({ immunity_used: true }).eq('id', playerId)
  if (error) throw error
}

export async function setAliasSymbol(playerId, url) {
  const { error } = await supabase
    .from('players').update({ alias_symbol_url: url }).eq('id', playerId)
  if (error) throw error
}

// ─── ACTS ─────────────────────────────────────────────────────────────────────
export async function createActs(sessionId) {
  const acts = [
    { session_id: sessionId, number: 1, category: 'field_social' },
    { session_id: sessionId, number: 2, category: 'drinking'     },
    { session_id: sessionId, number: 3, category: 'arts'         },
  ]
  const { data, error } = await supabase.from('acts').insert(acts).select()
  if (error) throw error
  return data
}

export async function getActs(sessionId) {
  const { data, error } = await supabase
    .from('acts').select('*').eq('session_id', sessionId)
    .order('number', { ascending: true })
  if (error) throw error
  return data || []
}

export async function updateActStatus(actId, status) {
  const extra = {}
  if (status === 'active')    extra.started_at   = new Date().toISOString()
  if (status === 'completed') extra.completed_at = new Date().toISOString()
  const { error } = await supabase.from('acts').update({ status, ...extra }).eq('id', actId)
  if (error) throw error
}

// ─── CYCLES ───────────────────────────────────────────────────────────────────
export async function createCycle(actId, sessionId, number) {
  const { data, error } = await supabase
    .from('cycles')
    .insert({ act_id: actId, session_id: sessionId, number, status: 'active' })
    .select().single()
  if (error) throw error
  return data
}

export async function getCycles(sessionId) {
  const { data, error } = await supabase
    .from('cycles').select('*').eq('session_id', sessionId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data || []
}

export async function getActiveCycle(sessionId) {
  const { data, error } = await supabase
    .from('cycles').select('*').eq('session_id', sessionId).eq('status', 'active')
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (error) throw error
  return data
}

export async function updateCycleStatus(cycleId, status, extra = {}) {
  const updates = { status, ...extra }
  if (status === 'completed') updates.completed_at = new Date().toISOString()
  const { error } = await supabase.from('cycles').update(updates).eq('id', cycleId)
  if (error) throw error
}

export async function openAccusationWindow(cycleId) {
  const { error } = await supabase
    .from('cycles').update({ accusation_window_open: true }).eq('id', cycleId)
  if (error) throw error
}

export async function closeAccusationWindow(cycleId) {
  const { error } = await supabase
    .from('cycles').update({ accusation_window_open: false }).eq('id', cycleId)
  if (error) throw error
}

// ─── CYCLE EVENTS ─────────────────────────────────────────────────────────────
export async function logCycleEvent(cycleId, sessionId, event, startedByPlayerId) {
  const { data, error } = await supabase
    .from('cycle_events')
    .insert({
      cycle_id: cycleId, session_id: sessionId,
      event_id: event.id, event_name: event.name,
      act_pool: event.pool, started_by: startedByPlayerId,
    })
    .select().single()
  if (error) throw error
  return data
}

export async function getCycleEvents(cycleId) {
  const { data, error } = await supabase
    .from('cycle_events').select('*').eq('cycle_id', cycleId)
    .order('started_at', { ascending: true })
  if (error) throw error
  return data || []
}

// ─── CYCLE SUBMISSIONS ────────────────────────────────────────────────────────
export async function submitCycle(cycleId, playerId, sessionId, submission) {
  const { error } = await supabase
    .from('cycle_submissions')
    .upsert({
      cycle_id: cycleId, player_id: playerId, session_id: sessionId,
      points_delta:      submission.points_delta      || 0,
      bean_red_after:    submission.bean_red_after    || 0,
      bean_orange_after: submission.bean_orange_after || 0,
      bean_green_after:  submission.bean_green_after  || 0,
      bean_blue_after:   submission.bean_blue_after   || 0,
      bean_purple_after: submission.bean_purple_after || 0,
      notes:             submission.notes             || null,
    })
  if (error) throw error
}

export async function getCycleSubmissions(cycleId) {
  const { data, error } = await supabase
    .from('cycle_submissions').select('*').eq('cycle_id', cycleId)
  if (error) throw error
  return data || []
}

// ─── ITEMS ────────────────────────────────────────────────────────────────────
export async function registerItem(sessionId, name, itemType) {
  const { data, error } = await supabase
    .from('items').insert({ session_id: sessionId, name, item_type: itemType })
    .select().single()
  if (error) throw error
  return data
}

export async function activateItem(itemId) {
  const { error } = await supabase
    .from('items').update({ activated: true }).eq('id', itemId)
  if (error) throw error
}

export async function assignItemConsequence(itemId, consequenceId, consequenceType) {
  const { error } = await supabase
    .from('items').update({ consequence_id: consequenceId, consequence_type: consequenceType }).eq('id', itemId)
  if (error) throw error
}

export async function getItems(sessionId) {
  const { data, error } = await supabase
    .from('items').select('*').eq('session_id', sessionId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data || []
}

export async function transferItem(sessionId, itemId, fromPlayerId, toPlayerId, transferType) {
  const { error: e1 } = await supabase
    .from('items').update({ current_holder_id: toPlayerId }).eq('id', itemId)
  if (e1) throw e1
  const { error: e2 } = await supabase
    .from('item_transfers')
    .insert({ session_id: sessionId, item_id: itemId, from_player: fromPlayerId, to_player: toPlayerId, transfer_type: transferType })
  if (e2) throw e2
}

export async function returnItemToHost(sessionId, itemId, fromPlayerId) {
  const { error: e1 } = await supabase
    .from('items').update({ consequence_id: null, consequence_type: null, current_holder_id: null }).eq('id', itemId)
  if (e1) throw e1
  const { error: e2 } = await supabase
    .from('item_transfers')
    .insert({ session_id: sessionId, item_id: itemId, from_player: fromPlayerId, to_player: null, transfer_type: 'host_pool' })
  if (e2) throw e2
}

// ─── PLAYER POWERS ────────────────────────────────────────────────────────────
export async function grantPower(sessionId, playerId, powerId, sourceItemId = null) {
  const { data, error } = await supabase
    .from('player_powers')
    .insert({ session_id: sessionId, player_id: playerId, power_id: powerId, source_item: sourceItemId })
    .select().single()
  if (error) throw error
  return data
}

export async function consumePower(powerRowId, cycleId) {
  const { error } = await supabase
    .from('player_powers')
    .update({ consumed_at: new Date().toISOString(), consumed_in_cycle: cycleId })
    .eq('id', powerRowId)
  if (error) throw error
}

export async function getPlayerPowers(sessionId, playerId) {
  const { data, error } = await supabase
    .from('player_powers').select('*')
    .eq('session_id', sessionId).eq('player_id', playerId).is('consumed_at', null)
  if (error) throw error
  return data || []
}

// ─── CONTRACTS / CHALLENGES / WAGERS ─────────────────────────────────────────
export async function createContract(sessionId, initiatorId, fields) {
  const { data, error } = await supabase
    .from('contracts')
    .insert({ session_id: sessionId, initiator_id: initiatorId, ...fields })
    .select().single()
  if (error) throw error
  return data
}

export async function getContracts(sessionId) {
  const { data, error } = await supabase
    .from('contracts').select('*').eq('session_id', sessionId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function getOpenContracts(sessionId) {
  const { data, error } = await supabase
    .from('contracts').select('*').eq('session_id', sessionId)
    .in('status', ['proposed', 'counter_proposed', 'accepted', 'active'])
  if (error) throw error
  return data || []
}

export async function updateContractStatus(contractId, status, extra = {}) {
  const updates = { status, ...extra }
  if (status === 'accepted') updates.accepted_at = new Date().toISOString()
  if (['completed','broken','expired','cancelled','voided'].includes(status))
    updates.completed_at = new Date().toISOString()
  const { error } = await supabase.from('contracts').update(updates).eq('id', contractId)
  if (error) throw error
}

export async function addContractParticipant(contractId, playerId) {
  const { error } = await supabase
    .from('contract_participants').insert({ contract_id: contractId, player_id: playerId })
  if (error) throw error
}

// ─── ALLIANCES ────────────────────────────────────────────────────────────────
export async function createAlliance(sessionId, cycleId, playerId, alliedColor, type, extra = {}) {
  const { data, error } = await supabase
    .from('alliances')
    .insert({ session_id: sessionId, cycle_id: cycleId, player_id: playerId, allied_color: alliedColor, type, ...extra })
    .select().single()
  if (error) throw error
  return data
}

export async function getAlliances(sessionId) {
  const { data, error } = await supabase
    .from('alliances').select('*').eq('session_id', sessionId)
    .order('registered_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function getCycleAlliances(cycleId) {
  const { data, error } = await supabase
    .from('alliances').select('*').eq('cycle_id', cycleId)
  if (error) throw error
  return data || []
}

// ─── ACCUSATIONS ──────────────────────────────────────────────────────────────
export async function createAccusation(sessionId, accuserId, accusedId, cycleId) {
  const { data, error } = await supabase
    .from('accusations')
    .insert({ session_id: sessionId, accuser_id: accuserId, accused_id: accusedId, cycle_id: cycleId || null })
    .select().single()
  if (error) throw error
  return data
}

export async function resolveAccusation(accusationId, correct) {
  const { error } = await supabase
    .from('accusations')
    .update({ correct, resolved_at: new Date().toISOString() })
    .eq('id', accusationId)
  if (error) throw error
}

export async function getAccusations(sessionId) {
  const { data, error } = await supabase
    .from('accusations').select('*').eq('session_id', sessionId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data || []
}

// ─── SPY REVEALS ─────────────────────────────────────────────────────────────
export async function recordSpyReveal(sessionId, playerId, revealType = 'voluntary') {
  const { error } = await supabase
    .from('spy_reveals').insert({ session_id: sessionId, player_id: playerId, reveal_type: revealType })
  if (error) throw error
}

// ─── PETITION VOTES ───────────────────────────────────────────────────────────
export async function castPetitionVote(sessionId, cycleId, spyId, initiatorId, voterId, vote) {
  const { error } = await supabase
    .from('petition_votes')
    .upsert({ session_id: sessionId, cycle_id: cycleId, spy_id: spyId, initiator_id: initiatorId, voter_id: voterId, vote })
  if (error) throw error
}

export async function getPetitionVotes(cycleId, spyId) {
  const { data, error } = await supabase
    .from('petition_votes').select('*').eq('cycle_id', cycleId).eq('spy_id', spyId)
  if (error) throw error
  return data || []
}

// ─── RECONCILIATION PENALTY LOG ───────────────────────────────────────────────
export async function logReconciliationPenalty(sessionId, cycleId, penalty) {
  const { error } = await supabase
    .from('reconciliation_penalty_log')
    .insert({ session_id: sessionId, cycle_id: cycleId, penalty_id: penalty.id, penalty_name: penalty.name })
  if (error) throw error
  await updateCycleStatus(cycleId, 'reconciling', { reconciliation_penalty_id: penalty.id })
}

export async function getReconciliationPenalties(sessionId) {
  const { data, error } = await supabase
    .from('reconciliation_penalty_log').select('*').eq('session_id', sessionId)
    .order('fired_at', { ascending: true })
  if (error) throw error
  return data || []
}

// ─── SCORE HISTORY ────────────────────────────────────────────────────────────
export async function saveScoreSnapshot(sessionId, cycleId, snapshotType, label, teamTotals, playerPoints) {
  const { error } = await supabase.from('score_history').insert({
    session_id: sessionId, cycle_id: cycleId,
    snapshot_type: snapshotType, label,
    team_red:    teamTotals.red    || 0,
    team_orange: teamTotals.orange || 0,
    team_green:  teamTotals.green  || 0,
    team_blue:   teamTotals.blue   || 0,
    team_purple: teamTotals.purple || 0,
    team_black:  teamTotals.black  || 0,
    player_points: playerPoints,
  })
  if (error) throw error
}

export async function getScoreHistory(sessionId) {
  const { data, error } = await supabase
    .from('score_history').select('*').eq('session_id', sessionId)
    .order('recorded_at', { ascending: true })
  if (error) throw error
  return data || []
}

// ─── MESSAGES ─────────────────────────────────────────────────────────────────
export async function postMessage(sessionId, playerId, color, content) {
  const { data, error } = await supabase
    .from('messages')
    .insert({ session_id: sessionId, player_id: playerId, color, content })
    .select().single()
  if (error) throw error
  return data
}

export async function deleteMessage(messageId) {
  const { error } = await supabase
    .from('messages').update({ deleted: true }).eq('id', messageId)
  if (error) throw error
}

export async function getMessages(sessionId) {
  const { data, error } = await supabase
    .from('messages').select('*')
    .eq('session_id', sessionId).eq('deleted', false)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data || []
}

// ─── CHECKLIST SUBMISSIONS ────────────────────────────────────────────────────
// Upload a photo file to Supabase Storage and return the public URL
export async function uploadChecklistPhoto(sessionId, playerId, itemId, file) {
  const ext      = file.name.split('.').pop() || 'jpg'
  const path     = `${sessionId}/${playerId}/${itemId}.${ext}`
  const { error: upErr } = await supabase.storage
    .from('checklist-photos')
    .upload(path, file, { upsert: true, contentType: file.type })
  if (upErr) throw upErr
  const { data } = supabase.storage.from('checklist-photos').getPublicUrl(path)
  return data.publicUrl
}

export async function submitChecklistPhoto(sessionId, playerId, itemId, photoUrl) {
  const { data, error } = await supabase
    .from('checklist_submissions')
    .upsert({ session_id: sessionId, player_id: playerId, item_id: itemId, photo_url: photoUrl })
    .select().single()
  if (error) throw error
  return data
}

export async function verifyChecklistSubmission(submissionId, verified, hostPlayerId) {
  const { error } = await supabase
    .from('checklist_submissions')
    .update({ verified, verified_by: hostPlayerId })
    .eq('id', submissionId)
  if (error) throw error
}

export async function getChecklistSubmissions(sessionId) {
  const { data, error } = await supabase
    .from('checklist_submissions').select('*').eq('session_id', sessionId)
    .order('submitted_at', { ascending: true })
  if (error) throw error
  return data || []
}

export async function getPlayerChecklistSubmissions(sessionId, playerId) {
  const { data, error } = await supabase
    .from('checklist_submissions').select('*')
    .eq('session_id', sessionId).eq('player_id', playerId)
  if (error) throw error
  return data || []
}

// ─── WOC SPINS ────────────────────────────────────────────────────────────────
export async function logWocSpin(sessionId, cycleId, playerId, top3Choices, replacedWith, result, resultType) {
  const { data, error } = await supabase
    .from('woc_spins')
    .insert({ session_id: sessionId, cycle_id: cycleId, player_id: playerId, top3_choices: top3Choices, replaced_with: replacedWith, result, result_type: resultType })
    .select().single()
  if (error) throw error
  return data
}

// ─── QUESTIONS ────────────────────────────────────────────────────────────────
export async function getQuestions(category = null) {
  let query = supabase.from('questions').select('*').order('id', { ascending: true })
  if (category) query = query.eq('category', category)
  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function logQuestion(sessionId, questionId, playerId, answered, skipped) {
  const { error } = await supabase
    .from('question_log')
    .insert({ session_id: sessionId, question_id: questionId, player_id: playerId, answered, skipped })
  if (error) throw error
}

export async function getAskedQuestions(sessionId) {
  const { data, error } = await supabase
    .from('question_log').select('question_id').eq('session_id', sessionId)
  if (error) throw error
  return (data || []).map(r => r.question_id)
}

// ─── CHARADES ────────────────────────────────────────────────────────────────
export async function getCharadesPrompts(category = null) {
  let query = supabase.from('charades_prompts').select('*').order('id', { ascending: true })
  if (category) query = query.eq('category', category)
  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function logCharadesUsed(sessionId, promptId) {
  const { error } = await supabase
    .from('charades_log').insert({ session_id: sessionId, prompt_id: promptId })
  if (error) throw error
}

export async function getUsedCharadesPrompts(sessionId) {
  const { data, error } = await supabase
    .from('charades_log').select('prompt_id').eq('session_id', sessionId)
  if (error) throw error
  return (data || []).map(r => r.prompt_id)
}

// ─── REALTIME SUBSCRIPTIONS ───────────────────────────────────────────────────
export function subscribeToSession(sessionId, callback) {
  return supabase
    .channel(`session:${sessionId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions',                filter: `id=eq.${sessionId}`          }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'players',                 filter: `session_id=eq.${sessionId}`  }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'cycles',                  filter: `session_id=eq.${sessionId}`  }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items',                   filter: `session_id=eq.${sessionId}`  }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'contracts',               filter: `session_id=eq.${sessionId}`  }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'accusations',             filter: `session_id=eq.${sessionId}`  }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages',                filter: `session_id=eq.${sessionId}`  }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'score_history',           filter: `session_id=eq.${sessionId}`  }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'checklist_submissions',   filter: `session_id=eq.${sessionId}`  }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reconciliation_penalty_log', filter: `session_id=eq.${sessionId}` }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'petition_votes',          filter: `session_id=eq.${sessionId}`  }, callback)
    .subscribe()
}

export function unsubscribe(channel) {
  supabase.removeChannel(channel)
}
