import { Link } from 'react-router-dom'
import { Check, Clock, HeartPulse, Plus, Sparkles, Syringe, Utensils, Footprints, Pill } from 'lucide-react'
import GlucoseGauge from './GlucoseGauge'
import { DEVICE_ICONS, MEAL_ICONS, TREND_ICONS } from './icons'
import { formatDateTime, relativeTime } from '../lib/format'
import { LEVEL_LABELS, formatGlucose, glucoseLevel } from '../lib/units'
import { DEVICE_LABELS, MEAL_LABELS, TREND_LABELS, type GlucoseEntry, type GlucoseUnit } from '../types'

export default function HeroReading({
  entry,
  average,
  unit,
  justSaved,
  onLoadSample,
}: {
  entry: GlucoseEntry | undefined
  average: number | null
  unit: GlucoseUnit
  justSaved: boolean
  onLoadSample: () => void
}) {
  if (!entry) {
    return (
      <section className="hero">
        <div className="hero-empty">
          <span className="eyebrow">Welcome to Lumen</span>
          <h2>Understand your glucose. Eat with confidence.</h2>
          <p>Log readings from your CGM or meter and get clear trends, time-in-range and personalised diet guidance.</p>
          <div className="row">
            <Link to="/log" className="btn btn-white btn-lg">
              <Plus size={18} /> Log your first reading
            </Link>
            <button type="button" className="btn btn-glass btn-lg" onClick={onLoadSample}>
              <Sparkles size={17} /> Explore with sample data
            </button>
          </div>
        </div>
      </section>
    )
  }

  const level = glucoseLevel(entry.glucose)
  const TrendIcon = entry.trend ? TREND_ICONS[entry.trend] : null
  const MealIcon = MEAL_ICONS[entry.mealContext]
  const DeviceIcon = DEVICE_ICONS[entry.deviceType]

  const details: { icon: typeof Clock; text: string }[] = [{ icon: MealIcon, text: MEAL_LABELS[entry.mealContext] }]
  if (entry.carbs !== undefined) details.push({ icon: Utensils, text: `${entry.carbs} g carbs` })
  if (entry.rapidInsulin !== undefined) details.push({ icon: Syringe, text: `${entry.rapidInsulin}u rapid` })
  if (entry.longInsulin !== undefined) details.push({ icon: Syringe, text: `${entry.longInsulin}u basal` })
  if (entry.oralMedTaken) details.push({ icon: Pill, text: entry.oralMedName ?? 'Oral med' })
  if (entry.systolic !== undefined) details.push({ icon: HeartPulse, text: `${entry.systolic}/${entry.diastolic} mmHg` })
  if (entry.exerciseMinutes !== undefined) details.push({ icon: Footprints, text: `${entry.exerciseMinutes} min ${entry.exerciseType ?? ''}`.trim() })
  details.push({ icon: DeviceIcon, text: DEVICE_LABELS[entry.deviceType].split(' (')[0] })

  return (
    <section className="hero">
      <div className="hero-grid">
        <div>
          <div className="hero-top">
            <span className="eyebrow">Latest reading</span>
            {justSaved && (
              <span className="hero-pill saved">
                <Check size={13} strokeWidth={3} /> Saved
              </span>
            )}
          </div>
          <div className="hero-value">
            <span className="hero-number num">{formatGlucose(entry.glucose, unit)}</span>
            <span className="hero-unit">{unit}</span>
          </div>
          <div className="hero-status">
            <span className={`hero-level lvl-${level}`}>{LEVEL_LABELS[level]}</span>
            {TrendIcon && (
              <span className="hero-trend">
                <TrendIcon size={16} /> {TREND_LABELS[entry.trend!]}
              </span>
            )}
          </div>
          <p className="hero-when">
            {formatDateTime(entry.timestamp)} <span>· {relativeTime(entry.timestamp)}</span>
          </p>
          <div className="hero-details">
            {details.map(({ icon: Icon, text }) => (
              <span key={text} className="hero-detail">
                <Icon size={14} />
                {text}
              </span>
            ))}
          </div>
        </div>
        <GlucoseGauge value={entry.glucose} average={average} unit={unit} />
      </div>
    </section>
  )
}
