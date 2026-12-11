import type { GlucoseEntry } from '../types'

export const TARGET_LOW = 70
export const TARGET_HIGH = 180
export const VERY_LOW = 54
export const VERY_HIGH = 250

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'overnight'

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: 'Morning (6am-12pm)',
  afternoon: 'Afternoon (12-6pm)',
  evening: 'Evening (6pm-12am)',
  overnight: 'Overnight (12-6am)',
}

export interface BucketStats {
  count: number
  mean: number | null
  highPct: number
  lowPct: number
}

export interface CarbBucket {
  label: string
  meals: number
  avgResponse: number | null
}

export interface GlucoseStats {
  count: number
  days: number
  mean: number
  min: number
  max: number
  sd: number
  /** Coefficient of variation, % */
  cv: number
  /** Glucose Management Indicator (estimated A1C), % */
  gmi: number
  pctVeryLow: number
  pctLow: number
  pctInRange: number
  pctHigh: number
  pctVeryHigh: number
  lowCount: number
  veryLowCount: number
  highCount: number
  fastingAvg: number | null
  beforeMealAvg: number | null
  afterMealAvg: number | null
  bedtimeAvg: number | null
  postMealRise: number | null
  avgCarbsPerMeal: number | null
  carbBuckets: CarbBucket[]
  timeOfDay: Record<TimeOfDay, BucketStats>
  latestA1c: number | null
  avgSystolic: number | null
  avgDiastolic: number | null
  maxKetones: number | null
  elevatedKetoneCount: number
  lowSymptomCount: number
  exerciseDays: number
  totalExerciseMinutes: number
}

export function filterByDays(entries: GlucoseEntry[], days: number | null): GlucoseEntry[] {
  if (days === null) return entries
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  return entries.filter((e) => new Date(e.timestamp).getTime() >= cutoff)
}

const avg = (values: number[]): number | null =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null

const pct = (part: number, total: number) => (total ? (part / total) * 100 : 0)

export function timeOfDay(iso: string): TimeOfDay {
  const h = new Date(iso).getHours()
  if (h < 6) return 'overnight'
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}

export function gmiFromMean(meanMgdl: number): number {
  return 3.31 + 0.02392 * meanMgdl
}

/**
 * Glucose response to a meal: the after-meal reading itself if the carbs were logged with it,
 * otherwise the next after-meal reading within 30 min to 3 hrs.
 */
function mealResponse(entry: GlucoseEntry, chronological: GlucoseEntry[]): number | null {
  if (entry.mealContext === 'after_meal') return entry.glucose
  const t = new Date(entry.timestamp).getTime()
  const next = chronological.find((e) => {
    const dt = new Date(e.timestamp).getTime() - t
    return e.mealContext === 'after_meal' && dt >= 30 * 60000 && dt <= 180 * 60000
  })
  return next ? next.glucose : null
}

/** Mean glucose per calendar day for the last `days` days, oldest first (null for days without readings). */
export function dailyAverages(entries: GlucoseEntry[], days: number): (number | null)[] {
  const result: (number | null)[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let i = days - 1; i >= 0; i--) {
    const start = today.getTime() - i * 86400000
    const vals = entries
      .filter((e) => {
        const t = new Date(e.timestamp).getTime()
        return t >= start && t < start + 86400000
      })
      .map((e) => e.glucose)
    result.push(avg(vals))
  }
  return result
}

export interface HourlyPoint {
  hour: number
  mean: number | null
  /** [min, max] spread for the hour */
  range: [number, number] | null
  count: number
}

/** Readings folded onto a 24-hour day, like an ambulatory glucose profile. */
export function hourlyProfile(entries: GlucoseEntry[]): HourlyPoint[] {
  return Array.from({ length: 24 }, (_, hour) => {
    const vals = entries.filter((e) => new Date(e.timestamp).getHours() === hour).map((e) => e.glucose)
    return {
      hour,
      mean: avg(vals),
      range: vals.length ? [Math.min(...vals), Math.max(...vals)] : null,
      count: vals.length,
    }
  })
}

