import { Check, Info, Leaf, X } from 'lucide-react'
import { REC_ICONS, SEVERITY_LABELS } from './icons'
import type { Recommendation } from '../lib/recommendations'

export default function RecommendationCard({ rec }: { rec: Recommendation }) {
  const Icon = REC_ICONS[rec.id] ?? Leaf
  return (
    <article className={`card rec tone-${rec.severity}`}>
      <div className="rec-icon">
        <Icon size={21} />
      </div>
      <div>
        <div className="rec-head">
          <h3>{rec.title}</h3>
          <span className={`pill tone-${rec.severity}`}>{SEVERITY_LABELS[rec.severity]}</span>
        </div>
        <p className="rec-why">
          <Info size={15} />
          <span>{rec.reason}</span>
        </p>
        <ul className="rec-tips">
          {rec.tips.map((tip) => (
            <li key={tip}>
              <Check size={15} strokeWidth={2.6} />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
        {rec.foods && (
          <div className="food-groups">
            <div className="food-group good">
              <h4>
                <Check size={13} strokeWidth={3} /> Choose more often
              </h4>
              <div className="food-pills">
                {rec.foods.eat.map((f) => (
                  <span key={f} className="food-pill">
                    {f}
                  </span>
                ))}
              </div>
            </div>
            <div className="food-group bad">
              <h4>
                <X size={13} strokeWidth={3} /> Limit
              </h4>
              <div className="food-pills">
                {rec.foods.limit.map((f) => (
                  <span key={f} className="food-pill">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  )
}
