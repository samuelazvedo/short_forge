import { ReactNode } from 'react'

type Accent = 'cyan' | 'blue' | 'orange' | 'green'

interface MetricCardProps {
  label: string
  value: string | number
  icon: ReactNode
  accent?: Accent
  sub?: string
}

export default function MetricCard({
  label,
  value,
  icon,
  accent = 'cyan',
  sub,
}: MetricCardProps) {
  return (
    <div className="sf-card sf-metric-card">
      <div className="sf-metric-card__header">
        <span className="sf-metric-card__label">{label}</span>
        <div className={`sf-metric-card__icon sf-metric-card__icon--${accent}`}>{icon}</div>
      </div>
      <div className="sf-metric-card__value">{value}</div>
      {sub && <div className="sf-metric-card__change">{sub}</div>}
    </div>
  )
}
