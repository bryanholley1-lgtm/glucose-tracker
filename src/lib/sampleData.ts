import type { GlucoseEntry, MealContext } from '../types'
import { saveEntry } from './storage'

const SLOTS: { hour: number; context: MealContext; base: number; carbs?: number; meal?: string }[] = [
  { hour: 7, context: 'fasting', base: 135 },
  { hour: 9, context: 'after_meal', base: 190, carbs: 55, meal: 'Toast with jam and orange juice' },
  { hour: 12, context: 'before_meal', base: 120 },
  { hour: 14, context: 'after_meal', base: 165, carbs: 40, meal: 'Turkey sandwich and apple' },
  { hour: 18, context: 'before_meal', base: 125 },
  { hour: 20, context: 'after_meal', base: 210, carbs: 75, meal: 'Pasta with garlic bread' },
  { hour: 22, context: 'bedtime', base: 150 },
]

/** Seeds 14 days of realistic-looking readings for trying out the app. */
export function loadSampleData() {
  const now = new Date()
  for (let day = 13; day >= 0; day--) {
    for (const slot of SLOTS) {
      const t = new Date(now)
      t.setDate(now.getDate() - day)
      t.setHours(slot.hour, Math.floor(Math.random() * 50), 0, 0)
      if (t > now) continue
      const glucose = Math.max(55, Math.round(slot.base + (Math.random() - 0.5) * 60))
      const entry: GlucoseEntry = {
        id: crypto.randomUUID(),
        timestamp: t.toISOString(),
        loggedAt: t.toISOString(),
        deviceType: 'cgm',
        glucose,
        trend: glucose > 180 ? 'rising' : glucose < 80 ? 'falling' : 'steady',
        mealContext: slot.context,
        carbs: slot.carbs,
        mealDescription: slot.meal,
        rapidInsulin: slot.carbs ? Math.round(slot.carbs / 12) : undefined,
        longInsulin: slot.context === 'bedtime' ? 18 : undefined,
        oralMedTaken: slot.context === 'fasting',
        oralMedName: slot.context === 'fasting' ? 'Metformin 500 mg' : undefined,
        systolic: slot.context === 'fasting' ? 128 + Math.round(Math.random() * 12) : undefined,
        diastolic: slot.context === 'fasting' ? 80 + Math.round(Math.random() * 8) : undefined,
        heartRate: slot.context === 'fasting' ? 68 + Math.round(Math.random() * 10) : undefined,
        a1c: day === 13 && slot.context === 'fasting' ? 7.4 : undefined,
        exerciseType: day % 4 === 0 && slot.hour === 18 ? 'Walking' : undefined,
        exerciseMinutes: day % 4 === 0 && slot.hour === 18 ? 30 : undefined,
        symptoms: glucose < 70 ? ['Shaky'] : glucose > 220 ? ['Thirsty'] : [],
      }
      saveEntry(entry)
    }
  }
}
