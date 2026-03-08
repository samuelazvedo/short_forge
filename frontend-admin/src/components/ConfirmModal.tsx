import { useState, ReactNode } from 'react'
import { X, AlertTriangle, Trash2, Timer } from 'lucide-react'

interface ConfirmModalProps {
  title: string
  description: ReactNode
  confirmLabel?: string
  variant?: 'danger' | 'warning'
  onConfirm: () => Promise<void>
  onClose: () => void
}

const ICONS = {
  danger: <Trash2 size={20} />,
  warning: <Timer size={20} />,
}

const ACCENT = {
  danger: {
    icon: 'var(--red)',
    iconBg: 'var(--red-dim)',
    iconBorder: 'rgba(255, 69, 96, 0.18)',
    btn: 'sf-btn--danger',
  },
  warning: {
    icon: 'var(--orange)',
    iconBg: 'var(--orange-dim)',
    iconBorder: 'rgba(255, 107, 0, 0.18)',
    btn: 'sf-btn--danger',
  },
}

export default function ConfirmModal({
  title,
  description,
  confirmLabel = 'Confirmar',
  variant = 'danger',
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const accent = ACCENT[variant]

  const handleConfirm = async () => {
    setError(null)
    setLoading(true)
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocorreu um erro inesperado.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="sf-modal-overlay"
      onClick={e => { if (e.target === e.currentTarget && !loading) onClose() }}
    >
      <div className="sf-modal" style={{ maxWidth: 420 }}>
        {/* Header */}
        <div className="sf-modal__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Colored icon */}
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 'var(--radius-sm)',
                background: accent.iconBg,
                border: `1px solid ${accent.iconBorder}`,
                color: accent.icon,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {ICONS[variant]}
            </div>
            <span className="sf-modal__title">{title}</span>
          </div>
          {!loading && (
            <button className="sf-btn sf-btn--ghost sf-btn--icon" onClick={onClose}>
              <X size={16} />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="sf-modal__body" style={{ gap: 12 }}>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {description}
          </p>

          {/* Error */}
          {error && (
            <div className="sf-login__error">
              <AlertTriangle size={14} />
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sf-modal__footer">
          <button
            className="sf-btn sf-btn--ghost"
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </button>
          <button
            className={`sf-btn ${accent.btn}`}
            onClick={handleConfirm}
            disabled={loading}
            style={{
              borderColor: accent.icon,
              color: accent.icon,
            }}
          >
            {loading ? (
              <><div className="sf-spinner" style={{ width: 14, height: 14 }} /> Processando…</>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
