import { useSyncExternalStore } from 'react'
import type { GlucoseEntry, GlucoseUnit } from '../types'

const ENTRIES_KEY = 'glucose-tracker:entries'
const UNIT_KEY = 'glucose-tracker:unit'

const listeners = new Set<() => void>()
let cache: GlucoseEntry[] | null = null

function notify() {
  listeners.forEach((l) => l())
}

function sortNewestFirst(entries: GlucoseEntry[]): GlucoseEntry[] {
  return [...entries].sort((a, b) => b.timestamp.localeCompare(a.timestamp))
}

export function loadEntries(): GlucoseEntry[] {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(ENTRIES_KEY)
    cache = raw ? sortNewestFirst(JSON.parse(raw) as GlucoseEntry[]) : []
  } catch {
    cache = []
  }
  return cache
}

function persist(entries: GlucoseEntry[]) {
  cache = sortNewestFirst(entries)
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(cache))
  notify()
}

export function saveEntry(entry: GlucoseEntry) {
  persist([...loadEntries().filter((e) => e.id !== entry.id), entry])
}

export function deleteEntry(id: string) {
  persist(loadEntries().filter((e) => e.id !== id))
}

export function clearEntries() {
  persist([])
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === ENTRIES_KEY || e.key === UNIT_KEY) {
      cache = null
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Entries sorted newest first; re-renders when entries change. */
export function useEntries(): GlucoseEntry[] {
  return useSyncExternalStore(subscribe, loadEntries)
}

export function loadUnit(): GlucoseUnit {
  return localStorage.getItem(UNIT_KEY) === 'mmol/L' ? 'mmol/L' : 'mg/dL'
}

export function saveUnit(unit: GlucoseUnit) {
  localStorage.setItem(UNIT_KEY, unit)
  notify()
}

export function useUnit(): GlucoseUnit {
  return useSyncExternalStore(subscribe, loadUnit)
}
