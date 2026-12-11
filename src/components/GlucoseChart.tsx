import { useId } from 'react'
import { Area, AreaChart, CartesianGrid, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { LineChart as LineChartIcon } from 'lucide-react'
import { LEVEL_LABELS, fromMgdl, formatGlucose, glucoseLevel, type GlucoseLevel } from '../lib/units'
import { formatDateTime } from '../lib/format'
import { MEAL_LABELS, type GlucoseEntry, type GlucoseUnit, type MealContext } from '../types'

const LEVEL_COLORS: Record<GlucoseLevel, string> = {
  'very-low': 'var(--c-vlow)',
  low: 'var(--c-low)',
  'in-range': 'var(--c-ok)',
  high: 'var(--c-high)',
  'very-high': 'var(--c-vhigh)',
}

interface Point {
  t: number
  glucose: number
  mgdl: number
  context: MealContext
}

export default function GlucoseChart({ entries, unit, height = 280 }: { entries: GlucoseEntry[]; unit: GlucoseUnit; height?: number }) {
  const gradientId = `glucose${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  if (entries.length < 2) {
    return (
      <div className="chart-empty" style={{ height }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <LineChartIcon size={18} /> Log at least two readings to see your trend
        </span>
      </div>
    )
  }

  const data: Point[] = [...entries]
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .map((e) => ({ t: new Date(e.timestamp).getTime(), glucose: fromMgdl(e.glucose, unit), mgdl: e.glucose, context: e.mealContext }))
  const step = unit === 'mmol/L' ? 3 : 50
  const yMax = Math.ceil((Math.max(...data.map((d) => d.glucose), fromMgdl(200, unit)) * 1.05) / step) * step
  const yTicks = Array.from({ length: yMax / step + 1 }, (_, i) => i * step)
  const spanDays = (data[data.length - 1].t - data[0].t) / 86400000
  const showDots = data.length <= 120

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: -14 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <ReferenceArea y1={fromMgdl(70, unit)} y2={fromMgdl(180, unit)} fill="var(--c-ok)" fillOpacity={0.07} ifOverflow="extendDomain" />
          <ReferenceLine y={fromMgdl(180, unit)} stroke="var(--c-high)" strokeDasharray="4 4" strokeOpacity={0.6} />
          <ReferenceLine y={fromMgdl(70, unit)} stroke="var(--c-low)" strokeDasharray="4 4" strokeOpacity={0.6} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            tickMargin={10}
            tickFormatter={(t: number) =>
              new Date(t).toLocaleString(undefined, spanDays > 1.5 ? { month: 'short', day: 'numeric' } : { hour: 'numeric' })
            }
            tick={{ fontSize: 11, fill: 'var(--muted)' }}
          />
          <YAxis domain={[0, yMax]} ticks={yTicks} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
          <Tooltip
            cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Point | undefined
              if (!active || !p) return null
              const level = glucoseLevel(p.mgdl)
              return (
                <div className="chart-tooltip">
                  <div className="muted">{formatDateTime(new Date(p.t).toISOString())}</div>
                  <div className="tt-value">
                    <strong className="num">{formatGlucose(p.mgdl, unit)}</strong>
                    <span className="muted">{unit}</span>
                    <span className={`pill lvl-${level}`} style={{ marginLeft: 6 }}>
                      {LEVEL_LABELS[level]}
                    </span>
                  </div>
                  <div className="muted" style={{ marginTop: 4 }}>
                    {MEAL_LABELS[p.context]}
                  </div>
                </div>
              )
            }}
          />
          <Area
            type="monotone"
            dataKey="glucose"
            stroke="var(--primary)"
            strokeWidth={2.2}
            fill={`url(#${gradientId})`}
            animationDuration={900}
            dot={
              showDots
                ? (props: { cx?: number; cy?: number; index?: number; payload?: Point }) => (
                    <circle
                      key={props.index}
                      cx={props.cx}
                      cy={props.cy}
                      r={3.2}
                      fill={props.payload ? LEVEL_COLORS[glucoseLevel(props.payload.mgdl)] : 'var(--primary)'}
                      stroke="var(--surface)"
                      strokeWidth={1.5}
                    />
                  )
                : false
            }
            activeDot={{ r: 6, stroke: 'var(--surface)', strokeWidth: 3, fill: 'var(--primary)' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
