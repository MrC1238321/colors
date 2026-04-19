import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { COLORS } from '../lib/constants'

function buildPlayerChartData(history, players) {
  return history.map((snap) => {
    const row = { label: snap.label }
    const pts = snap.player_points || {}
    players.filter((p) => !p.is_host).forEach((p) => {
      row[p.id] = pts[p.id] || 0
    })
    return row
  })
}

export default function PlayerLineChart({ history = [], players = [] }) {
  const gamePlayers = players.filter((p) => !p.is_host)
  const data = buildPlayerChartData(history, gamePlayers)

  if (data.length === 0) {
    return <div className="chart-empty">No rounds completed yet.</div>
  }

  return (
    <ResponsiveContainer width="100%" height={420}>
      <LineChart data={data} margin={{ top: 20, right: 40, left: 0, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
        <XAxis
          dataKey="label"
          tick={{ fill: '#8888aa', fontSize: 11 }}
          axisLine={{ stroke: 'rgba(255,255,255,0.15)' }}
        />
        <YAxis
          tick={{ fill: '#8888aa', fontSize: 11 }}
          axisLine={{ stroke: 'rgba(255,255,255,0.15)' }}
        />
        <Tooltip
          contentStyle={{
            background: '#12121e',
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: 8,
            color: '#f0f0ff',
            fontSize: 11,
          }}
          formatter={(value, name) => {
            const player = gamePlayers.find((p) => p.id === name)
            return [value, player?.display_name || name]
          }}
        />
        {gamePlayers.map((p) => (
          <Line
            key={p.id}
            type="monotone"
            dataKey={p.id}
            stroke={COLORS[p.color]?.hex || '#ffffff'}
            strokeWidth={1.5}
            dot={false}
            activeDot={{ r: 5 }}
            opacity={0.85}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
