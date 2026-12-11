export type DeviceType = 'cgm' | 'glucometer' | 'manual'

export type TrendArrow = 'rising_fast' | 'rising' | 'steady' | 'falling' | 'falling_fast'

export type MealContext = 'fasting' | 'before_meal' | 'after_meal' | 'bedtime' | 'overnight'

export type GlucoseUnit = 'mg/dL' | 'mmol/L'

export interface GlucoseEntry {
  id: string
  /** ISO timestamp of when the reading was taken */
  timestamp: string
  /** ISO timestamp of when the entry was logged in the app */
  loggedAt: string
  deviceType: DeviceType
  /** Always stored in mg/dL */
  glucose: number
  trend?: TrendArrow
  mealContext: MealContext
  carbs?: number
  mealDescription?: string
  rapidInsulin?: number
  longInsulin?: number
  oralMedTaken: boolean
  oralMedName?: string
  ketones?: number
  a1c?: number
  systolic?: number
  diastolic?: number
  heartRate?: number
  weight?: number
  weightUnit?: 'lb' | 'kg'
  exerciseType?: string
  exerciseMinutes?: number
  symptoms: string[]
  notes?: string
}

export const DEVICE_LABELS: Record<DeviceType, string> = {
  cgm: 'CGM (continuous monitor)',
  glucometer: 'Glucometer (finger-stick)',
  manual: 'Manual / other',
}

export const TREND_LABELS: Record<TrendArrow, string> = {
  rising_fast: 'Rising fast',
  rising: 'Rising',
  steady: 'Steady',
  falling: 'Falling',
  falling_fast: 'Falling fast',
}

export const MEAL_LABELS: Record<MealContext, string> = {
  fasting: 'Fasting',
  before_meal: 'Before meal',
  after_meal: '1-2 hrs after meal',
  bedtime: 'Bedtime',
  overnight: 'Overnight',
}

export const SYMPTOM_OPTIONS = [
  'Shaky',
  'Dizzy',
  'Sweating',
  'Confused',
  'Thirsty',
  'Frequent urination',
  'Fatigue',
  'Blurred vision',
  'Headache',
  'Nausea',
]
