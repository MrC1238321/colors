import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { COLORS } from '../lib/constants'

const TEAM_KEYS = ['red', 'orange', 'green', 'blue', 'purple', 'black']
const TEAM_LABELS = {
  red: 'Red', orange: 'Orange', green: 'Green',
  blue: 'Blue', purple: 'Purple', black: 'Spies',
}
const TEAM_COLORS_HEX = {
  red: '#ff2244', orange: '#ff8800', green: '#00ff88',
  blue: '#2299ff', purple: '#cc44ff', black: '#c0c0c0',
}

function buildChartData(history) {
  return history.map((snap) => ({
    label:  snap.label,
    red:    snap.team_red,
    orange: snap.team_orange,
    green:  snap.team_green,
    blue:   snap.team_blue,
    purple: snap.team_purple,
    black:  snap.team_black,
  }))
}

export default function TeamLineChart({ history = [] }) {
  const data = buildChartData(history)

  if (data.length === 0) {
    return <div className="chart-empty">No rounds completed yet.</div>
  }

  const activeTeams = TEAM_KEYS.filter((k) => {
    return data.some((d) => d[k] > 0)
  })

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
          }}
        />
        <Legend
          wrapperStyle={{ color: '#8888aa', fontSize: 13 }}
          formatter={(value) => TEAM_LABELS[value] || value}
        />
        {activeTeams.map((key) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            name={key}
            stroke={TEAM_COLORS_HEX[key]}
            strokeWidth={key === 'black' ? 2 : 3}
            dot={{ fill: TEAM_COLORS_HEX[key], r: 4 }}
            activeDot={{ r: 7 }}
            strokeDasharray={key === 'black' ? '6 3' : undefined}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
