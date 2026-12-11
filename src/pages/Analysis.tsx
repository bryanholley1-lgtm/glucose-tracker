import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChartSpline, Clock3, Plus, ShieldAlert, Sparkles, Sun, Target, UtensilsCrossed, Wheat } from 'lucide-react'
import GlucoseChart from '../components/GlucoseChart'
import DailyPatternChart from '../components/DailyPatternChart'
import TimeInRange from '../components/TimeInRange'
import RecommendationCard from '../components/RecommendationCard'
import { SEVERITY_LABELS } from '../components/icons'
import { useEntries, useUnit } from '../lib/storage'
import { TIME_OF_DAY_LABELS, computeStats, filterByDays, hourlyProfile, type TimeOfDay } from '../lib/analysis'
import { generateRecommendations, type Severity } from '../lib/recommendations'
import { formatGlucose, glucoseLevel } from '../lib/units'
import type { GlucoseUnit, MealContext } from '../types'

const PERIODS: { label: string; days: number | null }[] = [
  { label: '7D', days: 7 },
  { label: '14D', days: 14 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: 'All', days: null },
]

const BAR_MAX = 300

interface BarItem {
  key: string
  label: string
  sub?: string
  value: number | null
  target?: number
  ok?: boolean
  note?: string
}

function BarList({ items, unit }: { items: BarItem[]; unit: GlucoseUnit }) {
  return (
    <div className="bar-list">
      {items.map((it) => (
        <div key={it.key} className={`bar-row ${it.value !== null ? `lvl-${glucoseLevel(it.value)}` : ''}`}>
          <span className="bar-row-label">
            {it.label}
            {it.sub && <small>{it.sub}</small>}
          </span>
          <span className="bar-track">
            {it.value !== null && <span className="bar-fill" style={{ width: `${Math.min(100, (it.value / BAR_MAX) * 100)}%` }} />}
            {it.target !== undefined && <span className="bar-target" style={{ left: `${(it.target / BAR_MAX) * 100}%` }} title="Target" />}
          </span>
          <span className="bar-value num">
            {it.value !== null ? formatGlucose(it.value, unit) : <span className="faint">—</span>}
            <small>{it.note ?? (it.value !== null ? unit : 'no data')}</small>
          </span>
        </div>
      ))}
    </div>
  )
}

