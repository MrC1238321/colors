import { useState, useEffect } from 'react'
import { castPetitionVote, getPetitionVotes } from '../lib/supabase'
import { checkPetitionPassed } from '../lib/gameEngine'

export default function PetitionVote({ sessionId, cycleId, spy, initiatorId, voterId, totalPlayers }) {
  const [votes, setVotes]     = useState([])
  const [myVote, setMyVote]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [status, setStatus]   = useState('')

  useEffect(() => {
    async function load() {
      const v = await getPetitionVotes(cycleId, spy.id)
      setVotes(v)
      const mine = v.find(vote => vote.voter_id === voterId)
      setMyVote(mine?.vote ?? null)
      setLoading(false)
    }
    load()
  }, [cycleId, spy.id, voterId])

  async function vote(val) {
    try {
      await castPetitionVote(sessionId, cycleId, spy.id, initiatorId, voterId, val)
      setMyVote(val)
      const updated = await getPetitionVotes(cycleId, spy.id)
      setVotes(updated)
      setStatus('Vote cast!')
    } catch (e) { setStatus('Error: ' + e.message) }
  }

  if (loading) return null

  const yesVotes  = votes.filter(v => v.vote).length
  const noVotes   = votes.filter(v => !v.vote).length
  const totalVotes = votes.length
  const passed    = checkPetitionPassed(votes, totalPlayers)

  return (
    <div className="petition-card">
      <div className="petition-header">
        <span className="petition-title">🗳 Spy Restoration Petition</span>
        <span className="petition-spy">
          {spy.display_name} ({spy.color}) — restore 5% penalty?
        </span>
      </div>
      <p className="muted">
        Majority required ({Math.floor(totalPlayers / 2) + 1} votes).
        Initiated by: {initiatorId === spy.id ? `${spy.display_name} (self-petition)` : 'another Player'}.
      </p>

      <div className="petition-tally">
        <span className="vote-yes">✓ Yes: {yesVotes}</span>
        <span className="vote-no">✗ No: {noVotes}</span>
        <span className="vote-total">({totalVotes}/{totalPlayers} voted)</span>
      </div>

      {totalVotes >= totalPlayers * 0.5 && (
        <div className={`petition-result ${passed ? 'passed' : 'failed'}`}>
          {passed ? '✅ PETITION PASSED — Penalty removed' : '❌ PETITION FAILED — Penalty remains'}
        </div>
      )}

      {myVote === null && (
        <div className="petition-actions">
          <button className="btn btn-success" onClick={() => vote(true)}>✓ Restore</button>
          <button className="btn btn-danger"  onClick={() => vote(false)}>✗ Keep Penalty</button>
        </div>
      )}
      {myVote !== null && (
        <div className="muted">Your vote: {myVote ? '✓ Restore' : '✗ Keep Penalty'}</div>
      )}
      {status && <p className="muted">{status}</p>}
    </div>
  )
}
