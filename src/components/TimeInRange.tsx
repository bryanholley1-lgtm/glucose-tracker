import type { GlucoseStats } from '../lib/analysis'
import { formatGlucose } from '../lib/units'
import type { GlucoseUnit } from '../types'

export default function TimeInRange({ stats, unit }: { stats: GlucoseStats; unit: GlucoseUnit }) {
  const f = (v: number) => formatGlucose(v, unit)
  const rows = [
    { key: 'very-high', label: 'Very high', range: `Above ${f(250)}`, pct: stats.pctVeryHigh, goal: '< 5%' },
    { key: 'high', label: 'High', range: `${f(181)}-${f(250)}`, pct: stats.pctHigh, goal: '< 25%' },
    { key: 'in-range', label: 'In range', range: `${f(70)}-${f(180)} ${unit}`, pct: stats.pctInRange, goal: '> 70%' },
    { key: 'low', label: 'Low', range: `${f(54)}-${f(69)}`, pct: stats.pctLow, goal: '< 4%' },
    { key: 'very-low', label: 'Very low', range: `Below ${f(54)}`, pct: stats.pctVeryLow, goal: '< 1%' },
  ]

  return (
    <div className="tir">
      <div className="tir-bar" role="img" aria-label={`${Math.round(stats.pctInRange)}% of readings in range`}>
        {rows.map((r) =>
          r.pct > 0 ? <div key={r.key} className={`tir-seg lvl-${r.key}`} style={{ flexGrow: r.pct }} title={`${r.label}: ${r.pct.toFixed(1)}%`} /> : null,
        )}
      </div>
      <div className="tir-legend">
        {rows.map((r) => (
          <div key={r.key} className={`tir-row lvl-${r.key} ${r.key === 'in-range' ? 'primary' : ''}`}>
            <span className="dot" />
            <span className="tir-label">
              {r.label}
              <small>
                {r.range} · goal {r.goal}
              </small>
            </span>
            <span className="tir-pct num">{r.pct < 0.5 && r.pct > 0 ? '<1' : Math.round(r.pct)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}
