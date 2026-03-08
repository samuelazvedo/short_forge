import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Link2,
  MousePointerClick,
  CheckCircle,
  Clock,
  ArrowRight,
  TrendingUp,
} from 'lucide-react'
import Layout from '../components/Layout'
import MetricCard from '../components/MetricCard'
import { api, LinkDto } from '../api/client'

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

function truncate(url: string, max = 48): string {
  return url.length > max ? url.slice(0, max) + '…' : url
}

export default function DashboardPage() {
  const [links, setLinks] = useState<LinkDto[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.links
      .list(100)
      .then(setLinks)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const totalLinks = links.length
  const totalClicks = links.reduce((acc, l) => acc + l.clicks, 0)
  const activeLinks = links.filter(l => l.isActive).length
  const recentLinks = [...links]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6)

  const topLinks = [...links]
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 5)

  return (
    <Layout breadcrumb="Dashboard">
      {/* Page header */}
      <div className="sf-page-header fade-in-up">
        <div>
          <h1 className="sf-page-title">Dashboard</h1>
          <p className="sf-page-subtitle">Visão geral do sistema ShortForge</p>
        </div>
      </div>

      {/* Metric cards */}
      <div className="sf-cards-grid">
        <div className="fade-in-up-delay-1">
          <MetricCard
            label="Total de Links"
            value={loading ? '—' : totalLinks.toLocaleString('pt-BR')}
            icon={<Link2 size={16} />}
            accent="cyan"
            sub="Links criados no sistema"
          />
        </div>
        <div className="fade-in-up-delay-2">
          <MetricCard
            label="Total de Cliques"
            value={loading ? '—' : totalClicks.toLocaleString('pt-BR')}
            icon={<MousePointerClick size={16} />}
            accent="blue"
            sub="Cliques totais acumulados"
          />
        </div>
        <div className="fade-in-up-delay-3">
          <MetricCard
            label="Links Ativos"
            value={loading ? '—' : activeLinks.toLocaleString('pt-BR')}
            icon={<CheckCircle size={16} />}
            accent="green"
            sub={`${totalLinks - activeLinks} inativos ou expirados`}
          />
        </div>
        <div className="fade-in-up-delay-4">
          <MetricCard
            label="Média de Cliques"
            value={loading ? '—' : totalLinks > 0 ? (totalClicks / totalLinks).toFixed(1) : '0'}
            icon={<TrendingUp size={16} />}
            accent="orange"
            sub="Por link criado"
          />
        </div>
      </div>

      {/* Two-column layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 340px',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Recent links */}
        <div className="sf-content-card fade-in-up">
          <div className="sf-content-card__header">
            <div>
              <div className="sf-content-card__title">Links Recentes</div>
              <div className="sf-content-card__subtitle">Últimos 6 links criados</div>
            </div>
            <Link to="/links" className="sf-btn sf-btn--ghost sf-btn--sm">
              Ver todos <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="sf-loading-center">
              <div className="sf-spinner" />
              Carregando links…
            </div>
          ) : recentLinks.length === 0 ? (
            <div className="sf-empty">
              <Link2 size={32} className="sf-empty__icon" />
              Nenhum link criado ainda
            </div>
          ) : (
            <div className="sf-table-wrap">
              <table className="sf-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>URL Original</th>
                    <th>Cliques</th>
                    <th>Status</th>
                    <th>Criado em</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLinks.map(link => (
                    <tr key={link.code}>
                      <td>
                        <span className="sf-table-code">{link.code}</span>
                      </td>
                      <td>
                        <span className="sf-table-url" title={link.originalUrl}>
                          {truncate(link.originalUrl)}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {link.clicks.toLocaleString('pt-BR')}
                      </td>
                      <td>
                        <span
                          className={`sf-badge ${
                            link.isActive
                              ? link.expiresAt && new Date(link.expiresAt) < new Date()
                                ? 'sf-badge--expired'
                                : 'sf-badge--active'
                              : 'sf-badge--inactive'
                          }`}
                        >
                          <span className="dot" />
                          {link.isActive
                            ? link.expiresAt && new Date(link.expiresAt) < new Date()
                              ? 'Expirado'
                              : 'Ativo'
                            : 'Inativo'}
                        </span>
                      </td>
                      <td style={{ fontSize: '12px' }}>{formatDate(link.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top links by clicks */}
        <div className="sf-content-card fade-in-up">
          <div className="sf-content-card__header">
            <div>
              <div className="sf-content-card__title">Top Links</div>
              <div className="sf-content-card__subtitle">Por número de cliques</div>
            </div>
          </div>

          {loading ? (
            <div className="sf-loading-center">
              <div className="sf-spinner" />
            </div>
          ) : topLinks.length === 0 ? (
            <div className="sf-empty" style={{ padding: '32px' }}>
              <MousePointerClick size={28} className="sf-empty__icon" />
              Sem dados
            </div>
          ) : (
            <div style={{ padding: '8px 0' }}>
              {topLinks.map((link, i) => {
                const maxClicks = topLinks[0].clicks || 1
                const pct = (link.clicks / maxClicks) * 100
                return (
                  <div
                    key={link.code}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      padding: '12px 20px',
                      borderBottom: i < topLinks.length - 1 ? '1px solid var(--border)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="sf-table-code">{link.code}</span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {link.clicks.toLocaleString('pt-BR')}
                      </span>
                    </div>
                    {/* Progress bar */}
                    <div
                      style={{
                        height: '3px',
                        background: 'var(--bg-input)',
                        borderRadius: '2px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          background: `linear-gradient(90deg, var(--cyan), var(--blue))`,
                          borderRadius: '2px',
                          transition: 'width 0.6s ease',
                          boxShadow: 'var(--cyan-glow-sm)',
                        }}
                      />
                    </div>
                    <span
                      className="sf-table-url"
                      style={{ fontSize: '11px', maxWidth: '100%' }}
                      title={link.originalUrl}
                    >
                      {truncate(link.originalUrl, 38)}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent activity info */}
      {!loading && links.length > 0 && (
        <div
          style={{
            marginTop: '20px',
            padding: '14px 20px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-card)',
            borderRadius: 'var(--radius)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '13px',
            color: 'var(--text-muted)',
          }}
          className="fade-in-up"
        >
          <Clock size={14} style={{ color: 'var(--cyan)', flexShrink: 0 }} />
          Último acesso ao sistema: {formatDate(
            links.reduce((latest, l) => {
              if (!l.lastAccessedAt) return latest
              if (!latest) return l.lastAccessedAt
              return new Date(l.lastAccessedAt) > new Date(latest) ? l.lastAccessedAt : latest
            }, null as string | null),
          )}
        </div>
      )}
    </Layout>
  )
}
