import { useId } from 'react'

export default function Sparkline({ values, width = 88, height = 30 }: { values: (number | null)[]; width?: number; height?: number }) {
  const id = `spark${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const points = values.map((v, i) => (v === null ? null : { i, v })).filter((p): p is { i: number; v: number } => p !== null)
  if (points.length < 2) return null

  const vs = points.map((p) => p.v)
  const min = Math.min(...vs)
  const max = Math.max(...vs)
  const span = max - min || 1
  const x = (i: number) => (i / (values.length - 1)) * width
  const y = (v: number) => height - 3 - ((v - min) / span) * (height - 6)

  const line = points.map((p, k) => `${k ? 'L' : 'M'} ${x(p.i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ')
  const area = `${line} L ${x(points[points.length - 1].i)} ${height} L ${x(points[0].i)} ${height} Z`
  const last = points[points.length - 1]

  return (
    <svg className="sparkline" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--c, var(--primary))" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--c, var(--primary))" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="var(--c, var(--primary))" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(last.i)} cy={y(last.v)} r="2.6" fill="var(--c, var(--primary))" />
    </svg>
  )
}
