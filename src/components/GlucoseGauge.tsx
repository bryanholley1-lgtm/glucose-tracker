import { formatGlucose } from '../lib/units'
import type { GlucoseUnit } from '../types'

const MIN = 40
const MAX = 350
const START = 135
const SWEEP = 270
const SIZE = 210
const C = SIZE / 2
const R = 88

const SEGMENTS: [number, number, string][] = [
  [MIN, 54, 'var(--c-vlow)'],
  [54, 70, 'var(--c-low)'],
  [70, 180, 'var(--c-ok)'],
  [180, 250, 'var(--c-high)'],
  [250, MAX, 'var(--c-vhigh)'],
]

const angle = (v: number) => START + ((Math.min(MAX, Math.max(MIN, v)) - MIN) / (MAX - MIN)) * SWEEP

function point(deg: number, r = R) {
  const rad = (deg * Math.PI) / 180
  return [C + r * Math.cos(rad), C + r * Math.sin(rad)]
}

function arc(a1: number, a2: number) {
  const [x1, y1] = point(a1)
  const [x2, y2] = point(a2)
  return `M ${x1} ${y1} A ${R} ${R} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${x2} ${y2}`
}

export default function GlucoseGauge({ value, average, unit }: { value: number; average: number | null; unit: GlucoseUnit }) {
  const [mx, my] = point(angle(value))
  const labels = [70, 180].map((v) => ({ v, pos: point(angle(v), R - 22) }))

  return (
    <div className="gauge" aria-hidden>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <defs>
          <filter id="gauge-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>
        <path className="gauge-track" d={arc(START, START + SWEEP)} fill="none" strokeWidth="14" strokeLinecap="round" />
        {SEGMENTS.map(([from, to, color]) => (
          <path key={from} d={arc(angle(from) + 1.2, angle(to) - 1.2)} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" opacity={0.9} />
        ))}
        {average !== null && (() => {
          const [ax1, ay1] = point(angle(average), R - 12)
          const [ax2, ay2] = point(angle(average), R + 12)
          return <line x1={ax1} y1={ay1} x2={ax2} y2={ay2} stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 3" />
        })()}
        <g className="gauge-labels">
          {labels.map(({ v, pos }) => (
            <text key={v} x={pos[0]} y={pos[1]} textAnchor="middle" dominantBaseline="middle">
              {formatGlucose(v, unit)}
            </text>
          ))}
        </g>
        <circle cx={mx} cy={my} r="11" fill="#fff" opacity="0.5" filter="url(#gauge-glow)" />
        <circle cx={mx} cy={my} r="8" fill="#fff" />
        <circle cx={mx} cy={my} r="3.5" fill="#23206b" />
      </svg>
      <div className="gauge-center">
        {average !== null ? (
          <>
            <span>7-day avg</span>
            <strong className="num">{formatGlucose(average, unit)}</strong>
            <span>{unit}</span>
          </>
        ) : (
          <span>No 7-day data</span>
        )}
      </div>
    </div>
  )
}
