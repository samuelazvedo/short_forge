import { useEffect, useState, useCallback } from 'react'
import {
  Plus,
  Search,
  Copy,
  Trash2,
  Timer,
  ExternalLink,
  RefreshCw,
  Link2,
  CheckCheck,
} from 'lucide-react'
import Layout from '../components/Layout'
import CreateLinkModal from '../components/CreateLinkModal'
import ConfirmModal from '../components/ConfirmModal'
import { api, LinkDto } from '../api/client'

const BASE_URL = window.location.origin.includes('localhost')
  ? 'http://localhost:5050'
  : window.location.origin

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

function isExpired(link: LinkDto): boolean {
  return !!link.expiresAt && new Date(link.expiresAt) < new Date()
}

function getLinkStatus(link: LinkDto): 'active' | 'inactive' | 'expired' {
  if (!link.isActive) return 'inactive'
  if (isExpired(link)) return 'expired'
  return 'active'
}

type ConfirmState = {
  type: 'disable' | 'expire'
  link: LinkDto
} | null

export default function LinksPage() {
  const [links, setLinks] = useState<LinkDto[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'expired'>('all')
  const [confirm, setConfirm] = useState<ConfirmState>(null)

  const load = useCallback(() => {
    setLoading(true)
    api.links
      .list(200)
      .then(setLinks)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const handleCopy = (code: string) => {
    const url = `${BASE_URL}/${code}`
    navigator.clipboard.writeText(url).then(() => {
      setCopiedCode(code)
      setTimeout(() => setCopiedCode(null), 2000)
    })
  }

  const execDisable = async (code: string) => {
    await api.links.disable(code)
    setLinks(prev => prev.map(l => l.code === code ? { ...l, isActive: false } : l))
  }

  const execExpire = async (code: string) => {
    await api.links.expire(code)
    setLinks(prev =>
      prev.map(l =>
        l.code === code ? { ...l, expiresAt: new Date().toISOString() } : l,
      ),
    )
  }

  const filtered = links.filter(l => {
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      l.code.toLowerCase().includes(q) ||
      l.originalUrl.toLowerCase().includes(q) ||
      (l.createdBy ?? '').toLowerCase().includes(q)

    const status = getLinkStatus(l)
    const matchStatus = filterStatus === 'all' || status === filterStatus

    return matchSearch && matchStatus
  })

  const statusCounts = {
    all: links.length,
    active: links.filter(l => getLinkStatus(l) === 'active').length,
    inactive: links.filter(l => getLinkStatus(l) === 'inactive').length,
    expired: links.filter(l => getLinkStatus(l) === 'expired').length,
  }

  return (
    <Layout breadcrumb="Links">
      {/* Page header */}
      <div className="sf-page-header fade-in-up">
        <div>
          <h1 className="sf-page-title">Gerenciar Links</h1>
          <p className="sf-page-subtitle">
            {links.length} links cadastrados no sistema
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="sf-btn sf-btn--ghost" onClick={load} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'sf-spinner' : ''} />
            Atualizar
          </button>
          <button className="sf-btn sf-btn--primary" onClick={() => setShowModal(true)}>
            <Plus size={16} />
            Criar Link
          </button>
        </div>
      </div>

      {/* Filter + Search row */}
      <div
        className="fade-in-up"
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '20px',
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        {/* Status filter tabs */}
        <div
          style={{
            display: 'flex',
            gap: '4px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-card)',
            borderRadius: 'var(--radius-sm)',
            padding: '4px',
          }}
        >
          {(['all', 'active', 'inactive', 'expired'] as const).map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`sf-btn sf-btn--sm ${filterStatus === status ? 'sf-btn--primary' : 'sf-btn--ghost'}`}
              style={{ border: 'none' }}
            >
              {status === 'all' ? 'Todos' : status === 'active' ? 'Ativos' : status === 'inactive' ? 'Inativos' : 'Expirados'}
              <span
                style={{
                  background: filterStatus === status ? 'var(--cyan-mid)' : 'var(--bg-input)',
                  color: filterStatus === status ? 'var(--cyan)' : 'var(--text-muted)',
                  borderRadius: '10px',
                  padding: '1px 6px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {statusCounts[status]}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="sf-input-with-icon" style={{ flex: 1, minWidth: '200px' }}>
          <span className="sf-input-with-icon__icon"><Search size={15} /></span>
          <input
            className="sf-input"
            type="text"
            placeholder="Buscar por código, URL ou criador…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table card */}
      <div className="sf-content-card fade-in-up">
        {loading ? (
          <div className="sf-loading-center">
            <div className="sf-spinner" />
            Carregando links…
          </div>
        ) : filtered.length === 0 ? (
          <div className="sf-empty">
            <Link2 size={36} className="sf-empty__icon" />
            {search || filterStatus !== 'all'
              ? 'Nenhum link encontrado para este filtro'
              : 'Nenhum link criado ainda. Clique em "Criar Link" para começar.'}
          </div>
        ) : (
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>URL Original</th>
                  <th style={{ textAlign: 'right' }}>Cliques</th>
                  <th>Status</th>
                  <th>Criado em</th>
                  <th>Expira em</th>
                  <th>Criado por</th>
                  <th style={{ textAlign: 'center' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(link => {
                  const status = getLinkStatus(link)
                  return (
                    <tr key={link.code}>
                      {/* Code */}
                      <td>
                        <span className="sf-table-code">{link.code}</span>
                      </td>

                      {/* URL */}
                      <td>
                        <a
                          href={link.originalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            color: 'var(--text-secondary)',
                            textDecoration: 'none',
                            maxWidth: '260px',
                          }}
                        >
                          <span className="sf-table-url" title={link.originalUrl} style={{ maxWidth: '230px' }}>
                            {link.originalUrl}
                          </span>
                          <ExternalLink size={11} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
                        </a>
                      </td>

                      {/* Clicks */}
                      <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {link.clicks.toLocaleString('pt-BR')}
                      </td>

                      {/* Status */}
                      <td>
                        <span
                          className={`sf-badge sf-badge--${status}`}
                        >
                          <span className="dot" />
                          {status === 'active' ? 'Ativo' : status === 'inactive' ? 'Inativo' : 'Expirado'}
                        </span>
                      </td>

                      {/* Created at */}
                      <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                        {formatDate(link.createdAt)}
                      </td>

                      {/* Expires at */}
                      <td style={{ fontSize: '12px', whiteSpace: 'nowrap', color: isExpired(link) ? 'var(--red)' : 'var(--text-muted)' }}>
                        {formatDate(link.expiresAt)}
                      </td>

                      {/* Created by */}
                      <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {link.createdBy ?? '—'}
                      </td>

                      {/* Actions */}
                      <td>
                        <div className="sf-actions" style={{ justifyContent: 'center' }}>
                          {/* Copy short URL */}
                          <button
                            className="sf-btn sf-btn--ghost sf-btn--icon"
                            title="Copiar URL curta"
                            onClick={() => handleCopy(link.code)}
                          >
                            {copiedCode === link.code ? (
                              <CheckCheck size={14} style={{ color: 'var(--green)' }} />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>

                          {/* Expire immediately */}
                          {link.isActive && !isExpired(link) && (
                            <button
                              className="sf-btn sf-btn--ghost sf-btn--icon"
                              title="Expirar imediatamente"
                              onClick={() => setConfirm({ type: 'expire', link })}
                            >
                              <Timer size={14} style={{ color: 'var(--orange)' }} />
                            </button>
                          )}

                          {/* Disable */}
                          {link.isActive && (
                            <button
                              className="sf-btn sf-btn--ghost sf-btn--icon"
                              title="Desativar link"
                              onClick={() => setConfirm({ type: 'disable', link })}
                            >
                              <Trash2 size={14} style={{ color: 'var(--red)' }} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Total row */}
      {!loading && filtered.length > 0 && (
        <div
          style={{
            marginTop: '12px',
            fontSize: '12px',
            color: 'var(--text-muted)',
            textAlign: 'right',
          }}
        >
          Exibindo {filtered.length} de {links.length} links
        </div>
      )}

      {/* Create link modal */}
      {showModal && (
        <CreateLinkModal
          onClose={() => setShowModal(false)}
          onCreated={link => {
            setLinks(prev => [link, ...prev])
            setShowModal(false)
          }}
        />
      )}

      {/* Confirm: disable */}
      {confirm?.type === 'disable' && (
        <ConfirmModal
          title="Desativar link"
          variant="danger"
          confirmLabel="Desativar"
          description={
            <>
              Tem certeza que deseja desativar o link{' '}
              <span className="sf-table-code">{confirm.link.code}</span>?<br />
              <span style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
                O link deixará de redirecionar visitantes.
              </span>
            </>
          }
          onConfirm={() => execDisable(confirm.link.code)}
          onClose={() => setConfirm(null)}
        />
      )}

      {/* Confirm: expire */}
      {confirm?.type === 'expire' && (
        <ConfirmModal
          title="Expirar imediatamente"
          variant="warning"
          confirmLabel="Expirar agora"
          description={
            <>
              Expirar o link{' '}
              <span className="sf-table-code">{confirm.link.code}</span>{' '}
              agora?<br />
              <span style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
                A data de expiração será definida para o momento atual.
              </span>
            </>
          }
          onConfirm={() => execExpire(confirm.link.code)}
          onClose={() => setConfirm(null)}
        />
      )}
    </Layout>
  )
}
