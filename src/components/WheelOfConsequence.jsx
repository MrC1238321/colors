import { useState } from 'react'
import { POWERS, PENALTIES } from '../lib/constants'
import { resolveWocSpin } from '../lib/gameEngine'
import { logWocSpin, grantPower } from '../lib/supabase'

// WheelOfConsequence — Player selects Top 3 from available Powers,
// one is replaced with a random Penalty, wheel spins, result auto-assigned.
export default function WheelOfConsequence({
  sessionId, cycleId, playerId, availablePowerIds = [], onComplete,
}) {
  const [phase, setPhase]     = useState('select')  // select | spinning | result
  const [selected, setSelected] = useState([])
  const [spinResult, setResult] = useState(null)
  const [finalChoices, setChoices] = useState([])
  const [spinning, setSpinning]   = useState(false)
  const [error, setError]         = useState('')

  const availablePowers = availablePowerIds.length > 0
    ? POWERS.filter(p => availablePowerIds.includes(p.id))
    : POWERS  // fallback: full pool

  function toggleSelect(powerId) {
    if (selected.includes(powerId)) {
      setSelected(s => s.filter(id => id !== powerId))
    } else if (selected.length < 3) {
      setSelected(s => [...s, powerId])
    }
  }

  async function handleSpin() {
    if (selected.length !== 3) return
    setPhase('spinning')
    setSpinning(true)

    // Resolve the spin
    const { finalChoices: fc, result, resultType } = resolveWocSpin(selected)
    setChoices(fc)

    // Animate spin delay
    await new Promise(r => setTimeout(r, 2500))

    setResult({ ...result, resultType })
    setSpinning(false)

    // Find which one was replaced with penalty
    const replacedIdx = fc.findIndex(c => c.type === 'penalty' || PENALTIES.find(p => p.id === c.id))
    const replacedWith = fc[replacedIdx]?.id || fc[replacedIdx]

    // Log to DB
    try {
      await logWocSpin(
        sessionId, cycleId, playerId,
        selected,
        typeof replacedWith === 'object' ? replacedWith.id : replacedWith,
        typeof result === 'object' ? result.id : result,
        resultType
      )
      // If result is a Power, grant it
      if (resultType === 'power') {
        await grantPower(sessionId, playerId, result.id || result)
      }
    } catch (e) { setError('Failed to save spin: ' + e.message) }

    setPhase('result')
  }

  function getLabel(choice) {
    if (!choice) return '?'
    if (typeof choice === 'string') {
      const power = POWERS.find(p => p.id === choice)
      return power?.name || choice
    }
    if (choice.type === 'penalty') return `⚠ ${choice.name}`
    return POWERS.find(p => p.id === choice.id)?.name || choice.id || '?'
  }

  return (
    <div className="woc-container">
      <h3 className="woc-title">🎡 Wheel of Consequence</h3>

      {phase === 'select' && (
        <>
          <p className="muted">
            Select your Top 3 Powers from the available pool.
            One will be randomly replaced with a Penalty before the spin.
            You must accept the result.
          </p>
          <p className="woc-selected-count">
            Selected: {selected.length} / 3
          </p>
          <div className="woc-power-grid">
            {availablePowers.map(p => (
              <button
                key={p.id}
                className={`woc-power-btn ${selected.includes(p.id) ? 'selected' : ''}`}
                onClick={() => toggleSelect(p.id)}
                disabled={!selected.includes(p.id) && selected.length >= 3}
              >
                <div className="woc-power-name">{p.name}</div>
                <div className="woc-power-id">{p.id}</div>
              </button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={handleSpin} disabled={selected.length !== 3}>
            🎡 Spin ({selected.length}/3 selected)
          </button>
        </>
      )}

      {phase === 'spinning' && (
        <div className="woc-spinning">
          <div className="woc-wheel-display">
            {finalChoices.map((choice, i) => (
              <div key={i} className={`woc-wheel-slot ${choice.type === 'penalty' ? 'penalty' : 'power'}`}>
                {getLabel(choice)}
              </div>
            ))}
          </div>
          <div className="woc-spin-indicator">
            {spinning ? '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏ Spinning…' : 'Resolving…'}
          </div>
        </div>
      )}

      {phase === 'result' && spinResult && (
        <div className={`woc-result ${spinResult.resultType === 'penalty' ? 'penalty' : 'power'}`}>
          <div className="woc-result-label">
            {spinResult.resultType === 'penalty' ? '⚠ PENALTY' : '✨ POWER'}
          </div>
          <div className="woc-result-name">
            {spinResult.name || POWERS.find(p => p.id === spinResult.id)?.name || spinResult.id}
          </div>
          <div className="woc-result-effect">
            {spinResult.effect || POWERS.find(p => p.id === spinResult.id)?.effect || '—'}
          </div>
          <p className="muted">This has been automatically assigned. Acceptance is mandatory.</p>
          {error && <p className="error-msg">{error}</p>}
          <button className="btn btn-primary" onClick={() => onComplete?.(spinResult)}>
            ✓ Accepted
          </button>
        </div>
      )}
    </div>
  )
}
