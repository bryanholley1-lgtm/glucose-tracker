import type { GlucoseUnit } from '../types'

export const MGDL_PER_MMOL = 18.016

export function toMgdl(value: number, unit: GlucoseUnit): number {
  return unit === 'mmol/L' ? value * MGDL_PER_MMOL : value
}

export function fromMgdl(mgdl: number, unit: GlucoseUnit): number {
  return unit === 'mmol/L' ? mgdl / MGDL_PER_MMOL : mgdl
}

export function formatGlucose(mgdl: number, unit: GlucoseUnit): string {
  const value = fromMgdl(mgdl, unit)
  return unit === 'mmol/L' ? value.toFixed(1) : Math.round(value).toString()
}

export type GlucoseLevel = 'very-low' | 'low' | 'in-range' | 'high' | 'very-high'

export function glucoseLevel(mgdl: number): GlucoseLevel {
  if (mgdl < 54) return 'very-low'
  if (mgdl < 70) return 'low'
  if (mgdl <= 180) return 'in-range'
  if (mgdl <= 250) return 'high'
  return 'very-high'
}

export const LEVEL_LABELS: Record<GlucoseLevel, string> = {
  'very-low': 'Very low',
  low: 'Low',
  'in-range': 'In range',
  high: 'High',
  'very-high': 'Very high',
}
