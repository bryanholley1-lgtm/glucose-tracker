import { useId } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { HourlyPoint } from '../lib/analysis'
import { fromMgdl, formatGlucose } from '../lib/units'
import type { GlucoseUnit } from '../types'

const hourLabel = (h: number) => (h === 0 ? '12am' : h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h - 12}pm`)

export default function DailyPatternChart({ profile, unit, height = 260 }: { profile: HourlyPoint[]; unit: GlucoseUnit; height?: number }) {
  const gradientId = `band${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const data = profile.map((p) => ({
    hour: p.hour,
    mean: p.mean !== null ? fromMgdl(p.mean, unit) : null,
    band: p.range ? [fromMgdl(p.range[0], unit), fromMgdl(p.range[1], unit)] : null,
    raw: p,
  }))
  const step = unit === 'mmol/L' ? 3 : 50
  const peak = Math.max(fromMgdl(200, unit), ...profile.filter((p) => p.range).map((p) => fromMgdl(p.range![1], unit)))
  const yMax = Math.ceil((peak * 1.05) / step) * step
  const yTicks = Array.from({ length: yMax / step + 1 }, (_, i) => i * step)

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: -14 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.06} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <ReferenceArea y1={fromMgdl(70, unit)} y2={fromMgdl(180, unit)} fill="var(--c-ok)" fillOpacity={0.07} />
          <XAxis
            dataKey="hour"
            type="number"
            domain={[0, 23]}
            ticks={[0, 3, 6, 9, 12, 15, 18, 21]}
            tickFormatter={hourLabel}
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            tick={{ fontSize: 11, fill: 'var(--muted)' }}
          />
          <YAxis domain={[0, yMax]} ticks={yTicks} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
          <Tooltip
            cursor={{ stroke: 'var(--border-strong)' }}
            content={({ active, payload }) => {
              const p = (payload?.[0]?.payload as { raw: HourlyPoint } | undefined)?.raw
              if (!active || !p || p.mean === null) return null
              return (
                <div className="chart-tooltip">
                  <div className="muted">
                    {hourLabel(p.hour)} - {hourLabel((p.hour + 1) % 24)}
                  </div>
                  <div className="tt-value">
                    <strong className="num">{formatGlucose(p.mean, unit)}</strong>
                    <span className="muted">{unit} avg</span>
                  </div>
                  <div className="muted num" style={{ marginTop: 4 }}>
                    Range {formatGlucose(p.range![0], unit)}-{formatGlucose(p.range![1], unit)} · {p.count} reading{p.count > 1 ? 's' : ''}
                  </div>
                </div>
              )
            }}
          />
          <Area type="monotone" dataKey="band" stroke="none" fill={`url(#${gradientId})`} connectNulls activeDot={false} animationDuration={900} />
          <Line
            type="monotone"
            dataKey="mean"
            stroke="var(--primary)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: 'var(--primary)', stroke: 'var(--surface)', strokeWidth: 1.5 }}
            activeDot={{ r: 6, stroke: 'var(--surface)', strokeWidth: 3 }}
            connectNulls
            animationDuration={900}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
