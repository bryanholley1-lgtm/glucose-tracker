import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  ChevronsDown,
  ChevronsUp,
  Clock,
  Droplet,
  FlaskConical,
  Footprints,
  HeartPulse,
  Moon,
  MoonStar,
  PenLine,
  Salad,
  ShieldAlert,
  Sunrise,
  Target,
  Utensils,
  UtensilsCrossed,
  Waves,
  Wheat,
  type LucideIcon,
} from 'lucide-react'
import type { Severity } from '../lib/recommendations'
import type { DeviceType, MealContext, TrendArrow } from '../types'

export const SEVERITY_LABELS: Record<Severity, string> = {
  urgent: 'Act now',
  warning: 'Needs attention',
  info: 'Suggestion',
  good: 'On track',
}

export const REC_ICONS: Record<string, LucideIcon> = {
  ketones: FlaskConical,
  lows: ShieldAlert,
  'post-meal': UtensilsCrossed,
  fasting: Sunrise,
  'time-of-day': Clock,
  'carb-response': Wheat,
  'carb-amount': Wheat,
  variability: Waves,
  a1c: Target,
  'blood-pressure': HeartPulse,
  activity: Footprints,
  'good-control': BadgeCheck,
  foundation: Salad,
}

export const TREND_ICONS: Record<TrendArrow, LucideIcon> = {
  rising_fast: ChevronsUp,
  rising: ArrowUp,
  steady: ArrowRight,
  falling: ArrowDown,
  falling_fast: ChevronsDown,
}

export const MEAL_ICONS: Record<MealContext, LucideIcon> = {
  fasting: Sunrise,
  before_meal: Utensils,
  after_meal: UtensilsCrossed,
  bedtime: Moon,
  overnight: MoonStar,
}

export const DEVICE_ICONS: Record<DeviceType, LucideIcon> = {
  cgm: Activity,
  glucometer: Droplet,
  manual: PenLine,
}
