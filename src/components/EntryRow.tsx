import { useState, type ReactNode } from 'react'
import {
  Activity,
  ChevronDown,
  Clock,
  Droplets,
  Footprints,
  HeartPulse,
  NotebookPen,
  Pill,
  Scale,
  Syringe,
  Trash2,
  TriangleAlert,
  Utensils,
  FlaskConical,
} from 'lucide-react'
import ConfirmDialog from './ConfirmDialog'
import { DEVICE_ICONS, MEAL_ICONS, TREND_ICONS } from './icons'
import { formatDateTime, formatTime } from '../lib/format'
import { formatGlucose, glucoseLevel } from '../lib/units'
import { DEVICE_LABELS, MEAL_LABELS, TREND_LABELS, type GlucoseEntry, type GlucoseUnit } from '../types'

export default function EntryRow({
  entry,
  unit,
  onDelete,
  showDate = false,
}: {
  entry: GlucoseEntry
  unit: GlucoseUnit
  onDelete?: (id: string) => void
  showDate?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const level = glucoseLevel(entry.glucose)
  const MealIcon = MEAL_ICONS[entry.mealContext]
  const TrendIcon = entry.trend ? TREND_ICONS[entry.trend] : null
  const DeviceIcon = DEVICE_ICONS[entry.deviceType]

  const details: { icon: typeof Clock; label: string; value: ReactNode; wide?: boolean }[] = [
    { icon: Clock, label: 'Reading taken', value: formatDateTime(entry.timestamp) },
    { icon: DeviceIcon, label: 'Device', value: DEVICE_LABELS[entry.deviceType] },
  ]
  if (entry.trend) details.push({ icon: TREND_ICONS[entry.trend], label: 'Trend', value: TREND_LABELS[entry.trend] })
  details.push({ icon: MealIcon, label: 'Meal context', value: MEAL_LABELS[entry.mealContext] })
  if (entry.carbs !== undefined) details.push({ icon: Utensils, label: 'Carbs', value: `${entry.carbs} g` })
  if (entry.mealDescription) details.push({ icon: Utensils, label: 'Meal', value: entry.mealDescription })
  if (entry.rapidInsulin !== undefined) details.push({ icon: Syringe, label: 'Rapid insulin', value: `${entry.rapidInsulin} units` })
  if (entry.longInsulin !== undefined) details.push({ icon: Syringe, label: 'Long insulin', value: `${entry.longInsulin} units` })
  if (entry.oralMedTaken) details.push({ icon: Pill, label: 'Oral medication', value: entry.oralMedName ?? 'Taken' })
  if (entry.ketones !== undefined) details.push({ icon: FlaskConical, label: 'Ketones', value: `${entry.ketones} mmol/L` })
  if (entry.a1c !== undefined) details.push({ icon: Droplets, label: 'A1C', value: `${entry.a1c}%` })
  if (entry.systolic !== undefined) details.push({ icon: HeartPulse, label: 'Blood pressure', value: `${entry.systolic}/${entry.diastolic} mmHg` })
  if (entry.heartRate !== undefined) details.push({ icon: Activity, label: 'Heart rate', value: `${entry.heartRate} bpm` })
  if (entry.weight !== undefined) details.push({ icon: Scale, label: 'Weight', value: `${entry.weight} ${entry.weightUnit ?? ''}` })
  if (entry.exerciseType || entry.exerciseMinutes !== undefined)
    details.push({
      icon: Footprints,
      label: 'Exercise',
      value: [entry.exerciseType, entry.exerciseMinutes !== undefined && `${entry.exerciseMinutes} min`].filter(Boolean).join(' · '),
    })
  if (entry.symptoms.length) details.push({ icon: TriangleAlert, label: 'Symptoms', value: entry.symptoms.join(', '), wide: true })
  if (entry.notes) details.push({ icon: NotebookPen, label: 'Notes', value: entry.notes, wide: true })
  details.push({ icon: Clock, label: 'Logged', value: formatDateTime(entry.loggedAt) })

  const date = new Date(entry.timestamp)

  return (
    <li className={`entry ${open ? 'open' : ''}`}>
      <button type="button" className="entry-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="entry-time">
          <strong className="num">{formatTime(entry.timestamp)}</strong>
          <span>{showDate ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
        </span>
        <span className={`entry-value lvl-${level}`}>
          <span className="bar" />
          <span>
            <strong className="num">{formatGlucose(entry.glucose, unit)}</strong>
            <small>{unit}</small>
          </span>
        </span>
        <span className="entry-tags">
          <span className="tag">
            <MealIcon size={13} />
            {MEAL_LABELS[entry.mealContext]}
          </span>
          {TrendIcon && (
            <span className="tag">
              <TrendIcon size={13} />
              {TREND_LABELS[entry.trend!]}
            </span>
          )}
          {entry.carbs !== undefined && (
            <span className="tag num">
              <Utensils size={13} />
              {entry.carbs} g
            </span>
          )}
          {(entry.rapidInsulin !== undefined || entry.longInsulin !== undefined) && (
            <span className="tag num">
              <Syringe size={13} />
              {[entry.rapidInsulin !== undefined && `${entry.rapidInsulin}u`, entry.longInsulin !== undefined && `${entry.longInsulin}u basal`]
                .filter(Boolean)
                .join(' + ')}
            </span>
          )}
          {entry.symptoms.length > 0 && (
            <span className="tag">
              <TriangleAlert size={13} />
              {entry.symptoms.length} symptom{entry.symptoms.length > 1 ? 's' : ''}
            </span>
          )}
        </span>
        <ChevronDown size={18} className="entry-chevron" />
      </button>
      <div className="entry-panel">
        <div>
          <div className="entry-panel-inner">
            <dl className="kv-grid">
              {details.map(({ icon: Icon, label, value, wide }) => (
                <div key={label} className={wide ? 'wide' : ''}>
                  <dt>
                    <Icon size={12} />
                    {label}
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {onDelete && (
              <div className="entry-panel-actions">
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirming(true)} tabIndex={open ? 0 : -1}>
                  <Trash2 size={14} />
                  Delete reading
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {onDelete && (
        <ConfirmDialog
          open={confirming}
          title="Delete this reading?"
          message={`The ${formatGlucose(entry.glucose, unit)} ${unit} reading from ${formatDateTime(entry.timestamp)} will be permanently removed.`}
          onConfirm={() => {
            setConfirming(false)
            onDelete(entry.id)
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </li>
  )
}