export default function Analysis() {
  const entries = useEntries()
  const unit = useUnit()
  const [days, setDays] = useState<number | null>(14)

  const periodEntries = useMemo(() => filterByDays(entries, days), [entries, days])
  const stats = useMemo(() => computeStats(periodEntries), [periodEntries])
  const profile = useMemo(() => hourlyProfile(periodEntries), [periodEntries])
  const recs = useMemo(() => (stats ? generateRecommendations(stats, (v) => `${formatGlucose(v, unit)} ${unit}`) : []), [stats, unit])
  const f = (v: number) => formatGlucose(v, unit)

  const counts = recs.reduce<Partial<Record<Severity, number>>>((acc, r) => ({ ...acc, [r.severity]: (acc[r.severity] ?? 0) + 1 }), {})
  const periodLabel = days === null ? 'all time' : `the last ${days} days`

  const mealItems: BarItem[] = stats
    ? ([
        ['fasting', 'Fasting', stats.fastingAvg, 130, `${f(80)}-${f(130)}`],
        ['before_meal', 'Before meals', stats.beforeMealAvg, 130, `${f(80)}-${f(130)}`],
        ['after_meal', 'After meals', stats.afterMealAvg, 180, `< ${f(180)}`],
        ['bedtime', 'Bedtime', stats.bedtimeAvg, 150, `${f(90)}-${f(150)}`],
      ] as [MealContext, string, number | null, number, string][]).map(([key, label, value, target, goal]) => ({
        key,
        label,
        sub: `Goal ${goal}`,
        value,
        target,
      }))
    : []

  const todItems: BarItem[] = stats
    ? (Object.keys(TIME_OF_DAY_LABELS) as TimeOfDay[]).map((k) => ({
        key: k,
        label: TIME_OF_DAY_LABELS[k].split(' (')[0],
        sub: TIME_OF_DAY_LABELS[k].match(/\((.*)\)/)?.[1],
        value: stats.timeOfDay[k].mean,
        target: 180,
        note: stats.timeOfDay[k].count ? `${Math.round(stats.timeOfDay[k].highPct)}% high` : undefined,
      }))
    : []

  const carbItems: BarItem[] = stats
    ? stats.carbBuckets.map((b) => ({
        key: b.label,
        label: b.label,
        sub: `${b.meals} meal${b.meals === 1 ? '' : 's'}`,
        value: b.avgResponse,
        target: 180,
        note: b.avgResponse !== null ? 'after meal' : b.meals ? 'no follow-up' : 'no data',
      }))
    : []

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Insights</div>
          <h1>Your glucose, decoded</h1>
          <p className="page-sub">Patterns, targets and diet guidance generated from the readings you've logged.</p>
        </div>
        <div className="segmented" role="group" aria-label="Analysis period">
          {PERIODS.map((p) => (
            <button key={p.label} type="button" className={days === p.days ? 'active' : ''} onClick={() => setDays(p.days)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {!stats ? (
        <section className="card empty-state">
          <span className="empty-icon">
            <Sparkles size={24} />
          </span>
          <h3>{entries.length === 0 ? 'No readings yet' : 'Nothing in this period'}</h3>
          <p>{entries.length === 0 ? 'Log a few readings and your personalised insights will appear here.' : 'Choose a longer period to analyse your earlier readings.'}</p>
          <Link to="/log" className="btn btn-primary">
            <Plus size={17} /> Log a reading
          </Link>
        </section>
      ) : (
        <div className="stagger">
          <section className="hero insight-hero">
            <span className="eyebrow">Summary · {periodLabel}</span>
            <h2>
              You spent{' '}
              <em className={stats.pctInRange >= 70 ? '' : 'warn'}>{Math.round(stats.pctInRange)}% of the time in range</em>
              {stats.pctInRange >= 70 ? ', meeting the 70% goal.' : `, short of the 70% goal.`}{' '}
              {stats.afterMealAvg !== null && stats.afterMealAvg > 180
                ? 'After-meal spikes are your biggest opportunity.'
                : stats.fastingAvg !== null && stats.fastingAvg > 130
                  ? 'Morning fasting levels are your biggest opportunity.'
                  : stats.lowCount > 0
                    ? 'Watch out for low readings.'
                    : 'Keep up the great work.'}
            </h2>
            <div className="metric-row">
              <div className="metric">
                <span>Average glucose</span>
                <strong className="num">
                  {f(stats.mean)}
                  <small>{unit}</small>
                </strong>
                <em>{stats.count} readings</em>
              </div>
              <div className="metric">
                <span>Estimated A1C</span>
                <strong className="num">{stats.gmi.toFixed(1)}%</strong>
                <em className={stats.gmi < 7 ? 'ok' : 'bad'}>{stats.latestA1c !== null ? `Lab: ${stats.latestA1c}%` : 'Goal < 7%'}</em>
              </div>
              <div className="metric">
                <span>Variability (CV)</span>
                <strong className="num">{stats.cv.toFixed(0)}%</strong>
                <em className={stats.cv <= 36 ? 'ok' : 'bad'}>{stats.cv <= 36 ? 'Stable' : 'Elevated'}</em>
              </div>
              <div className="metric">
                <span>Range</span>
                <strong className="num">
                  {f(stats.min)}–{f(stats.max)}
                </strong>
                <em>Lowest to highest</em>
              </div>
              <div className="metric">
                <span>Lows / Highs</span>
                <strong className="num">
                  {stats.lowCount} / {stats.highCount}
                </strong>
                <em className={stats.lowCount === 0 ? 'ok' : 'bad'}>{stats.lowCount === 0 ? 'No lows' : 'Lows detected'}</em>
              </div>
            </div>
          </section>

          <div className="an-grid">
            <section className="card span-5">
              <div className="card-head">
                <div className="card-title">
                  <span className="card-icon">
                    <Target size={16} />
                  </span>
                  <div>
                    <h2>Time in ranges</h2>
                    <div className="card-sub">International consensus targets</div>
                  </div>
                </div>
              </div>
              <TimeInRange stats={stats} unit={unit} />
            </section>

            <section className="card span-7">
              <div className="card-head">
                <div className="card-title">
                  <span className="card-icon">
                    <Clock3 size={16} />
                  </span>
                  <div>
                    <h2>Daily pattern</h2>
                    <div className="card-sub">Hourly average with min-max band, all days overlaid</div>
                  </div>
                </div>
              </div>
              <DailyPatternChart profile={profile} unit={unit} height={290} />
            </section>

            <section className="card span-12">
              <div className="card-head">
                <div className="card-title">
                  <span className="card-icon">
                    <ChartSpline size={16} />
                  </span>
                  <div>
                    <h2>Glucose trend</h2>
                    <div className="card-sub">Every reading in {periodLabel}, colour-coded by range</div>
                  </div>
                </div>
              </div>
              <GlucoseChart entries={periodEntries} unit={unit} height={280} />
            </section>

            <section className="card span-4">
              <div className="card-head">
                <div className="card-title">
                  <span className="card-icon">
                    <UtensilsCrossed size={16} />
                  </span>
                  <div>
                    <h2>By meal context</h2>
                    <div className="card-sub">Average vs. ADA target</div>
                  </div>
                </div>
              </div>
              <BarList items={mealItems} unit={unit} />
              {stats.postMealRise !== null && (
                <p className="card-note">
                  Average rise after meals: <strong className="num">{f(Math.max(0, stats.postMealRise))} {unit}</strong>
                </p>
              )}
            </section>

            <section className="card span-4">
              <div className="card-head">
                <div className="card-title">
                  <span className="card-icon">
                    <Sun size={16} />
                  </span>
                  <div>
                    <h2>By time of day</h2>
                    <div className="card-sub">When your glucose runs highest</div>
                  </div>
                </div>
              </div>
              <BarList items={todItems} unit={unit} />
            </section>

            <section className="card span-4">
              <div className="card-head">
                <div className="card-title">
                  <span className="card-icon">
                    <Wheat size={16} />
                  </span>
                  <div>
                    <h2>Carbs vs. response</h2>
                    <div className="card-sub">After-meal glucose by meal size</div>
                  </div>
                </div>
              </div>
              {stats.carbBuckets.every((b) => b.meals === 0) ? (
                <p className="muted" style={{ fontSize: '0.88rem' }}>
                  Log carbohydrates with your readings to see how meal size affects your glucose.
                </p>
              ) : (
                <BarList items={carbItems} unit={unit} />
              )}
              {stats.avgCarbsPerMeal !== null && (
                <p className="card-note">
                  Average per meal: <strong className="num">{Math.round(stats.avgCarbsPerMeal)} g carbs</strong>
                </p>
              )}
            </section>
          </div>

          <div className="rec-section-head">
            <div>
              <div className="eyebrow" style={{ marginBottom: 6 }}>
                Personalised guidance
              </div>
              <h2>Diet recommendations</h2>
            </div>
            <div className="rec-counts">
              {(['urgent', 'warning', 'info', 'good'] as Severity[]).map((s) =>
                counts[s] ? (
                  <span key={s} className={`pill tone-${s}`}>
                    {counts[s]} {SEVERITY_LABELS[s].toLowerCase()}
                  </span>
                ) : null,
              )}
            </div>
          </div>

          <div className="rec-list">
            {recs.map((rec) => (
              <RecommendationCard key={rec.id} rec={rec} />
            ))}
          </div>

          <div className="banner tone-warning" style={{ marginTop: 24 }}>
            <ShieldAlert size={18} />
            <span>
              <strong>Not medical advice.</strong> Guidance is generated from American Diabetes Association targets and your logged data. Always consult your doctor, diabetes educator or dietitian before changing your diet, medication or insulin.
            </span>
          </div>
        </div>
      )}
    </>
  )
}