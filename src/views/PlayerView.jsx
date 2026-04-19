import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import {
  getSession, getPlayers, getActs, getActiveCycle, getItems, getContracts,
  getMessages, getPlayerPowers, getPlayerChecklistSubmissions,
  getAccusations, getPetitionVotes, getReconciliationPenalties,
  submitCycle, createAccusation, createContract, updateContractStatus,
  addContractParticipant, postMessage, castPetitionVote, updatePointDistribution,
  uploadChecklistPhoto, submitChecklistPhoto,
  subscribeToSession, unsubscribe,
} from '../lib/supabase'
import {
  buildTeamLeaderboard, buildIndividualLeaderboard, calcTeamTotals,
} from '../lib/gameEngine'
import {
  EVENT_POOLS, BOUNTY_BOARD_GAMES, CHECKLIST_PROMPTS, BEAN_VALUES,
  STANDARD_BEAN_COLORS, COLORS, CONTRACT_TYPES, CONTRACT_STATUS,
  INTERCOLOR_BONUS, CORRECT_ACCUSATION_BONUS, WRONG_ACCUSATION_PENALTY,
  POWERS,
} from '../lib/constants'

import WheelOfConsequence from '../components/WheelOfConsequence'
import PetitionVote from '../components/PetitionVote'

const TABS = ['home','events','deals','accuse','checklist','messages','woc','settings']

