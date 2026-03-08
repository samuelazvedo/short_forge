import { useState, FormEvent } from 'react'
import { X, Link2, Tag, Calendar, User, Plus } from 'lucide-react'
import { api, LinkDto, CreateLinkRequest } from '../api/client'

interface CreateLinkModalProps {
  onClose: () => void
  onCreated: (link: LinkDto) => void
}

export default function CreateLinkModal({ onClose, onCreated }: CreateLinkModalProps) {
  const [form, setForm] = useState<CreateLinkRequest>({ originalUrl: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const payload: CreateLinkRequest = {
        originalUrl: form.originalUrl,
        ...(form.customCode?.trim() ? { customCode: form.customCode.trim() } : {}),
        ...(form.expiresAt ? { expiresAt: new Date(form.expiresAt).toISOString() } : {}),
        ...(form.createdBy?.trim() ? { createdBy: form.createdBy.trim() } : {}),
      }
      const link = await api.links.create(payload)
      onCreated(link)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar link')
    } finally {
      setLoading(false)
    }
  }

  const set = (field: keyof CreateLinkRequest) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  return (
    <div className="sf-modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sf-modal">
        {/* Header */}
        <div className="sf-modal__header">
          <span className="sf-modal__title">Criar Novo Link</span>
          <button className="sf-btn sf-btn--ghost sf-btn--icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit}>
          <div className="sf-modal__body">
            {/* URL Original */}
            <div className="sf-input-group">
              <label className="sf-label">URL Original *</label>
              <div className="sf-input-with-icon">
                <span className="sf-input-with-icon__icon"><Link2 size={15} /></span>
                <input
                  className="sf-input"
                  type="url"
                  placeholder="https://exemplo.com/pagina"
                  value={form.originalUrl}
                  onChange={set('originalUrl')}
                  required
                  autoFocus
                />
              </div>
            </div>

            {/* Código customizado */}
            <div className="sf-input-group">
              <label className="sf-label">Código Personalizado <span style={{ color: 'var(--text-muted)', textTransform: 'none', fontWeight: 400 }}>(opcional)</span></label>
              <div className="sf-input-with-icon">
                <span className="sf-input-with-icon__icon"><Tag size={15} /></span>
                <input
                  className="sf-input"
                  type="text"
                  placeholder="meu-link"
                  value={form.customCode ?? ''}
                  onChange={set('customCode')}
                  pattern="[a-zA-Z0-9_-]+"
                  title="Apenas letras, números, hífens e underscores"
                />
              </div>
            </div>

            {/* Data de expiração */}
            <div className="sf-input-group">
              <label className="sf-label">Expira em <span style={{ color: 'var(--text-muted)', textTransform: 'none', fontWeight: 400 }}>(opcional)</span></label>
              <div className="sf-input-with-icon">
                <span className="sf-input-with-icon__icon"><Calendar size={15} /></span>
                <input
                  className="sf-input"
                  type="datetime-local"
                  value={form.expiresAt ?? ''}
                  onChange={set('expiresAt')}
                  style={{ colorScheme: 'dark' }}
                />
              </div>
            </div>

            {/* Criado por */}
            <div className="sf-input-group">
              <label className="sf-label">Criado por <span style={{ color: 'var(--text-muted)', textTransform: 'none', fontWeight: 400 }}>(opcional)</span></label>
              <div className="sf-input-with-icon">
                <span className="sf-input-with-icon__icon"><User size={15} /></span>
                <input
                  className="sf-input"
                  type="text"
                  placeholder="Nome do usuário"
                  value={form.createdBy ?? ''}
                  onChange={set('createdBy')}
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="sf-login__error">
                <X size={14} />
                {error}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="sf-modal__footer">
            <button type="button" className="sf-btn sf-btn--ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="sf-btn sf-btn--primary" disabled={loading}>
              {loading ? (
                <><div className="sf-spinner" style={{ width: 14, height: 14 }} /> Criando…</>
              ) : (
                <><Plus size={15} /> Criar Link</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
