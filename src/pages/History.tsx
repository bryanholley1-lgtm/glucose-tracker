import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarSearch, Download, Plus, RotateCcw, Trash2 } from 'lucide-react'
import EntryRow from '../components/EntryRow'
import ConfirmDialog from '../components/ConfirmDialog'
import { MEAL_ICONS } from '../components/icons'
import { clearEntries, deleteEntry, useEntries, useUnit } from '../lib/storage'
import { formatGlucose, glucoseLevel, type GlucoseLevel } from '../lib/units'
import { MEAL_LABELS, type GlucoseEntry, type MealContext } from '../types'

const CSV_COLUMNS: [string, (e: GlucoseEntry) => string | number | undefined][] = [
  ['Reading time', (e) => e.timestamp],
  ['Logged at', (e) => e.loggedAt],
  ['Device', (e) => e.deviceType],
  ['Glucose (mg/dL)', (e) => e.glucose],
  ['Trend', (e) => e.trend],
  ['Meal context', (e) => MEAL_LABELS[e.mealContext]],
  ['Carbs (g)', (e) => e.carbs],
  ['Meal description', (e) => e.mealDescription],
  ['Rapid insulin (u)', (e) => e.rapidInsulin],
  ['Long insulin (u)', (e) => e.longInsulin],
  ['Oral medication', (e) => (e.oralMedTaken ? e.oralMedName ?? 'yes' : '')],
  ['Ketones (mmol/L)', (e) => e.ketones],
  ['A1C (%)', (e) => e.a1c],
  ['Systolic', (e) => e.systolic],
  ['Diastolic', (e) => e.diastolic],
  ['Heart rate', (e) => e.heartRate],
  ['Weight', (e) => (e.weight !== undefined ? `${e.weight} ${e.weightUnit ?? ''}` : undefined)],
  ['Exercise type', (e) => e.exerciseType],
  ['Exercise minutes', (e) => e.exerciseMinutes],
  ['Symptoms', (e) => e.symptoms.join('; ')],
  ['Notes', (e) => e.notes],
]