export default function PlayerView() {
  const { sessionId } = useParams()
  const [session, setSession]     = useState(null)
  const [players, setPlayers]     = useState([])
  const [me, setMe]               = useState(null)
  const [acts, setActs]           = useState([])
  const [cycle, setCycle]         = useState(null)
  const [items, setItems]         = useState([])
  const [myPowers, setMyPowers]   = useState([])
  const [contracts, setContracts] = useState([])
  const [messages, setMessages]   = useState([])
  const [checklist, setChecklist] = useState([])
  const [accusations, setAccus]   = useState([])
  const [penalties, setPenalties] = useState([])
  const [petitions, setPetitions] = useState([])  // active petition contexts
  const [photoUploading, setPhotoUploading] = useState(false)
  const [tab, setTab]             = useState('home')
  const [loading, setLoading]     = useState(true)
  const [status, setStatus]       = useState('')

  // Submission state
  const [pointsDelta, setDelta]   = useState(0)
  const [beans, setBeans]         = useState({ red: 0, orange: 0, green: 0, blue: 0, purple: 0 })
  const [subNotes, setSubNotes]   = useState('')
  const [submitted, setSubmitted] = useState(false)

  // Deal creation state
  const [dealType, setDealType]   = useState('challenge')
  const [dealTarget, setDealTarget] = useState('')
  const [dealTerms, setDealTerms] = useState('')
  const [dealBeanAmt, setDealBeans] = useState(0)
  const [dealBeanColor, setDealBeanColor] = useState('green')
  const [dealPublic, setDealPublic] = useState(false)

  // Accusation state
  const [accuseTarget, setAccuseTarget] = useState('')

  // Message state
  const [msgText, setMsgText]     = useState('')

  const myId = localStorage.getItem(`player_id_${sessionId}`)

  const refresh = useCallback(async () => {
    try {
      const [s, p, a, ac, msg, pen] = await Promise.all([
        getSession(sessionId), getPlayers(sessionId), getActs(sessionId),
        getAccusations(sessionId), getMessages(sessionId),
        getReconciliationPenalties(sessionId),
      ])
      setSession(s); setActs(a); setAccus(ac); setMessages(msg); setPenalties(pen)
      setPlayers(p)
      const mePlr = p.find(pl => pl.id === myId)
      setMe(mePlr || null)

      if (mePlr) {
        setBeans({
          red:    mePlr.bean_red    || 0,
          orange: mePlr.bean_orange || 0,
          green:  mePlr.bean_green  || 0,
          blue:   mePlr.bean_blue   || 0,
          purple: mePlr.bean_purple || 0,
        })
        const [i, pw, c, cl] = await Promise.all([
          getItems(sessionId), getPlayerPowers(sessionId, mePlr.id),
          getContracts(sessionId), getPlayerChecklistSubmissions(sessionId, mePlr.id),
        ])
        setItems(i); setMyPowers(pw); setContracts(c); setChecklist(cl)
      }

      const cyc = await getActiveCycle(sessionId)
      setCycle(cyc || null)
      setSubmitted(false) // reset on refresh
    } catch (e) { setStatus('Error: ' + e.message) }
    finally { setLoading(false) }
  }, [sessionId, myId])

  useEffect(() => {
    refresh()
    const ch = subscribeToSession(sessionId, refresh)
    return () => unsubscribe(ch)
  }, [sessionId, refresh])

  if (loading) return <div className="loading">Loading…</div>
  if (!me)     return <div className="error-msg">Player not found. <a href={`/join/${sessionId}`}>Join here</a></div>

  const nonHost       = players.filter(p => !p.is_host)
  const indBoard      = buildIndividualLeaderboard(nonHost)
  const teamTotals    = calcTeamTotals(nonHost)
  const myRank        = indBoard.findIndex(p => p.id === me.id) + 1
  const myItems       = items.filter(i => i.current_holder_id === me.id)
  const myContracts   = contracts.filter(c =>
    c.initiator_id === me.id || c.target_id === me.id)
  const openForMe     = myContracts.filter(c =>
    ['proposed','counter_proposed'].includes(c.status) && c.target_id === me.id)
  const latestPenalty = penalties[penalties.length - 1]
  const activeAct     = acts.find(a => a.status === 'active')
  const actPool       = activeAct ? EVENT_POOLS[activeAct.category] || [] : []

  async function handleSubmit() {
    if (!cycle || submitted) return
    try {
      await submitCycle(cycle.id, me.id, sessionId, {
        points_delta:      pointsDelta,
        bean_red_after:    beans.red,
        bean_orange_after: beans.orange,
        bean_green_after:  beans.green,
        bean_blue_after:   beans.blue,
        bean_purple_after: beans.purple,
        notes:             subNotes,
      })
      setSubmitted(true)
      setStatus('Submission received!')
    } catch (e) { setStatus('Error: ' + e.message) }
  }

  async function handleDeal() {
    if (!dealTerms.trim()) return
    try {
      await createContract(sessionId, me.id, {
        type:         dealType,
        target_id:    dealPublic ? null : (dealTarget || null),
        is_public:    dealPublic,
        terms:        dealTerms,
        bean_amount:  dealBeanAmt,
        bean_color:   dealBeanColor,
        cycle_id:     cycle?.id || null,
        status:       'proposed',
      })
      setDealTerms(''); setDealBeans(0); setStatus('Deal proposed!')
    } catch (e) { setStatus('Error: ' + e.message) }
  }

  async function handleAccuse() {
    if (!accuseTarget) return
    try {
      await createAccusation(sessionId, me.id, accuseTarget, cycle?.id || null)
      setAccuseTarget('')
      setStatus('Accusation filed!')
    } catch (e) { setStatus('Error: ' + e.message) }
  }

  async function handleMessage() {
    if (!msgText.trim()) return
    try {
      await postMessage(sessionId, me.id, me.color, msgText.trim())
      setMsgText('')
    } catch (e) { setStatus('Error: ' + e.message) }
  }

  async function respondToContract(contractId, accept) {
    await updateContractStatus(contractId, accept ? 'accepted' : 'voided')
    if (accept) await addContractParticipant(contractId, me.id)
    setStatus(accept ? 'Deal accepted!' : 'Deal declined')
    refresh()
  }

  async function handleDistChange(val) {
    await updatePointDistribution(me.id, val)
    setStatus(`Distribution updated: ${val}% to Team, ${100 - val}% Individual`)
    refresh()
  }

  return (
    <div className="player-view">
      <header className={`player-header color-bg-${me.color}`}>
        <div className="player-header-name">{me.display_name}</div>
        <div className="player-header-meta">
          <span className={`color-chip color-${me.color}`}>{me.color}</span>
          {me.is_spy && !me.is_exposed && <span className="spy-self-badge">🕵️ Spy</span>}
          {me.is_spy && me.is_exposed  && <span className="spy-self-badge exposed">🔓 Exposed</span>}
        </div>
        <div className="player-header-pts">{me.points} pts · #{myRank}</div>
      </header>

      {status && (
        <div className="status-banner" onClick={() => setStatus('')}>
          {status} <span className="dismiss">×</span>
        </div>
      )}

      {/* Accusation Window Alert */}
      {cycle?.accusation_window_open && (
        <div className="alert-banner">
          🗣 ACCUSATION WINDOW OPEN — File your accusation below!
        </div>
      )}

      {/* Latest Reconciliation Penalty */}
      {latestPenalty && !me.is_spy && (
        <div className="penalty-alert">
          <strong>Reconciliation Penalty:</strong> {latestPenalty.penalty_name}
        </div>
      )}

      {/* Open Deals Incoming */}
      {openForMe.length > 0 && (
        <div className="deals-alert">
          📬 {openForMe.length} deal proposal{openForMe.length > 1 ? 's' : ''} awaiting your response
        </div>
      )}

      <nav className="tab-nav">
        {TABS.map(t => (
          <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
            {t === 'deals' && openForMe.length > 0 && <span className="badge">{openForMe.length}</span>}
          </button>
        ))}
      </nav>

      {/* ── HOME TAB ── */}
      {tab === 'home' && (
        <div className="tab-content">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Individual Score</div>
              <div className="stat-value">{me.points} pts</div>
              <div className="stat-sub">Rank #{myRank} of {nonHost.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Team ({me.color})</div>
              <div className="stat-value">{teamTotals[me.color] || 0} pts</div>
            </div>
            {me.is_spy && (
              <div className="stat-card spy-card">
                <div className="stat-label">Black Ledger</div>
                <div className="stat-value">{me.black_points || 0} pts</div>
                <div className="stat-sub">{me.spy_penalty_active ? '−5% Penalty' : '+5% Bonus'}</div>
              </div>
            )}
          </div>

          <h3>My Beans</h3>
          <div className="bean-display">
            {STANDARD_BEAN_COLORS.map(c => (
              <div key={c} className={`bean-chip color-${c}`}>
                <span className="bean-count">{me[`bean_${c}`] || 0}</span>
                <span className="bean-label">{c}</span>
                <span className="bean-value">{BEAN_VALUES[c]}pt</span>
              </div>
            ))}
          </div>

          <h3>My Items</h3>
          {myItems.length === 0 ? <p className="muted">No Items.</p> : (
            <div className="item-list">
              {myItems.map(item => (
                <div key={item.id} className="item-card">
                  <span className="item-name">{item.name}</span>
                  {item.consequence_id && (
                    <span className="consequence-chip">{item.consequence_id}</span>
                  )}
                </div>
              ))}
            </div>
          )}

          <h3>My Powers</h3>
          {myPowers.length === 0 ? <p className="muted">No Powers.</p> : (
            <div className="power-list">
              {myPowers.map(pp => {
                const power = POWERS.find(p => p.id === pp.power_id)
                return (
                  <div key={pp.id} className="power-card">
                    <div className="power-name">{power?.name || pp.power_id}</div>
                    <div className="power-effect">{power?.effect}</div>
                    <div className="power-activation muted">{power?.activation}</div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Cycle Submission */}
          {cycle && !submitted && (
            <div className="submission-panel">
              <h3>📋 Cycle {cycle.number} Submission</h3>
              <label className="label">Direct Points Earned this Cycle</label>
              <input className="input" type="number" value={pointsDelta}
                onChange={e => setDelta(Number(e.target.value))} />
              <label className="label">Current Bean Counts</label>
              <div className="bean-inputs">
                {STANDARD_BEAN_COLORS.map(c => (
                  <div key={c} className="bean-input-row">
                    <label className={`color-${c}`}>{c}</label>
                    <input className="input input-sm" type="number" min={0}
                      value={beans[c]} onChange={e => setBeans(b => ({ ...b, [c]: Number(e.target.value) }))} />
                  </div>
                ))}
              </div>
              <input className="input" placeholder="Notes (optional)" value={subNotes}
                onChange={e => setSubNotes(e.target.value)} />
              <button className="btn btn-primary" onClick={handleSubmit}>Submit</button>
            </div>
          )}
          {submitted && <div className="submitted-msg">✅ Submission received for Cycle {cycle?.number}</div>}
        </div>
      )}

      {/* ── EVENTS TAB ── */}
      {tab === 'events' && (
        <div className="tab-content">
          <h2>Events — Act {activeAct?.number}</h2>
          <p className="muted">Select any Event to participate. Multiple events run concurrently. Events may be repeated within an Act.</p>
          {actPool.map(event => (
            <div key={event.id} className="event-card">
              <div className="event-header">
                <span className="event-name">{event.name}</span>
                <div className="event-tags">
                  {event.tags.map(t => <span key={t} className={`tag tag-${t}`}>{t.toUpperCase()}</span>)}
                </div>
              </div>
              <div className="event-desc">{event.description}</div>
            </div>
          ))}
          <h2>Bounty Board</h2>
          {BOUNTY_BOARD_GAMES.map(g => (
            <div key={g.id} className="event-card bounty">
              <div className="event-name">{g.name}</div>
              <div className="event-desc">{g.description}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── DEALS TAB ── */}
      {tab === 'deals' && (
        <div className="tab-content">
          <h2>Contracts, Challenges & Wagers</h2>

          {/* Incoming deals */}
          {openForMe.length > 0 && (
            <div className="incoming-deals">
              <h3>📬 Incoming ({openForMe.length})</h3>
              {openForMe.map(c => (
                <div key={c.id} className="contract-card incoming">
                  <div className="contract-type-badge">{c.type}</div>
                  <div className="contract-from">
                    from {players.find(p => p.id === c.initiator_id)?.display_name || '?'}
                  </div>
                  <div className="contract-terms">{c.terms || c.win_conditions}</div>
                  {c.bean_amount > 0 && (
                    <div className="contract-stake">Stake: {c.bean_amount} {c.bean_color} beans</div>
                  )}
                  <div className="contract-actions">
                    <button className="btn btn-success" onClick={() => respondToContract(c.id, true)}>Accept</button>
                    <button className="btn btn-ghost"   onClick={() => respondToContract(c.id, false)}>Decline</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Create new deal */}
          <h3>Propose New</h3>
          <div className="deal-form">
            <select className="input" value={dealType} onChange={e => setDealType(e.target.value)}>
              <option value="challenge">Challenge</option>
              <option value="contract">Contract</option>
              <option value="wager">Wager</option>
            </select>
            <label className="checkbox-row">
              <input type="checkbox" checked={dealPublic} onChange={e => setDealPublic(e.target.checked)} />
              Public (Bounty Board)
            </label>
            {!dealPublic && (
              <select className="input" value={dealTarget} onChange={e => setDealTarget(e.target.value)}>
                <option value="">Select target…</option>
                {nonHost.filter(p => p.id !== me.id).map(p => (
                  <option key={p.id} value={p.id}>{p.display_name} ({p.color})</option>
                ))}
              </select>
            )}
            <textarea className="input" placeholder="Terms / Win Conditions"
              value={dealTerms} onChange={e => setDealTerms(e.target.value)} rows={3} />
            <div className="stake-row">
              <input className="input input-sm" type="number" min={0} placeholder="Beans"
                value={dealBeanAmt} onChange={e => setDealBeans(Number(e.target.value))} />
              <select className="input input-sm" value={dealBeanColor}
                onChange={e => setDealBeanColor(e.target.value)}>
                {STANDARD_BEAN_COLORS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <button className="btn btn-primary" onClick={handleDeal}
              disabled={!dealTerms.trim()}>Propose</button>
          </div>

          {/* All my contracts */}
          <h3>My Deals ({myContracts.length})</h3>
          {myContracts.map(c => (
            <div key={c.id} className={`contract-card status-${c.status}`}>
              <div className="contract-meta">
                <span className="contract-type-badge">{c.type}</span>
                <span className={`status-chip ${c.status}`}>{c.status}</span>
              </div>
              <div className="contract-terms">{c.terms || c.win_conditions || '—'}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── ACCUSE TAB ── */}
      {tab === 'accuse' && (
        <div className="tab-content">
          <h2>Accusation</h2>
          <p className="muted">
            Correct: +{CORRECT_ACCUSATION_BONUS} pts. Wrong: −{WRONG_ACCUSATION_PENALTY} pts.
            Accusations can be filed at any time, but a mandatory window opens at every Reconciliation.
          </p>
          <select className="input" value={accuseTarget} onChange={e => setAccuseTarget(e.target.value)}>
            <option value="">Select a Player to accuse…</option>
            {nonHost.filter(p => p.id !== me.id && !p.is_exposed).map(p => (
              <option key={p.id} value={p.id}>{p.display_name} ({p.color})</option>
            ))}
          </select>
          <button className="btn btn-warning" onClick={handleAccuse} disabled={!accuseTarget}>
            File Accusation
          </button>

          <h3>My Accusations</h3>
          {accusations.filter(a => a.accuser_id === me.id).map(a => (
            <div key={a.id} className={`accusation-row ${a.correct === null ? '' : a.correct ? 'correct' : 'wrong'}`}>
              You accused: <strong>{players.find(p => p.id === a.accused_id)?.display_name || '?'}</strong>
              {a.correct === null && ' — pending'}
              {a.correct === true  && ' — ✓ Correct (+100 pts)'}
              {a.correct === false && ' — ✗ Wrong (−25 pts)'}
            </div>
          ))}
        </div>
      )}

      {/* ── CHECKLIST TAB ── */}
      {tab === 'checklist' && (
        <div className="tab-content">
          <h2>Photo Proof Challenge</h2>
          <p className="muted">Upload photos to complete the Checklist. One photo per prompt. Required prompts trigger a Penalty if not submitted.</p>
          {CHECKLIST_PROMPTS.map(prompt => {
            const sub = checklist.find(s => s.item_id === prompt.id)
            return (
              <div key={prompt.id} className={`checklist-item ${sub ? 'completed' : ''} ${prompt.required ? 'required' : ''}`}>
                <div className="checklist-header">
                  <span className="checklist-id">{prompt.id}</span>
                  {prompt.required && <span className="required-badge">REQUIRED</span>}
                  {prompt.intercolor && <span className="tag tag-intercolor">INTERCOLOR</span>}
                </div>
                <div className="checklist-text">{prompt.text}</div>
                {sub ? (
                  <div className="checklist-submitted">
                    ✅ Submitted {sub.verified === true ? '(Verified ✓)' : sub.verified === false ? '(Rejected ✗)' : '(Pending review)'}
                    {sub.photo_url && (
                      <a href={sub.photo_url} target="_blank" rel="noreferrer" className="photo-link">View Photo</a>
                    )}
                  </div>
                ) : (
                  <label className="btn btn-secondary btn-sm upload-btn">
                    {photoUploading ? 'Uploading…' : '📷 Upload Photo'}
                    <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }}
                      disabled={photoUploading}
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file || !me) return
                        setPhotoUploading(true)
                        try {
                          const url = await uploadChecklistPhoto(sessionId, me.id, prompt.id, file)
                          await submitChecklistPhoto(sessionId, me.id, prompt.id, url)
                          setStatus('Photo uploaded!')
                          refresh()
                        } catch (err) { setStatus('Upload failed: ' + err.message) }
                        finally { setPhotoUploading(false) }
                      }} />
                  </label>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* ── MESSAGES TAB ── */}
      {tab === 'messages' && (
        <div className="tab-content">
          <h2>Message Board</h2>
          <p className="muted">Messages attributed by Color only (not your name).</p>
          <div className="message-feed">
            {messages.map(m => (
              <div key={m.id} className={`message-row ${m.player_id === me.id ? 'mine' : ''} color-${m.color}`}>
                <span className={`msg-color-tag color-${m.color}`}>{m.color.toUpperCase()}</span>
                <span className="msg-content">{m.content}</span>
                <span className="msg-time">{new Date(m.created_at).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
          <div className="message-input-row">
            <input className="input" placeholder="Say something…" value={msgText}
              onChange={e => setMsgText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleMessage()} maxLength={200} />
            <button className="btn btn-primary" onClick={handleMessage} disabled={!msgText.trim()}>Send</button>
          </div>
        </div>
      )}

      {/* ── WOC TAB ── */}
      {tab === 'woc' && (
        <div className="tab-content">
          <h2>Wheel of Consequence</h2>
          <p className="muted">
            Select your Top 3 preferred Powers from the available pool.
            One will be randomly swapped for a Penalty. The Wheel decides — acceptance is mandatory.
          </p>
          <WheelOfConsequence
            sessionId={sessionId}
            cycleId={cycle?.id}
            playerId={me.id}
            availablePowerIds={[]}  // TODO: pass WoC pool from Host/session state
            onComplete={(result) => {
              setStatus(`WoC result: ${result.name || result.id}`)
              setTab('home')
              refresh()
            }}
          />
        </div>
      )}

      {/* ── SETTINGS TAB ── */}
      {tab === 'settings' && (
        <div className="tab-content">
          <h2>My Settings</h2>
          <div className="card">
            <label className="label">
              Point Distribution: {me.point_dist_team_pct ?? 50}% to Team · {100 - (me.point_dist_team_pct ?? 50)}% Individual
            </label>
            <input type="range" min={0} max={100} step={5}
              value={me.point_dist_team_pct ?? 50}
              onChange={e => handleDistChange(Number(e.target.value))} />
            <p className="muted">Default: 50/50. Odd numbers favor Team. Can be changed per-receipt during Reconciliation.</p>
          </div>
        </div>
      )}
    </div>
  )
}
