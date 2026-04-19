import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getSession, getPlayers, addPlayer, claimPlayer } from '../lib/supabase'
import { generateToken } from '../lib/gameEngine'
import { PLAYER_COLORS, COLORS } from '../lib/constants'

export default function JoinView() {
  const { sessionId } = useParams()
  const navigate      = useNavigate()
  const [session, setSession]       = useState(null)
  const [players, setPlayers]       = useState([])
  const [name, setName]             = useState('')
  const [color, setColor]           = useState('')
  const [loading, setLoading]       = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState('')

  useEffect(() => {
    async function load() {
      try {
        const [s, p] = await Promise.all([getSession(sessionId), getPlayers(sessionId)])
        setSession(s); setPlayers(p)
      } catch { setError('Session not found.') }
      finally { setLoading(false) }
    }
    load()
  }, [sessionId])

  const takenColors   = players.map(p => p.color)
  const availColors   = PLAYER_COLORS.filter(c => !takenColors.includes(c))

  async function handleJoin() {
    if (!name.trim() || !color) return
    setSubmitting(true); setError('')
    try {
      const token  = generateToken()
      const player = await addPlayer(sessionId, name.trim(), color)
      await claimPlayer(player.id, name.trim(), token)
      localStorage.setItem(`player_id_${sessionId}`, player.id)
      localStorage.setItem(`player_token_${sessionId}`, token)
      navigate(`/play/${sessionId}`)
    } catch (e) {
      setError(e.message.includes('unique') ? 'That name is already taken.' : 'Failed to join. Try again.')
    } finally { setSubmitting(false) }
  }

  if (loading) return <div className="loading">Loading…</div>

  return (
    <div className="join-view">
      <div className="join-inner">
        <div className="logo-title">CHROMATIC</div>
        <div className="logo-sub">JOIN THE GAME</div>
        <p className="muted">Session: <strong>{session?.join_code}</strong></p>

        <div className="card">
          <label className="label">Your Name</label>
          <input className="input" placeholder="Display name" value={name}
            onChange={e => setName(e.target.value)} maxLength={20} />

          <label className="label">Pick Your Color</label>
          <div className="color-picker">
            {PLAYER_COLORS.map(c => {
              const taken = takenColors.includes(c)
              return (
                <button key={c}
                  className={`color-option color-${c} ${color === c ? 'selected' : ''} ${taken ? 'taken' : ''}`}
                  style={{ background: COLORS[c]?.hex }}
                  onClick={() => !taken && setColor(c)}
                  disabled={taken}>
                  {COLORS[c]?.label}
                  {taken && ' ✗'}
                </button>
              )
            })}
          </div>

          {availColors.length === 0 && <p className="error-msg">All colors taken!</p>}

          {error && <p className="error-msg">{error}</p>}

          <button className="btn btn-primary" onClick={handleJoin}
            disabled={submitting || !name.trim() || !color || availColors.length === 0}>
            {submitting ? 'Joining…' : 'Join Game'}
          </button>
        </div>

        <div className="join-players">
          <p className="muted">Already joined ({players.filter(p => !p.is_host).length}):</p>
          {players.filter(p => !p.is_host).map(p => (
            <span key={p.id} className={`joined-chip color-${p.color}`}>{p.display_name}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
