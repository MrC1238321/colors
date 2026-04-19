import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'react-router-dom'
import {
  getSession, getPlayers, getActs, getCycles, getItems,
  getMessages, getScoreHistory, getContracts,
  subscribeToSession, unsubscribe,
} from '../lib/supabase'
import {
  buildTeamLeaderboard, buildIndividualLeaderboard, calcTeamTotals,
} from '../lib/gameEngine'
import { COLORS, YELLOW_HEX } from '../lib/constants'
import TeamLineChart from '../components/TeamLineChart'
import PlayerLineChart from '../components/PlayerLineChart'

const VIEWS = ['leaderboard', 'team-chart', 'player-chart']
const ROTATE_MS = 30000

export default function DisplayView() {
  const { sessionId } = useParams()
  const [session, setSession]     = useState(null)
  const [players, setPlayers]     = useState([])
  const [acts, setActs]           = useState([])
  const [cycles, setCycles]       = useState([])
  const [items, setItems]         = useState([])
  const [messages, setMessages]   = useState([])
  const [history, setHistory]     = useState([])
  const [contracts, setContracts] = useState([])
  const [view, setView]           = useState(0)
  const [loading, setLoading]     = useState(true)
  const rotateRef = useRef(null)

  const refresh = useCallback(async () => {
    try {
      const [s, p, a, c, i, msg, h, oc] = await Promise.all([
        getSession(sessionId), getPlayers(sessionId), getActs(sessionId),
        getCycles(sessionId), getItems(sessionId), getMessages(sessionId),
        getScoreHistory(sessionId), getContracts(sessionId),
      ])
      setSession(s); setPlayers(p); setActs(a); setCycles(c)
      setItems(i); setMessages(msg); setHistory(h); setContracts(oc)
    } catch {}
    finally { setLoading(false) }
  }, [sessionId])

  useEffect(() => {
    refresh()
    const ch = subscribeToSession(sessionId, refresh)
    return () => unsubscribe(ch)
  }, [sessionId, refresh])

  // Auto-rotate views every 30s
  useEffect(() => {
    rotateRef.current = setInterval(() => {
      setView(v => (v + 1) % VIEWS.length)
    }, ROTATE_MS)
    return () => clearInterval(rotateRef.current)
  }, [])

  if (loading) return (
    <div className="display-loading">
      <div className="logo-title">CHROMATIC</div>
    </div>
  )

  const nonHost    = players.filter(p => !p.is_host)
  const teamBoard  = buildTeamLeaderboard(nonHost, session?.status === 'ended')
  const indBoard   = buildIndividualLeaderboard(nonHost)
  const allSpiesFound = session?.all_spies_found || false
  const activeCycle   = cycles.find(c => c.status === 'active' || c.status === 'reconciling')

  // Item → holder lookup (public view: Item name + holder, NOT powers)
  const itemsByHolder = {}
  nonHost.forEach(p => { itemsByHolder[p.id] = [] })
  items.filter(i => i.current_holder_id).forEach(i => {
    if (itemsByHolder[i.current_holder_id]) itemsByHolder[i.current_holder_id].push(i)
  })

  // Tactical Vest items: find vest holder and show all stored items
  // Backpack: show holder and overflow items

  const publicContracts = contracts.filter(c =>
    c.is_public && ['proposed','accepted','active'].includes(c.status))

  return (
    <div className="display-view">
      {/* Header */}
      <header className="display-header">
        <div className="display-title">CHROMATIC</div>
        <div className="display-meta">
          Code: <strong>{session?.join_code}</strong>
          {activeCycle && ` · Cycle ${activeCycle.number}`}
          {activeCycle?.accusation_window_open && (
            <span className="acc-window-indicator">🗣 ACCUSATION WINDOW OPEN</span>
          )}
        </div>
        <nav className="display-nav">
          {VIEWS.map((v, i) => (
            <button key={v} className={`display-nav-btn ${view === i ? 'active' : ''}`}
              onClick={() => { setView(i); clearInterval(rotateRef.current) }}>
              {v}
            </button>
          ))}
        </nav>
      </header>

      {/* ── LEADERBOARD VIEW ── */}
      {VIEWS[view] === 'leaderboard' && (
        <div className="display-content leaderboard-display">
          <div className="lb-columns">
            {/* Team Leaderboard */}
            <div className="lb-panel">
              <h2 className="lb-panel-title">TEAMS</h2>
              {teamBoard.map((team, i) => (
                <div key={team.color} className={`lb-team-row ${team.color === 'black' && allSpiesFound ? 'crossed-out' : ''}`}
                  style={{ borderColor: team.color === 'black' ? '#888' : COLORS[team.color]?.hex }}>
                  <span className="lb-rank">{i + 1}</span>
                  <span className="lb-team-name" style={{ color: team.color === 'black' ? '#888' : COLORS[team.color]?.hex }}>
                    {team.label.toUpperCase()}
                    {team.color === 'black' && allSpiesFound && ' ✗'}
                  </span>
                  <span className="lb-pts">{team.pts}</span>
                </div>
              ))}
            </div>

            {/* Individual Leaderboard */}
            <div className="lb-panel">
              <h2 className="lb-panel-title">INDIVIDUAL</h2>
              {indBoard.slice(0, 10).map((p, i) => {
                const playerItems = itemsByHolder[p.id] || []
                return (
                  <div key={p.id} className={`lb-player-row ${i < 3 ? 'top3' : ''}`}
                    style={{ borderLeft: `4px solid ${COLORS[p.color]?.hex}` }}>
                    <span className="lb-rank">{i + 1}</span>
                    <div className="lb-player-info">
                      <span className="lb-player-name">{p.name}</span>
                      {playerItems.length > 0 && (
                        <div className="lb-player-items">
                          {playerItems.map(item => (
                            <span key={item.id} className="lb-item-chip">
                              {item.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="lb-pts">{p.pts}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Message Board */}
          <div className="message-board-panel">
            <h2 className="lb-panel-title">📢 MESSAGE BOARD</h2>
            <div className="message-feed-display">
              {messages.slice(-8).map(m => (
                <div key={m.id} className={`msg-display-row color-${m.color}`}>
                  <span className={`msg-color-tag color-${m.color}`}>{m.color.toUpperCase()}</span>
                  <span className="msg-content">{m.content}</span>
                </div>
              ))}
              {messages.length === 0 && <p className="muted">No messages yet.</p>}
            </div>
          </div>

          {/* Bounty Board */}
          {publicContracts.length > 0 && (
            <div className="bounty-board-panel">
              <h2 className="lb-panel-title">🎯 BOUNTY BOARD</h2>
              {publicContracts.map(c => (
                <div key={c.id} className="bounty-row">
                  <span className={`bounty-type color-${nonHost.find(p => p.id === c.initiator_id)?.color}`}>
                    {c.type.toUpperCase()}
                  </span>
                  <span className="bounty-terms">{c.terms || c.win_conditions}</span>
                  {c.bean_amount > 0 && (
                    <span className="bounty-stake">{c.bean_amount} {c.bean_color}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TEAM CHART VIEW ── */}
      {VIEWS[view] === 'team-chart' && (
        <div className="display-content chart-display">
          <h2 className="chart-title">TEAM SCORES OVER TIME</h2>
          <TeamLineChart history={history} players={players} allSpiesFound={allSpiesFound} />
        </div>
      )}

      {/* ── PLAYER CHART VIEW ── */}
      {VIEWS[view] === 'player-chart' && (
        <div className="display-content chart-display">
          <h2 className="chart-title">INDIVIDUAL SCORES OVER TIME</h2>
          <PlayerLineChart history={history} players={players} />
        </div>
      )}
    </div>
  )
}
