import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import {
  getSession, getPlayers, getActs, getCycles, getActiveCycle, getItems,
  getOpenContracts, getCycleSubmissions, getAccusations, getMessages,
  createCycle, updateCycleStatus, openAccusationWindow, closeAccusationWindow,
  updateActStatus, updateSessionStatus, logReconciliationPenalty,
  assignSpy, exposePlayer, recordSpyReveal, resolveAccusation, setAllSpiesFound,
  activateItem, registerItem, assignItemConsequence, returnItemToHost,
  updateContractStatus, deleteMessage, saveScoreSnapshot,
  subscribeToSession, unsubscribe, updatePlayerScore, grantPower, applyStartingBeans,
} from '../lib/supabase'
import {
  assignSpies, assignSpyStartingPowers, buildStartingBeans,
  processCycleSubmission, calcTeamTotals, buildTeamLeaderboard,
  buildIndividualLeaderboard, drawReconciliationPenalty,
  calcBlackDistribution, calcSpyTop3Bonuses,
} from '../lib/gameEngine'
import { EVENT_POOLS, CHECKLIST_PROMPTS, POWERS, PENALTIES } from '../lib/constants'

const TABS = ['session','cycle','items','contracts','accusations','messages','scores']

export default function HostView() {
  const { sessionId } = useParams()
  const [session, setSession]       = useState(null)
  const [players, setPlayers]       = useState([])
  const [acts, setActs]             = useState([])
  const [cycles, setCycles]         = useState([])
  const [activeCycle, setActive]    = useState(null)
  const [items, setItems]           = useState([])
  const [contracts, setContracts]   = useState([])
  const [accusations, setAccus]     = useState([])
  const [messages, setMessages]     = useState([])
  const [tab, setTab]               = useState('session')
  const [loading, setLoading]       = useState(true)
  const [status, setStatus]         = useState('')
  const [penaltyDrawn, setPenalty]  = useState(null)
  const [accusTimer, setTimer]      = useState(0)
  const [newItemName, setNewItemName] = useState('')
  const [newItemType, setNewItemType] = useState('host_item')

  // Auth check
  const hostToken = localStorage.getItem(`host_token_${sessionId}`)

  const refresh = useCallback(async () => {
    try {
      const [s, p, a, c, i, oc, ac, msg] = await Promise.all([
        getSession(sessionId), getPlayers(sessionId), getActs(sessionId),
        getCycles(sessionId), getItems(sessionId), getOpenContracts(sessionId),
        getAccusations(sessionId), getMessages(sessionId),
      ])
      setSession(s); setPlayers(p); setActs(a); setCycles(c)
      setItems(i); setContracts(oc); setAccus(ac); setMessages(msg)
      const active = c.find(cy => cy.status === 'active' || cy.status === 'reconciling')
      setActive(active || null)
    } catch (e) { setStatus('Error: ' + e.message) }
    finally { setLoading(false) }
  }, [sessionId])

  useEffect(() => {
    refresh()
    const ch = subscribeToSession(sessionId, refresh)
    return () => unsubscribe(ch)
  }, [sessionId, refresh])

  // Accusation window countdown
  useEffect(() => {
    if (!activeCycle?.accusation_window_open) { setTimer(0); return }
    const start = Date.now()
    const iv = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000)
      const remaining = Math.max(0, 300 - elapsed)
      setTimer(remaining)
      if (remaining === 0) clearInterval(iv)
    }, 1000)
    return () => clearInterval(iv)
  }, [activeCycle?.accusation_window_open])

  if (!hostToken) return <div className="error-msg">Not authorized as Host.</div>
  if (loading) return <div className="loading">Loading…</div>

  const nonHostPlayers = players.filter(p => !p.is_host)
  const spies          = nonHostPlayers.filter(p => p.is_spy)
  const exposedSpies   = spies.filter(p => p.is_exposed)
  const activeAct      = acts.find(a => a.status === 'active')
  const teamTotals     = calcTeamTotals(nonHostPlayers)
  const indBoard       = buildIndividualLeaderboard(nonHostPlayers)

  // ── SESSION SETUP ──────────────────────────────────────────────────────────
  async function startGame() {
    setStatus('Starting game…')
    try {
      // Assign spies
      const spyIds = assignSpies(nonHostPlayers)
      await Promise.all(spyIds.map(id => assignSpy(id)))
      // Assign starting powers to spies
      const powerMap = assignSpyStartingPowers(spyIds)
      await Promise.all(spyIds.map(id => grantPower(sessionId, id, powerMap[id])))
      // Apply starting beans
      await Promise.all(nonHostPlayers.map(p => {
        const beans = buildStartingBeans(p.color)
        return applyStartingBeans(p.id, beans)
      }))
      // Activate first Act
      const act1 = acts.find(a => a.number === 1)
      await updateActStatus(act1.id, 'active')
      // Create first Cycle
      await createCycle(act1.id, sessionId, 1)
      await updateSessionStatus(sessionId, 'active')
      setStatus('Game started!')
      refresh()
    } catch (e) { setStatus('Error: ' + e.message) }
  }

  // ── CYCLE CONTROLS ─────────────────────────────────────────────────────────
  async function openAccWindow() {
    if (!activeCycle) return
    await openAccusationWindow(activeCycle.id)
    setStatus('Accusation window open (5 min)')
  }

  async function closeAccWindow() {
    if (!activeCycle) return
    await closeAccusationWindow(activeCycle.id)
    setStatus('Accusation window closed')
  }

  async function startReconciliation() {
    if (!activeCycle) return
    setStatus('Reconciling…')
    try {
      // Check if any spies undiscovered
      const undiscovered = spies.filter(p => !p.is_exposed)
      let penalty = null
      if (undiscovered.length > 0) {
        penalty = drawReconciliationPenalty()
        await logReconciliationPenalty(sessionId, activeCycle.id, penalty)
        setPenalty(penalty)
      } else {
        await updateCycleStatus(activeCycle.id, 'reconciling')
      }
      setStatus(`Reconciliation open${penalty ? ` — Penalty drawn: ${penalty.name}` : ''}`)
      refresh()
    } catch (e) { setStatus('Error: ' + e.message) }
  }

  async function closeCycle() {
    if (!activeCycle) return
    setStatus('Closing cycle…')
    try {
      // Process submissions
      const subs = await getCycleSubmissions(activeCycle.id)
      for (const sub of subs) {
        const player = nonHostPlayers.find(p => p.id === sub.player_id)
        if (!player) continue
        const result = processCycleSubmission(player, sub)
        await updatePlayerScore(player.id, {
          points: result.newPoints,
          blackPoints: player.is_spy ? (player.black_points || 0) + result.individualShare : player.black_points,
          beans: result.newBeans,
        })
      }
      // Save snapshot
      await saveScoreSnapshot(sessionId, activeCycle.id, 'cycle',
        `Cycle ${activeCycle.number}`, calcTeamTotals(nonHostPlayers),
        Object.fromEntries(nonHostPlayers.map(p => [p.id, p.points])))
      await updateCycleStatus(activeCycle.id, 'completed')
      // Start next cycle
      const act = acts.find(a => a.id === activeCycle.act_id)
      const cyclesInAct = cycles.filter(c => c.act_id === activeCycle.act_id)
      await createCycle(activeCycle.act_id, sessionId, cyclesInAct.length + 1)
      setPenalty(null)
      setStatus('Cycle closed — new cycle started')
      refresh()
    } catch (e) { setStatus('Error: ' + e.message) }
  }

  async function closeAct() {
    if (!activeAct) return
    setStatus('Closing Act…')
    try {
      // Close current cycle
      if (activeCycle) await updateCycleStatus(activeCycle.id, 'completed')
      await updateActStatus(activeAct.id, 'completed')
      // Activate next act
      const nextAct = acts.find(a => a.number === activeAct.number + 1)
      if (nextAct) {
        await updateActStatus(nextAct.id, 'active')
        await createCycle(nextAct.id, sessionId, 1)
        setStatus(`Act ${activeAct.number} closed — Act ${nextAct.number} started`)
      } else {
        setStatus('All Acts complete — ready for End of Game')
      }
      refresh()
    } catch (e) { setStatus('Error: ' + e.message) }
  }

  // ── ITEMS MANAGEMENT ───────────────────────────────────────────────────────
  async function addItem() {
    if (!newItemName.trim()) return
    await registerItem(sessionId, newItemName.trim(), newItemType)
    setNewItemName('')
    refresh()
  }

  async function toggleActivate(item) {
    if (item.activated) return // can't deactivate once set
    await activateItem(item.id)
    refresh()
  }

  async function assignConsequenceToItem(itemId, consequenceId, type) {
    await assignItemConsequence(itemId, consequenceId, type)
    setStatus(`Consequence ${consequenceId} assigned`)
    refresh()
  }

  async function assignAllConsequencesRandom() {
    const activatedItems = items.filter(i => i.activated && !i.consequence_id)
    const pool = [...POWERS.map(p => ({ id: p.id, type: 'power' })),
                  ...PENALTIES.map(p => ({ id: p.id, type: 'penalty' }))]
    for (const item of activatedItems) {
      const pick = pool[Math.floor(Math.random() * pool.length)]
      await assignItemConsequence(item.id, pick.id, pick.type)
    }
    setStatus(`${activatedItems.length} Items assigned random Consequences`)
    refresh()
  }

  // ── ACCUSATIONS ────────────────────────────────────────────────────────────
  async function resolveAcc(id, correct, accusedId) {
    await resolveAccusation(id, correct)
    if (correct) {
      await exposePlayer(accusedId)
      await recordSpyReveal(sessionId, accusedId, 'accused')
      // Check if all spies found
      const allSpies  = nonHostPlayers.filter(p => p.is_spy)
      const nowExposed = allSpies.filter(p => p.id === accusedId || p.is_exposed)
      if (nowExposed.length >= allSpies.length) {
        await setAllSpiesFound(sessionId)
        setStatus('ALL SPIES DISCOVERED — Black Ledger closed!')
      } else {
        setStatus('Spy exposed!')
      }
    } else {
      setStatus('Wrong accusation recorded')
    }
    refresh()
  }

  // ── FORCE-CLOSE CONTRACT ───────────────────────────────────────────────────
  async function forceClose(contractId) {
    await updateContractStatus(contractId, 'expired')
    setStatus('Contract force-closed (Expired)')
    refresh()
  }

  return (
    <div className="host-view">
      <header className="host-header">
        <div className="host-title">
          <span className="logo-title-sm">CHROMATIC</span>
          <span className="host-badge">HOST</span>
        </div>
        <div className="host-meta">
          Code: <strong>{session?.join_code}</strong> · {nonHostPlayers.length} Players · {session?.spy_count} Spies
        </div>
      </header>

      {status && (
        <div className="status-banner" onClick={() => setStatus('')}>
          {status} <span className="dismiss">×</span>
        </div>
      )}

      <nav className="tab-nav">
        {TABS.map(t => (
          <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>

      {/* ── SESSION TAB ── */}
      {tab === 'session' && (
        <div className="tab-content">
          <h2>Session Setup</h2>
          {session?.status === 'lobby' && (
            <div className="card">
              <p>Register Items and players before starting. Once all players have joined:</p>
              <button className="btn btn-primary" onClick={startGame}
                disabled={nonHostPlayers.length < 2}>
                🚀 Start Game
              </button>
              {nonHostPlayers.length < 2 && <p className="muted">Need at least 2 players to start.</p>}
            </div>
          )}
          <h3>Players ({nonHostPlayers.length})</h3>
          <div className="player-list">
            {nonHostPlayers.map(p => (
              <div key={p.id} className={`player-row color-${p.color}`}>
                <span className="player-name">{p.display_name}</span>
                <span className="player-color-badge">{p.color}</span>
                {p.is_spy && <span className={`spy-badge ${p.is_exposed ? 'exposed' : ''}`}>
                  {p.is_exposed ? '🔓 Exposed' : '🕵️ Spy'}
                </span>}
              </div>
            ))}
          </div>
          <h3>Individual Leaderboard</h3>
          <div className="leaderboard-mini">
            {indBoard.map((p, i) => (
              <div key={p.id} className="lb-row">
                <span className="lb-rank">{i + 1}</span>
                <span className="lb-name">{p.name}</span>
                <span className="lb-pts">{p.pts} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── CYCLE TAB ── */}
      {tab === 'cycle' && (
        <div className="tab-content">
          <h2>Cycle Control</h2>
          {activeAct ? (
            <>
              <div className="act-badge">Act {activeAct.number} — {activeAct.category.replace('_', ' ').toUpperCase()}</div>
              {activeCycle ? (
                <div className="card">
                  <div className="cycle-header">
                    <span>Cycle {activeCycle.number}</span>
                    <span className={`status-chip ${activeCycle.status}`}>{activeCycle.status}</span>
                  </div>

                  {activeCycle.status === 'active' && (
                    <div className="cycle-actions">
                      {!activeCycle.accusation_window_open && (
                        <button className="btn btn-warning" onClick={openAccWindow}>
                          🗣 Open Accusation Window
                        </button>
                      )}
                      {activeCycle.accusation_window_open && (
                        <div className="acc-window-active">
                          <div className="acc-timer">⏱ {Math.floor(accusTimer / 60)}:{String(accusTimer % 60).padStart(2,'0')} remaining</div>
                          <button className="btn btn-sm btn-ghost" onClick={closeAccWindow}>Close Window</button>
                        </div>
                      )}
                      <button className="btn btn-secondary" onClick={startReconciliation}>
                        📋 Start Reconciliation
                      </button>
                    </div>
                  )}

                  {activeCycle.status === 'reconciling' && (
                    <div className="cycle-actions">
                      {penaltyDrawn && (
                        <div className="penalty-banner">
                          <strong>Reconciliation Penalty:</strong> {penaltyDrawn.name}<br/>
                          <span className="muted">{penaltyDrawn.effect}</span>
                        </div>
                      )}
                      <button className="btn btn-primary" onClick={closeCycle}>
                        ✅ Close Cycle
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="muted">No active cycle.</p>
              )}
              <div className="act-controls">
                <button className="btn btn-ghost" onClick={closeAct}>
                  Close Act {activeAct.number} →
                </button>
              </div>
            </>
          ) : (
            <p className="muted">No active Act. Start the game first.</p>
          )}

          <h3>Cycle History</h3>
          <div className="cycle-history">
            {cycles.map(c => (
              <div key={c.id} className={`cycle-row status-${c.status}`}>
                Cycle {c.number} — {c.status}
                {c.reconciliation_penalty_id && <span className="penalty-chip"> Penalty: {c.reconciliation_penalty_id}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ITEMS TAB ── */}
      {tab === 'items' && (
        <div className="tab-content">
          <h2>Items Management</h2>
          <p className="muted">Register Items (Yellow Beans + physical objects). Activate before Act 1 Reconciliation. Consequences randomly assigned.</p>

          <div className="item-form">
            <input className="input" placeholder="Item name (e.g. Yellow Bean #1)"
              value={newItemName} onChange={e => setNewItemName(e.target.value)} />
            <select className="input" value={newItemType} onChange={e => setNewItemType(e.target.value)}>
              <option value="yellow_bean">Yellow Bean</option>
              <option value="host_item">Host Item</option>
            </select>
            <button className="btn btn-secondary" onClick={addItem}>+ Register</button>
          </div>

          {items.some(i => i.activated && !i.consequence_id) && (
            <button className="btn btn-primary" onClick={assignAllConsequencesRandom}>
              🎲 Randomly Assign All Unassigned Consequences
            </button>
          )}

          <div className="item-list">
            {items.map(item => (
              <div key={item.id} className={`item-row ${item.activated ? 'activated' : ''}`}>
                <div className="item-info">
                  <span className="item-name">{item.name}</span>
                  <span className="item-type">{item.item_type}</span>
                  {item.current_holder_id && (
                    <span className="item-holder">
                      → {players.find(p => p.id === item.current_holder_id)?.display_name || '?'}
                    </span>
                  )}
                </div>
                <div className="item-controls">
                  {!item.activated && (
                    <button className="btn btn-sm btn-secondary" onClick={() => toggleActivate(item)}>
                      Activate
                    </button>
                  )}
                  {item.activated && !item.consequence_id && (
                    <span className="muted">Awaiting Consequence</span>
                  )}
                  {item.consequence_id && (
                    <span className="consequence-chip">{item.consequence_id}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── CONTRACTS TAB ── */}
      {tab === 'contracts' && (
        <div className="tab-content">
          <h2>Open Proposals</h2>
          <p className="muted">Open proposals (PROPOSED/COUNTER-PROPOSED/ACCEPTED) block Reconciliation Conclusion. Force-close triggers Expiry.</p>
          {contracts.length === 0 ? (
            <p className="muted">No open proposals.</p>
          ) : (
            contracts.map(c => (
              <div key={c.id} className="contract-row">
                <div className="contract-meta">
                  <span className="contract-type-badge">{c.type}</span>
                  <span className={`status-chip ${c.status}`}>{c.status}</span>
                </div>
                <div className="contract-parties">
                  {players.find(p => p.id === c.initiator_id)?.display_name || 'Unknown'} →{' '}
                  {c.is_public ? 'PUBLIC' : (players.find(p => p.id === c.target_id)?.display_name || 'Unknown')}
                </div>
                <div className="contract-terms">{c.terms || c.win_conditions || '—'}</div>
                <button className="btn btn-sm btn-danger" onClick={() => forceClose(c.id)}>
                  Force-Close (Expire)
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── ACCUSATIONS TAB ── */}
      {tab === 'accusations' && (
        <div className="tab-content">
          <h2>Accusations</h2>
          <p className="muted">Correct: +100 pts to accuser. Wrong: −25 pts to accuser.</p>
          <div className="spies-status">
            <strong>Spies: {exposedSpies.length}/{spies.length} exposed</strong>
            {spies.map(p => (
              <div key={p.id} className={`spy-row ${p.is_exposed ? 'exposed' : ''}`}>
                {p.display_name} ({p.color}) — {p.is_exposed ? '🔓 Exposed' : '🕵️ Hidden'}
              </div>
            ))}
          </div>
          <h3>Filed Accusations</h3>
          {accusations.filter(a => a.correct === null || a.correct === undefined).map(acc => (
            <div key={acc.id} className="accusation-row">
              <span>{players.find(p => p.id === acc.accuser_id)?.display_name} accuses </span>
              <strong>{players.find(p => p.id === acc.accused_id)?.display_name}</strong>
              <div className="acc-actions">
                <button className="btn btn-sm btn-success" onClick={() => resolveAcc(acc.id, true, acc.accused_id)}>✓ Correct</button>
                <button className="btn btn-sm btn-danger"  onClick={() => resolveAcc(acc.id, false, acc.accused_id)}>✗ Wrong</button>
              </div>
            </div>
          ))}
          <h3>Resolved</h3>
          {accusations.filter(a => a.correct !== null && a.correct !== undefined).map(acc => (
            <div key={acc.id} className={`accusation-row resolved ${acc.correct ? 'correct' : 'wrong'}`}>
              <span>{players.find(p => p.id === acc.accuser_id)?.display_name} → {players.find(p => p.id === acc.accused_id)?.display_name} — </span>
              <strong>{acc.correct ? '✓ Correct' : '✗ Wrong'}</strong>
            </div>
          ))}
        </div>
      )}

      {/* ── MESSAGES TAB ── */}
      {tab === 'messages' && (
        <div className="tab-content">
          <h2>Message Board</h2>
          <p className="muted">Messages are attributed by Color only. You may delete as Host.</p>
          {messages.length === 0 ? (
            <p className="muted">No messages yet.</p>
          ) : (
            messages.map(m => (
              <div key={m.id} className={`message-row color-${m.color}`}>
                <span className={`msg-color-tag color-${m.color}`}>{m.color.toUpperCase()}</span>
                <span className="msg-content">{m.content}</span>
                <span className="msg-time">{new Date(m.created_at).toLocaleTimeString()}</span>
                <button className="btn btn-sm btn-ghost" onClick={() => { deleteMessage(m.id); refresh() }}>×</button>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── SCORES TAB ── */}
      {tab === 'scores' && (
        <div className="tab-content">
          <h2>Scores</h2>
          <h3>Teams</h3>
          {Object.entries(teamTotals).map(([color, pts]) => (
            <div key={color} className={`score-row color-${color}`}>
              <span>{color}</span><span>{pts} pts</span>
            </div>
          ))}
          <h3>Individual</h3>
          {indBoard.map((p, i) => (
            <div key={p.id} className="score-row">
              <span>{i + 1}. {p.name} ({p.color})</span>
              <span>{p.pts} pts</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