export function computeStats(entries: GlucoseEntry[]): GlucoseStats | null {
  if (entries.length === 0) return null

  const values = entries.map((e) => e.glucose)
  const n = values.length
  const mean = values.reduce((a, b) => a + b, 0) / n
  const sd = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / n)

  const veryLowCount = values.filter((v) => v < VERY_LOW).length
  const lowCount = values.filter((v) => v < TARGET_LOW).length
  const inRange = values.filter((v) => v >= TARGET_LOW && v <= TARGET_HIGH).length
  const highCount = values.filter((v) => v > TARGET_HIGH).length
  const veryHighCount = values.filter((v) => v > VERY_HIGH).length

  const byContext = (ctx: GlucoseEntry['mealContext']) =>
    avg(entries.filter((e) => e.mealContext === ctx).map((e) => e.glucose))
  const beforeMealAvg = byContext('before_meal')
  const afterMealAvg = byContext('after_meal')

  const chronological = [...entries].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  const meals = entries.filter((e) => e.carbs !== undefined && e.carbs > 0)
  const bucketDefs: { label: string; test: (c: number) => boolean }[] = [
    { label: 'Under 30 g', test: (c) => c < 30 },
    { label: '30-60 g', test: (c) => c >= 30 && c <= 60 },
    { label: 'Over 60 g', test: (c) => c > 60 },
  ]
  const carbBuckets: CarbBucket[] = bucketDefs.map(({ label, test }) => {
    const inBucket = meals.filter((m) => test(m.carbs!))
    const responses = inBucket.map((m) => mealResponse(m, chronological)).filter((r): r is number => r !== null)
    return { label, meals: inBucket.length, avgResponse: avg(responses) }
  })

  const tod = {} as Record<TimeOfDay, BucketStats>
  for (const key of Object.keys(TIME_OF_DAY_LABELS) as TimeOfDay[]) {
    const vals = entries.filter((e) => timeOfDay(e.timestamp) === key).map((e) => e.glucose)
    tod[key] = {
      count: vals.length,
      mean: avg(vals),
      highPct: pct(vals.filter((v) => v > TARGET_HIGH).length, vals.length),
      lowPct: pct(vals.filter((v) => v < TARGET_LOW).length, vals.length),
    }
  }

  const bp = entries.filter((e) => e.systolic !== undefined && e.diastolic !== undefined)
  const ketones = entries.map((e) => e.ketones).filter((k): k is number => k !== undefined)
  const latestA1c = entries.find((e) => e.a1c !== undefined)?.a1c ?? null
  const exercise = entries.filter((e) => (e.exerciseMinutes ?? 0) > 0)
  const lowSymptoms = ['Shaky', 'Dizzy', 'Sweating', 'Confused']

  const times = entries.map((e) => new Date(e.timestamp).getTime())
  const days = Math.max(1, Math.ceil((Math.max(...times) - Math.min(...times)) / 86400000))

  return {
    count: n,
    days,
    mean,
    min: Math.min(...values),
    max: Math.max(...values),
    sd,
    cv: (sd / mean) * 100,
    gmi: gmiFromMean(mean),
    pctVeryLow: pct(veryLowCount, n),
    pctLow: pct(lowCount - veryLowCount, n),
    pctInRange: pct(inRange, n),
    pctHigh: pct(highCount - veryHighCount, n),
    pctVeryHigh: pct(veryHighCount, n),
    lowCount,
    veryLowCount,
    highCount,
    fastingAvg: byContext('fasting'),
    beforeMealAvg,
    afterMealAvg,
    bedtimeAvg: byContext('bedtime'),
    postMealRise: beforeMealAvg !== null && afterMealAvg !== null ? afterMealAvg - beforeMealAvg : null,
    avgCarbsPerMeal: avg(meals.map((m) => m.carbs!)),
    carbBuckets,
    timeOfDay: tod,
    latestA1c,
    avgSystolic: avg(bp.map((e) => e.systolic!)),
    avgDiastolic: avg(bp.map((e) => e.diastolic!)),
    maxKetones: ketones.length ? Math.max(...ketones) : null,
    elevatedKetoneCount: ketones.filter((k) => k >= 0.6).length,
    lowSymptomCount: entries.filter((e) => e.symptoms.some((s) => lowSymptoms.includes(s))).length,
    exerciseDays: new Set(exercise.map((e) => new Date(e.timestamp).toDateString())).size,
    totalExerciseMinutes: exercise.reduce((s, e) => s + (e.exerciseMinutes ?? 0), 0),
  }
}
