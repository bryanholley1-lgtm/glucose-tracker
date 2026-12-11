import { useId, useState } from 'react'
import type { FormEvent, KeyboardEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CircleAlert,
  Clock,
  Droplet,
  Footprints,
  HeartPulse,
  Minus,
  Save,
  Syringe,
  Utensils,
  type LucideIcon,
} from 'lucide-react'
import { DEVICE_ICONS, MEAL_ICONS, TREND_ICONS } from '../components/icons'
import { saveEntry, useUnit } from '../lib/storage'
import { LEVEL_LABELS, glucoseLevel, toMgdl } from '../lib/units'
import { formatDateTime, toDateTimeLocal } from '../lib/format'
import {
  DEVICE_LABELS,
  MEAL_LABELS,
  SYMPTOM_OPTIONS,
  TREND_LABELS,
  type DeviceType,
  type GlucoseEntry,
  type GlucoseUnit,
  type MealContext,
  type TrendArrow,
} from '../types'

interface FormState {
  timestamp: string
  deviceType: DeviceType
  glucose: string
  glucoseUnit: GlucoseUnit
  trend: TrendArrow | ''
  mealContext: MealContext
  carbs: string
  mealDescription: string
  rapidInsulin: string
  longInsulin: string
  oralMedTaken: boolean
  oralMedName: string
  ketones: string
  a1c: string
  systolic: string
  diastolic: string
  heartRate: string
  weight: string
  weightUnit: 'lb' | 'kg'
  exerciseType: string
  exerciseMinutes: string
  symptoms: string[]
  notes: string
}

type Errors = Partial<Record<keyof FormState, string>>

const GLUCOSE_LIMITS: Record<GlucoseUnit, [number, number]> = {
  'mg/dL': [20, 600],
  'mmol/L': [1.1, 33.3],
}

const DEVICE_HINTS: Record<DeviceType, string> = {
  cgm: 'Dexcom, Libre, Guardian',
  glucometer: 'Finger-stick meter',
  manual: 'Lab or other source',
}

const OPTIONAL_KEYS: (keyof FormState)[] = [
  'trend', 'carbs', 'mealDescription', 'rapidInsulin', 'longInsulin', 'ketones', 'a1c', 'systolic', 'heartRate', 'weight', 'exerciseMinutes', 'notes',
]

