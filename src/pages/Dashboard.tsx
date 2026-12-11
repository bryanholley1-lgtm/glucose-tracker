import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Activity, ArrowRight, ChartSpline, ClipboardList, Droplet, Gauge, ListChecks, PencilLine, Plus, Sparkles, Target, Waves } from 'lucide-react'
import HeroReading from '../components/HeroReading'
import StatTile from '../components/StatTile'
import GlucoseChart from '../components/GlucoseChart'
import TimeInRange from '../components/TimeInRange'
import EntryRow from '../components/EntryRow'
import Toast from '../components/Toast'
import { REC_ICONS } from '../components/icons'
import { deleteEntry, useEntries, useUnit } from '../lib/storage'
import { computeStats, dailyAverages, filterByDays } from '../lib/analysis'
import { generateRecommendations } from '../lib/recommendations'
import { formatGlucose } from '../lib/units'
import { loadSampleData } from '../lib/sampleData'

const CHART_PERIODS = [
  { label: '24h', days: 1 },
  { label: '7d', days: 7 },
  { label: '14d', days: 14 },
  { label: '30d', days: 30 },
]

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return 'Good evening'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function Dashboard() {
  const entries = useEntries()
  const unit = useUnit()
  const location = useLocation()
  const navigate = useNavigate()
  const [savedId] = useState((location.state as { savedId?: string } | null)?.savedId)
  const [showSaved, setShowSaved] = useState(Boolean(savedId))
  const [chartDays, setChartDays] = useState(7)

  useEffect(() => {
    if (!savedId) return
    navigate('.', { replace: true, state: null })
    const timer = setTimeout(() => setShowSaved(false), 3500)
    return () => clearTimeout(timer)
  }, [savedId, navigate])

  const week = useMemo(() => filterByDays(entries, 7), [entries])
  const stats = useMemo(() => computeStats(week), [week])
  const spark = useMemo(() => dailyAverages(entries, 7), [entries])
  const chartEntries = useMemo(() => filterByDays(entries, chartDays), [entries, chartDays])
  const insights = useMemo(() => {
    const s = computeStats(filterByDays(entries, 14))
    return s ? generateRecommendations(s, (v) => `${formatGlucose(v, unit)} ${unit}`).filter((r) => r.id !== 'foundation').slice(0, 3) : []
  }, [entries, unit])

  const latest = entries[0]
  const [today] = useState(() => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{today}</div>
          <h1>{greeting()}</h1>
          <p className="page-sub">
            {latest ? "Here's how your glucose is trending this week." : 'Start logging to unlock your personal glucose insights.'}
          </p>
        </div>
        <div className="page-actions">
          {entries.length > 0 && (
            <Link to="/analysis" className="btn btn-outline">
              <Sparkles size={16} /> View insights
            </Link>
          )}
          <Link to="/log" className="btn btn-primary">
            <Plus size={17} strokeWidth={2.5} /> Log reading
          </Link>
        </div>
      </div>

      <div className="dash-grid stagger">
        <div className={stats ? 'span-8' : 'span-12'}>
          <HeroReading entry={latest} average={stats?.mean ?? null} unit={unit} justSaved={showSaved && latest?.id === savedId} onLoadSample={loadSampleData} />
        </div>

        {stats && (
          <section className="card span-4">
            <div className="card-head" style={{ marginBottom: 16 }}>
              <div className="card-title">
                <span className="card-icon">
                  <Target size={16} />
                </span>
                <div>
                  <h2>Time in range</h2>
                  <div className="card-sub">Last 7 days</div>
                </div>
              </div>
            </div>
            <TimeInRange stats={stats} unit={unit} />
          </section>
        )}

        {stats && (
          <>
            <StatTile
              className="span-3"
              label="Average glucose"
              value={formatGlucose(stats.mean, unit)}
              unit={unit}
              sub="7-day daily average"
              icon={Droplet}
              tone="tone-info"
              spark={spark}
            />
            <StatTile
              className="span-3"
              label="Estimated A1C"
              value={`${stats.gmi.toFixed(1)}%`}
              sub={stats.gmi < 7 ? 'Below 7% goal' : 'Goal: under 7%'}
              icon={Gauge}
              tone={stats.gmi < 7 ? 'tone-good' : stats.gmi < 8 ? 'tone-warning' : 'tone-urgent'}
            />
            <StatTile
              className="span-3"
              label="Variability"
              value={`${stats.cv.toFixed(0)}%`}
              sub={stats.cv <= 36 ? 'Stable (goal ≤ 36%)' : 'High (goal ≤ 36%)'}
              icon={Waves}
              tone={stats.cv <= 36 ? 'tone-good' : 'tone-warning'}
            />
            <StatTile
              className="span-3"
              label="Readings"
              value={String(stats.count)}
              sub={`${(stats.count / Math.min(7, stats.days)).toFixed(1)} per day`}
              icon={Activity}
              tone="tone-info"
            />

            <section className="card span-12">
              <div className="card-head">
                <div className="card-title">
                  <span className="card-icon">
                    <ChartSpline size={16} />
                  </span>
                  <div>
                    <h2>Glucose trend</h2>
                    <div className="chart-legend">
                      <span>
                        <span className="legend-band" /> Target range {formatGlucose(70, unit)}-{formatGlucose(180, unit)} {unit}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="segmented" role="group" aria-label="Chart period">
                  {CHART_PERIODS.map((p) => (
                    <button key={p.label} type="button" className={chartDays === p.days ? 'active' : ''} onClick={() => setChartDays(p.days)}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <GlucoseChart entries={chartEntries} unit={unit} height={300} />
            </section>
          </>
        )}

        {entries.length > 0 && (
          <section className="card span-7">
            <div className="card-head">
              <div className="card-title">
                <span className="card-icon">
                  <ClipboardList size={16} />
                </span>
                <div>
                  <h2>Recent readings</h2>
                  <div className="card-sub">{entries.length} total logged</div>
                </div>
              </div>
              <Link to="/history" className="link-btn">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <ul className="entry-list">
              {entries.slice(0, 5).map((e) => (
                <EntryRow key={e.id} entry={e} unit={unit} onDelete={deleteEntry} showDate />
              ))}
            </ul>
          </section>
        )}

        {entries.length > 0 && (
          <section className="card span-5">
            <div className="card-head">
              <div className="card-title">
                <span className="card-icon">
                  <Sparkles size={16} />
                </span>
                <div>
                  <h2>Top insights</h2>
                  <div className="card-sub">Based on your last 14 days</div>
                </div>
              </div>
              <Link to="/analysis" className="link-btn">
                All insights <ArrowRight size={14} />
              </Link>
            </div>
            {insights.length ? (
              <div className="insight-list">
                {insights.map((rec) => {
                  const Icon = REC_ICONS[rec.id] ?? Sparkles
                  return (
                    <Link key={rec.id} to="/analysis" className={`insight-item tone-${rec.severity}`}>
                      <span className="insight-icon">
                        <Icon size={17} />
                      </span>
                      <span>
                        <h4>{rec.title}</h4>
                        <p>{rec.reason}</p>
                      </span>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <p className="muted">Log a few more readings to unlock personalised insights.</p>
            )}
          </section>
        )}

        {entries.length === 0 &&
          [
            { icon: PencilLine, title: 'Log in seconds', text: 'Enter glucose, carbs, insulin and vitals straight from your CGM or meter.' },
            { icon: ChartSpline, title: 'See the patterns', text: 'Time in range, estimated A1C, variability and daily trends at a glance.' },
            { icon: ListChecks, title: 'Eat smarter', text: 'Diet guidance tailored to your readings, based on ADA standards of care.' },
          ].map(({ icon: Icon, title, text }) => (
            <section key={title} className="card span-4">
              <span className="stat-icon tone-info" style={{ width: 40, height: 40, borderRadius: 12, marginBottom: 14 }}>
                <Icon size={19} />
              </span>
              <h3 style={{ marginBottom: 6 }}>{title}</h3>
              <p className="muted" style={{ fontSize: '0.88rem' }}>
                {text}
              </p>
            </section>
          ))}
      </div>

      {showSaved && <Toast message="Reading saved to your history" />}
    </>
  )
}