function csvCell(value: string | number | undefined): string {
  const s = value === undefined ? '' : String(value)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function exportCsv(entries: GlucoseEntry[]) {
  const rows = [CSV_COLUMNS.map(([h]) => h), ...entries.map((e) => CSV_COLUMNS.map(([, get]) => get(e)))]
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `glucose-history-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

const LEVEL_ORDER: GlucoseLevel[] = ['very-low', 'low', 'in-range', 'high', 'very-high']

export default function History() {
  const entries = useEntries()
  const unit = useUnit()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [context, setContext] = useState<MealContext | 'all'>('all')
  const [confirmClear, setConfirmClear] = useState(false)

  const filtered = useMemo(() => {
    const fromTime = from ? new Date(`${from}T00:00:00`).getTime() : -Infinity
    const toTime = to ? new Date(`${to}T23:59:59.999`).getTime() : Infinity
    return entries.filter((e) => {
      const t = new Date(e.timestamp).getTime()
      return t >= fromTime && t <= toTime && (context === 'all' || e.mealContext === context)
    })
  }, [entries, from, to, context])

  const groups = useMemo(() => {
    const map = new Map<string, GlucoseEntry[]>()
    for (const e of filtered) {
      const key = new Date(e.timestamp).toDateString()
      map.set(key, [...(map.get(key) ?? []), e])
    }
    return [...map.entries()]
  }, [filtered])

  const summary = useMemo(() => {
    if (!filtered.length) return null
    const values = filtered.map((e) => e.glucose)
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const inRange = values.filter((v) => v >= 70 && v <= 180).length
    return { mean, tir: (inRange / values.length) * 100, days: groups.length }
  }, [filtered, groups.length])

  const hasFilters = Boolean(from || to || context !== 'all')
  const [[todayKey, yesterdayKey]] = useState(() => [new Date().toDateString(), new Date(Date.now() - 86400000).toDateString()])

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Logbook</div>
          <h1>History</h1>
          <p className="page-sub">Every reading you've logged. Select a reading to see its full details.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-outline" disabled={!filtered.length} onClick={() => exportCsv(filtered)}>
            <Download size={16} /> Export CSV
          </button>
          <Link to="/log" className="btn btn-primary">
            <Plus size={17} strokeWidth={2.5} /> Log reading
          </Link>
        </div>
      </div>

      {entries.length === 0 ? (
        <section className="card empty-state">
          <span className="empty-icon">
            <CalendarSearch size={24} />
          </span>
          <h3>Your logbook is empty</h3>
          <p>Readings you log will appear here, organised by day, so you can review and export them.</p>
          <Link to="/log" className="btn btn-primary">
            <Plus size={17} /> Log your first reading
          </Link>
        </section>
      ) : (
        <div className="stagger">
          <section className="card summary-strip">
            <div className="summary-item">
              <span className="eyebrow">Readings</span>
              <strong className="num">{filtered.length}</strong>
            </div>
            <div className="summary-item">
              <span className="eyebrow">Days</span>
              <strong className="num">{summary?.days ?? 0}</strong>
            </div>
            <div className="summary-item">
              <span className="eyebrow">Average</span>
              <strong className="num">
                {summary ? formatGlucose(summary.mean, unit) : '—'}
                <small>{unit}</small>
              </strong>
            </div>
            <div className="summary-item">
              <span className="eyebrow">In range</span>
              <strong className="num" style={{ color: summary && summary.tir >= 70 ? 'var(--c-ok)' : undefined }}>
                {summary ? Math.round(summary.tir) : '—'}
                <small>%</small>
              </strong>
            </div>
          </section>

          <section className="card toolbar">
            <div className="field">
              <label className="label" htmlFor="from">
                From
              </label>
              <input id="from" className="input" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="field">
              <label className="label" htmlFor="to">
                To
              </label>
              <input id="to" className="input" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className="field" style={{ flex: '1 1 320px' }}>
              <span className="label">Context</span>
              <div className="chip-row">
                <button type="button" className={`chip ${context === 'all' ? 'active' : ''}`} style={{ height: 40 }} onClick={() => setContext('all')}>
                  All
                </button>
                {(Object.keys(MEAL_LABELS) as MealContext[]).map((m) => {
                  const Icon = MEAL_ICONS[m]
                  return (
                    <button key={m} type="button" className={`chip ${context === m ? 'active' : ''}`} style={{ height: 40 }} onClick={() => setContext(m)}>
                      <Icon size={14} />
                      {MEAL_LABELS[m]}
                    </button>
                  )
                })}
              </div>
            </div>
            {hasFilters && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setFrom('')
                  setTo('')
                  setContext('all')
                }}
              >
                <RotateCcw size={15} /> Reset
              </button>
            )}
          </section>

          {filtered.length === 0 ? (
            <section className="card empty-state">
              <span className="empty-icon">
                <CalendarSearch size={24} />
              </span>
              <h3>No matching readings</h3>
              <p>Try widening the date range or choosing a different context.</p>
            </section>
          ) : (
            <div className="day-groups">
              {groups.map(([key, dayEntries]) => {
                const date = new Date(key)
                const label = key === todayKey ? 'Today' : key === yesterdayKey ? 'Yesterday' : date.toLocaleDateString(undefined, { weekday: 'long' })
                const dayAvg = dayEntries.reduce((s, e) => s + e.glucose, 0) / dayEntries.length
                const counts = LEVEL_ORDER.map((lvl) => ({ lvl, n: dayEntries.filter((e) => glucoseLevel(e.glucose) === lvl).length }))
                return (
                  <section key={key} className="card day">
                    <div className="day-head">
                      <div className="day-title">
                        <h3>{label}</h3>
                        <span className="muted" style={{ fontSize: '0.85rem' }}>
                          {date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      <div className="day-meta">
                        <span className="mini-tir" aria-hidden>
                          {counts.map(({ lvl, n }) => (n ? <i key={lvl} className={`lvl-${lvl}`} style={{ flexGrow: n }} /> : null))}
                        </span>
                        <span className="num">
                          {dayEntries.length} reading{dayEntries.length === 1 ? '' : 's'} · avg {formatGlucose(dayAvg, unit)} {unit}
                        </span>
                      </div>
                    </div>
                    <ul className="entry-list">
                      {dayEntries.map((e) => (
                        <EntryRow key={e.id} entry={e} unit={unit} onDelete={deleteEntry} />
                      ))}
                    </ul>
                  </section>
                )
              })}
            </div>
          )}

          <div className="danger-zone">
            <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--c-low)' }} onClick={() => setConfirmClear(true)}>
              <Trash2 size={14} /> Delete all data
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title={`Delete all ${entries.length} readings?`}
        message="This permanently erases your entire logbook from this device. Consider exporting a CSV first."
        confirmLabel="Delete everything"
        onConfirm={() => {
          setConfirmClear(false)
          clearEntries()
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  )
}