function optionalNumber(value: string): number | undefined {
  if (value.trim() === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

function checkRange(errors: Errors, key: keyof FormState, value: string, min: number, max: number, label: string) {
  if (value.trim() === '') return
  const n = Number(value)
  if (!Number.isFinite(n) || n < min || n > max) errors[key] = `${label} must be between ${min} and ${max}`
}

function validate(form: FormState): Errors {
  const errors: Errors = {}
  if (!form.timestamp) errors.timestamp = 'Date and time are required'
  else if (new Date(form.timestamp).getTime() > Date.now() + 5 * 60000) errors.timestamp = 'Reading time cannot be in the future'

  const [gMin, gMax] = GLUCOSE_LIMITS[form.glucoseUnit]
  if (form.glucose.trim() === '') errors.glucose = 'Enter your glucose reading'
  else checkRange(errors, 'glucose', form.glucose, gMin, gMax, 'Glucose')

  checkRange(errors, 'carbs', form.carbs, 0, 500, 'Carbs')
  checkRange(errors, 'rapidInsulin', form.rapidInsulin, 0, 200, 'Rapid-acting insulin')
  checkRange(errors, 'longInsulin', form.longInsulin, 0, 300, 'Long-acting insulin')
  checkRange(errors, 'ketones', form.ketones, 0, 10, 'Ketones')
  checkRange(errors, 'a1c', form.a1c, 3, 20, 'A1C')
  checkRange(errors, 'systolic', form.systolic, 60, 260, 'Systolic')
  checkRange(errors, 'diastolic', form.diastolic, 30, 160, 'Diastolic')
  checkRange(errors, 'heartRate', form.heartRate, 30, 220, 'Heart rate')
  checkRange(errors, 'weight', form.weight, 20, 1000, 'Weight')
  checkRange(errors, 'exerciseMinutes', form.exerciseMinutes, 0, 600, 'Exercise minutes')
  if ((form.systolic.trim() === '') !== (form.diastolic.trim() === '')) errors.diastolic = 'Enter both systolic and diastolic values'
  return errors
}

export default function LogEntry() {
  const navigate = useNavigate()
  const preferredUnit = useUnit()
  const [errors, setErrors] = useState<Errors>({})
  const [form, setForm] = useState<FormState>(() => ({
    timestamp: toDateTimeLocal(new Date()),
    deviceType: 'cgm',
    glucose: '',
    glucoseUnit: preferredUnit,
    trend: '',
    mealContext: 'before_meal',
    carbs: '',
    mealDescription: '',
    rapidInsulin: '',
    longInsulin: '',
    oralMedTaken: false,
    oralMedName: '',
    ketones: '',
    a1c: '',
    systolic: '',
    diastolic: '',
    heartRate: '',
    weight: '',
    weightUnit: 'lb',
    exerciseType: '',
    exerciseMinutes: '',
    symptoms: [],
    notes: '',
  }))

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const toggleSymptom = (symptom: string) =>
    set('symptoms', form.symptoms.includes(symptom) ? form.symptoms.filter((s) => s !== symptom) : [...form.symptoms, symptom])

  const glucoseNum = Number(form.glucose)
  const [gMin, gMax] = GLUCOSE_LIMITS[form.glucoseUnit]
  const validGlucose = form.glucose.trim() !== '' && Number.isFinite(glucoseNum) && glucoseNum >= gMin && glucoseNum <= gMax
  const mgdl = validGlucose ? toMgdl(glucoseNum, form.glucoseUnit) : null
  const level = mgdl !== null ? glucoseLevel(mgdl) : null
  const scalePos = mgdl !== null ? Math.min(100, Math.max(0, ((mgdl - 40) / (350 - 40)) * 100)) : null
  const filled = OPTIONAL_KEYS.filter((k) => String(form[k]).trim() !== '').length + (form.oralMedTaken ? 1 : 0) + (form.symptoms.length ? 1 : 0)
  const totalOptional = OPTIONAL_KEYS.length + 2

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault()
    const found = validate(form)
    if (Object.values(found).some(Boolean)) {
      setErrors(found)
      requestAnimationFrame(() => document.querySelector('.field.invalid')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      return
    }

    const entry: GlucoseEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date(form.timestamp).toISOString(),
      loggedAt: new Date().toISOString(),
      deviceType: form.deviceType,
      glucose: Math.round(toMgdl(Number(form.glucose), form.glucoseUnit) * 10) / 10,
      trend: form.trend || undefined,
      mealContext: form.mealContext,
      carbs: optionalNumber(form.carbs),
      mealDescription: form.mealDescription.trim() || undefined,
      rapidInsulin: optionalNumber(form.rapidInsulin),
      longInsulin: optionalNumber(form.longInsulin),
      oralMedTaken: form.oralMedTaken,
      oralMedName: form.oralMedTaken ? form.oralMedName.trim() || undefined : undefined,
      ketones: optionalNumber(form.ketones),
      a1c: optionalNumber(form.a1c),
      systolic: optionalNumber(form.systolic),
      diastolic: optionalNumber(form.diastolic),
      heartRate: optionalNumber(form.heartRate),
      weight: optionalNumber(form.weight),
      weightUnit: form.weight.trim() ? form.weightUnit : undefined,
      exerciseType: form.exerciseType.trim() || undefined,
      exerciseMinutes: optionalNumber(form.exerciseMinutes),
      symptoms: form.symptoms,
      notes: form.notes.trim() || undefined,
    }
    saveEntry(entry)
    navigate('/', { state: { savedId: entry.id } })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmit()
  }

  const summary: [LucideIcon, string, string][] = [
    [Clock, 'Time', form.timestamp ? formatDateTime(new Date(form.timestamp).toISOString()) : '—'],
    [MEAL_ICONS[form.mealContext], 'Context', MEAL_LABELS[form.mealContext]],
    [DEVICE_ICONS[form.deviceType], 'Device', DEVICE_LABELS[form.deviceType].split(' (')[0]],
  ]
  if (form.carbs) summary.push([Utensils, 'Carbs', `${form.carbs} g`])
  if (form.rapidInsulin || form.longInsulin)
    summary.push([Syringe, 'Insulin', [form.rapidInsulin && `${form.rapidInsulin}u rapid`, form.longInsulin && `${form.longInsulin}u basal`].filter(Boolean).join(', ')])
  if (form.systolic && form.diastolic) summary.push([HeartPulse, 'Blood pressure', `${form.systolic}/${form.diastolic}`])
  if (form.exerciseMinutes) summary.push([Footprints, 'Exercise', `${form.exerciseMinutes} min`])

  return (
    <form onSubmit={handleSubmit} onKeyDown={onKeyDown} noValidate>
      <div className="page-head">
        <div>
          <div className="eyebrow">New entry</div>
          <h1>Log a reading</h1>
          <p className="page-sub">Enter the values from your CGM or glucose meter. Only the reading itself is required; everything else sharpens your insights.</p>
        </div>
      </div>

      <div className="log-layout">
        <div className="form-stack stagger">
          <FormCard icon={Droplet} title="Glucose reading" subtitle="The value shown on your device">
            <div className="fields">
              <Field label="Glucose" required error={errors.glucose} full>
                {(id) => (
                  <div className={`glucose-entry ${level ? `lvl-${level}` : ''}`}>
                    <input
                      id={id}
                      className="glucose-input num"
                      type="number"
                      inputMode="decimal"
                      step={form.glucoseUnit === 'mmol/L' ? '0.1' : '1'}
                      placeholder={form.glucoseUnit === 'mmol/L' ? '6.4' : '115'}
                      value={form.glucose}
                      onChange={(e) => set('glucose', e.target.value)}
                      autoFocus
                    />
                    <div className="glucose-side">
                      <div className="segmented" role="group" aria-label="Reading unit">
                        {(['mg/dL', 'mmol/L'] as const).map((u) => (
                          <button key={u} type="button" className={form.glucoseUnit === u ? 'active' : ''} onClick={() => set('glucoseUnit', u)}>
                            {u}
                          </button>
                        ))}
                      </div>
                      {level ? <span className={`pill lvl-${level}`}>{LEVEL_LABELS[level]}</span> : <span className="pill no-dot">Awaiting value</span>}
                    </div>
                  </div>
                )}
              </Field>

              <Field label="Date & time" required error={errors.timestamp}>
                {(id) => <input id={id} className="input" type="datetime-local" value={form.timestamp} onChange={(e) => set('timestamp', e.target.value)} />}
              </Field>

              <Field label="Trend arrow" hint="From your CGM, if shown" full>
                {() => (
                  <div className="trend-picker" role="group" aria-label="Trend arrow">
                    <button type="button" className={`trend-btn ${form.trend === '' ? 'active' : ''}`} onClick={() => set('trend', '')}>
                      <Minus size={18} />
                      None
                    </button>
                    {(Object.keys(TREND_LABELS) as TrendArrow[]).map((t) => {
                      const Icon = TREND_ICONS[t]
                      return (
                        <button key={t} type="button" className={`trend-btn ${form.trend === t ? 'active' : ''}`} onClick={() => set('trend', t)}>
                          <Icon size={18} />
                          {TREND_LABELS[t]}
                        </button>
                      )
                    })}
                  </div>
                )}
              </Field>

              <Field label="When was this taken?" full>
                {() => (
                  <div className="chip-row" role="group" aria-label="Meal context">
                    {(Object.keys(MEAL_LABELS) as MealContext[]).map((m) => {
                      const Icon = MEAL_ICONS[m]
                      return (
                        <button key={m} type="button" className={`chip ${form.mealContext === m ? 'active' : ''}`} onClick={() => set('mealContext', m)}>
                          <Icon size={15} />
                          {MEAL_LABELS[m]}
                        </button>
                      )
                    })}
                  </div>
                )}
              </Field>

              <Field label="Device" full>
                {() => (
                  <div className="option-cards" role="group" aria-label="Device type">
                    {(Object.keys(DEVICE_LABELS) as DeviceType[]).map((d) => {
                      const Icon = DEVICE_ICONS[d]
                      return (
                        <button key={d} type="button" className={`option-card ${form.deviceType === d ? 'active' : ''}`} onClick={() => set('deviceType', d)}>
                          <Icon size={20} />
                          <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <strong>{DEVICE_LABELS[d].split(' (')[0]}</strong>
                            <span>{DEVICE_HINTS[d]}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </Field>
            </div>
          </FormCard>

          <FormCard icon={Utensils} title="Food" subtitle="What you ate around this reading" optional>
            <div className="fields">
              <Field label="Carbohydrates" error={errors.carbs}>
                {(id) => (
                  <>
                    <div className="input-affix">
                      <input id={id} className="input num" type="number" inputMode="numeric" min="0" placeholder="45" value={form.carbs} onChange={(e) => set('carbs', e.target.value)} />
                      <span className="affix">grams</span>
                    </div>
                    <div className="chip-row">
                      {[15, 30, 45, 60].map((g) => (
                        <button key={g} type="button" className={`chip ${form.carbs === String(g) ? 'active' : ''}`} style={{ height: 30, padding: '0 11px', fontSize: '0.78rem' }} onClick={() => set('carbs', String(g))}>
                          {g} g
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </Field>
              <Field label="Meal description">
                {(id) => <input id={id} className="input" type="text" placeholder="Oatmeal with berries" value={form.mealDescription} onChange={(e) => set('mealDescription', e.target.value)} />}
              </Field>
            </div>
          </FormCard>

          <FormCard icon={Syringe} title="Medication" subtitle="Insulin and oral medication" optional>
            <div className="fields">
              <Field label="Rapid-acting insulin" error={errors.rapidInsulin}>
                {(id) => (
                  <div className="input-affix">
                    <input id={id} className="input num" type="number" inputMode="decimal" step="0.5" min="0" placeholder="4" value={form.rapidInsulin} onChange={(e) => set('rapidInsulin', e.target.value)} />
                    <span className="affix">units</span>
                  </div>
                )}
              </Field>
              <Field label="Long-acting (basal) insulin" error={errors.longInsulin}>
                {(id) => (
                  <div className="input-affix">
                    <input id={id} className="input num" type="number" inputMode="decimal" step="0.5" min="0" placeholder="20" value={form.longInsulin} onChange={(e) => set('longInsulin', e.target.value)} />
                    <span className="affix">units</span>
                  </div>
                )}
              </Field>
              <Field label="Oral medication">
                {(id) => (
                  <label className="toggle" htmlFor={id}>
                    <input id={id} type="checkbox" checked={form.oralMedTaken} onChange={(e) => set('oralMedTaken', e.target.checked)} />
                    <span className="toggle-track" />
                    {form.oralMedTaken ? 'Taken' : 'Not taken'}
                  </label>
                )}
              </Field>
              {form.oralMedTaken && (
                <Field label="Medication name">
                  {(id) => <input id={id} className="input" type="text" placeholder="Metformin 500 mg" value={form.oralMedName} onChange={(e) => set('oralMedName', e.target.value)} />}
                </Field>
              )}
            </div>
          </FormCard>

          <FormCard icon={HeartPulse} title="Vitals & labs" subtitle="Ketones, A1C, blood pressure and more" optional>
            <div className="fields">
              <Field label="Ketones" error={errors.ketones}>
                {(id) => (
                  <div className="input-affix">
                    <input id={id} className="input num" type="number" inputMode="decimal" step="0.1" min="0" placeholder="0.3" value={form.ketones} onChange={(e) => set('ketones', e.target.value)} />
                    <span className="affix">mmol/L</span>
                  </div>
                )}
              </Field>
              <Field label="A1C" hint="Most recent lab result" error={errors.a1c}>
                {(id) => (
                  <div className="input-affix">
                    <input id={id} className="input num" type="number" inputMode="decimal" step="0.1" placeholder="6.8" value={form.a1c} onChange={(e) => set('a1c', e.target.value)} />
                    <span className="affix">%</span>
                  </div>
                )}
              </Field>
              <Field label="Blood pressure" error={errors.systolic || errors.diastolic}>
                {(id) => (
                  <div className="input-pair">
                    <input id={id} className="input num" type="number" inputMode="numeric" placeholder="120" aria-label="Systolic" value={form.systolic} onChange={(e) => set('systolic', e.target.value)} />
                    <span>/</span>
                    <input className="input num" type="number" inputMode="numeric" placeholder="80" aria-label="Diastolic" value={form.diastolic} onChange={(e) => set('diastolic', e.target.value)} />
                  </div>
                )}
              </Field>
              <Field label="Heart rate" error={errors.heartRate}>
                {(id) => (
                  <div className="input-affix">
                    <input id={id} className="input num" type="number" inputMode="numeric" placeholder="72" value={form.heartRate} onChange={(e) => set('heartRate', e.target.value)} />
                    <span className="affix">bpm</span>
                  </div>
                )}
              </Field>
              <Field label="Weight" error={errors.weight}>
                {(id) => (
                  <div className="input-with-seg">
                    <input id={id} className="input num" type="number" inputMode="decimal" step="0.1" placeholder="180" value={form.weight} onChange={(e) => set('weight', e.target.value)} />
                    <div className="segmented" role="group" aria-label="Weight unit">
                      {(['lb', 'kg'] as const).map((u) => (
                        <button key={u} type="button" className={form.weightUnit === u ? 'active' : ''} onClick={() => set('weightUnit', u)}>
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </Field>
            </div>
          </FormCard>

          <FormCard icon={Footprints} title="Activity & wellbeing" subtitle="Exercise, symptoms and notes" optional>
            <div className="fields">
              <Field label="Exercise type">
                {(id) => <input id={id} className="input" type="text" placeholder="Walking" value={form.exerciseType} onChange={(e) => set('exerciseType', e.target.value)} />}
              </Field>
              <Field label="Duration" error={errors.exerciseMinutes}>
                {(id) => (
                  <div className="input-affix">
                    <input id={id} className="input num" type="number" inputMode="numeric" min="0" placeholder="30" value={form.exerciseMinutes} onChange={(e) => set('exerciseMinutes', e.target.value)} />
                    <span className="affix">minutes</span>
                  </div>
                )}
              </Field>
              <Field label="Symptoms" full>
                {() => (
                  <div className="chip-row" role="group" aria-label="Symptoms">
                    {SYMPTOM_OPTIONS.map((s) => (
                      <button key={s} type="button" className={`chip ${form.symptoms.includes(s) ? 'active' : ''}`} onClick={() => toggleSymptom(s)} aria-pressed={form.symptoms.includes(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </Field>
              <Field label="Notes" full>
                {(id) => <textarea id={id} className="input" rows={3} placeholder="Stress, illness, sleep, anything worth remembering…" value={form.notes} onChange={(e) => set('notes', e.target.value)} />}
              </Field>
            </div>
          </FormCard>
        </div>

        <aside className="preview">
          <div className="card preview-card">
            <div className="preview-top">
              <span className="eyebrow">Live preview</span>
              <div className="preview-number">
                <strong className="num">{validGlucose ? form.glucose : '—'}</strong>
                <span>{form.glucoseUnit}</span>
              </div>
              {level ? <span className={`hero-level lvl-${level}`}>{LEVEL_LABELS[level]}</span> : <span className="hero-pill">Enter a reading</span>}
              <div className="preview-scale">{scalePos !== null && <i style={{ left: `${scalePos}%` }} />}</div>
              <div className="preview-scale-labels">
                <span style={{ left: '5%' }}>Low</span>
                <span style={{ left: '27%' }}>In range</span>
                <span style={{ left: '56%' }}>High</span>
                <span style={{ left: '86%' }}>Very high</span>
              </div>
            </div>
            <div className="preview-body">
              <ul className="preview-list">
                {summary.map(([Icon, label, value]) => (
                  <li key={label}>
                    <span>
                      <Icon size={14} />
                      {label}
                    </span>
                    <span>{value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div className="completion">
              <span>Detail</span>
              <div className="completion-track">
                <i style={{ width: `${(filled / totalOptional) * 100}%` }} />
              </div>
              <span className="num">
                {filled}/{totalOptional}
              </span>
            </div>
            <div className="preview-actions">
              <button type="submit" className="btn btn-primary btn-lg btn-block">
                <Save size={17} /> Save reading
              </button>
              <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/')}>
                Cancel
              </button>
            </div>
            <p className="faint" style={{ fontSize: '0.72rem', textAlign: 'center', marginTop: 10 }}>
              Tip: press Ctrl + Enter to save
            </p>
          </div>
        </aside>
      </div>

      <div className={`save-bar ${level ? `lvl-${level}` : ''}`}>
        <div className="save-bar-value">
          {validGlucose ? (
            <>
              <strong className="num">{form.glucose}</strong>
              {form.glucoseUnit} · {level && LEVEL_LABELS[level]}
            </>
          ) : (
            'Enter a glucose reading'
          )}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          <Save size={16} /> Save
        </button>
      </div>
    </form>
  )
}

function FormCard({
  icon: Icon,
  title,
  subtitle,
  optional,
  children,
}: {
  icon: LucideIcon
  title: string
  subtitle: string
  optional?: boolean
  children: ReactNode
}) {
  return (
    <section className="card form-card">
      <div className="form-card-head">
        <span className="step">
          <Icon size={18} />
        </span>
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        {optional && <span className="optional-tag">Optional</span>}
      </div>
      {children}
    </section>
  )
}

function Field({
  label,
  required,
  hint,
  error,
  full,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  error?: string
  full?: boolean
  children: (id: string) => ReactNode
}) {
  const id = useId()
  return (
    <div className={`field ${full ? 'full' : ''} ${error ? 'invalid' : ''}`}>
      <label className="label" htmlFor={id}>
        {label} {required && <span className="req">*</span>}
        {hint && <span className="hint"> · {hint}</span>}
      </label>
      {children(id)}
      {error && (
        <span className="error">
          <CircleAlert size={13} />
          {error}
        </span>
      )}
    </div>
  )
}
