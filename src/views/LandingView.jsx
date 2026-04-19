import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createSession, createActs, getSessionByCode } from '../lib/supabase'
import { generateJoinCode, generateToken, calcSpyCount } from '../lib/gameEngine'

export default function LandingView() {
  const navigate = useNavigate()
  const [mode, setMode]           = useState(null) // 'create' | 'join' | 'display'
  const [code, setCode]           = useState('')
  const [playerCount, setCount]   = useState(15)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')

  const spyPreview = calcSpyCount(playerCount)

  async function handleCreate() {
    setLoading(true); setError('')
    try {
      const joinCode  = generateJoinCode()
      const hostToken = generateToken()
      const spyCount  = calcSpyCount(playerCount)
      const session   = await createSession(joinCode, hostToken, spyCount)
      await createActs(session.id)
      localStorage.setItem(`host_token_${session.id}`, hostToken)
      navigate(`/host/${session.id}`)
    } catch (e) {
      setError('Failed to create session. Check your Supabase connection.')
    } finally { setLoading(false) }
  }

  async function handleJoin(dest) {
    if (!code.trim()) return
    setLoading(true); setError('')
    try {
      const session = await getSessionByCode(code.trim())
      navigate(dest === 'display' ? `/display/${session.id}` : `/join/${session.id}`)
    } catch {
      setError('Session not found. Double-check the code.')
    } finally { setLoading(false) }
  }

  return (
    <div className="landing">
      <div className="landing-inner">
        <div className="logo-block">
          <div className="logo-title">CHROMATIC</div>
          <div className="logo-sub">THE PARTY GAME</div>
        </div>

        {!mode && (
          <div className="btn-group-vertical">
            <button className="btn btn-primary" onClick={() => setMode('create')}>⚡ HOST — CREATE SESSION</button>
            <button className="btn btn-secondary" onClick={() => setMode('join')}>🎮 PLAYER — JOIN GAME</button>
            <button className="btn btn-ghost" onClick={() => setMode('display')}>📺 DISPLAY / LEADERBOARD</button>
          </div>
        )}

        {mode === 'create' && (
          <div className="card">
            <h2>Create New Session</h2>
            <p className="muted">You will be the Game Host.</p>
            <label className="label">Expected Players</label>
            <input className="input" type="number" min={4} max={30} value={playerCount}
              onChange={e => setCount(Number(e.target.value))} />
            <p className="muted" style={{ marginTop: 4 }}>
              Spy count: <strong>{spyPreview}</strong> (round({playerCount} × 0.33))
            </p>
            <button className="btn btn-primary" onClick={handleCreate} disabled={loading}>
              {loading ? 'Creating…' : 'Create Session'}
            </button>
            <button className="btn btn-ghost mt-sm" onClick={() => setMode(null)}>← Back</button>
          </div>
        )}

        {(mode === 'join' || mode === 'display') && (
          <div className="card">
            <h2>{mode === 'join' ? 'Join Game' : 'Open Display'}</h2>
            <p className="muted">Enter the 6-character session code from your Host.</p>
            <input className="input" placeholder="e.g. AB4X9Z" value={code}
              onChange={e => setCode(e.target.value.toUpperCase())} maxLength={6} />
            <button className="btn btn-primary"
              onClick={() => handleJoin(mode)} disabled={loading || code.length < 4}>
              {loading ? 'Finding…' : mode === 'join' ? 'Join Game' : 'Open Display'}
            </button>
            <button className="btn btn-ghost mt-sm" onClick={() => setMode(null)}>← Back</button>
          </div>
        )}

        {error && <div className="error-msg">{error}</div>}
        <div className="landing-hint">April 18, 2026 · Color Party</div>
      </div>
    </div>
  )
}
