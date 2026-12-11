import type { LucideIcon } from 'lucide-react'
import Sparkline from './Sparkline'

export default function StatTile({
  label,
  value,
  unit,
  sub,
  icon: Icon,
  tone,
  spark,
  className = '',
}: {
  label: string
  value: string
  unit?: string
  sub?: string
  icon: LucideIcon
  /** Colour class, e.g. "tone-good" or "lvl-high" */
  tone?: string
  spark?: (number | null)[]
  className?: string
}) {
  return (
    <div className={`card stat ${tone ?? ''} ${className}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon">
          <Icon size={16} />
        </span>
      </div>
      <div className="stat-value num">
        {value}
        {unit && <small>{unit}</small>}
      </div>
      <div className="stat-foot">
        {sub && <span className="stat-sub">{sub}</span>}
        {spark && <Sparkline values={spark} />}
      </div>
    </div>
  )
}
