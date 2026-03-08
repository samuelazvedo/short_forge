import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, LogIn, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import ParticleCanvas from '../components/ParticleCanvas'
import ChainLinkIcon from '../components/ChainLinkIcon'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(username, password)
      navigate('/dashboard', { replace: true })
    } catch {
      setError('Credenciais inválidas. Verifique usuário e senha.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="sf-login">
      {/* Particle animation */}
      <ParticleCanvas />

      {/* Atmospheric glow blobs */}
      <div className="sf-login__bg-glow sf-login__bg-glow--1" />
      <div className="sf-login__bg-glow sf-login__bg-glow--2" />
      <div className="sf-login__bg-glow sf-login__bg-glow--3" />

      {/* Login card */}
      <div className="sf-login__card">
        {/* Logo */}
        <div className="sf-login__logo">
          <ChainLinkIcon size={32} color="#00d4ff" />
          <span className="sf-login__logo-text">
            Short<span>Forge</span>
          </span>
        </div>
        <p className="sf-login__subtitle">Painel Administrativo</p>

        {/* Form */}
        <form className="sf-login__form" onSubmit={handleSubmit}>
          {/* Username */}
          <div className="sf-input-group">
            <label className="sf-label">Usuário</label>
            <input
              className="sf-input"
              type="text"
              placeholder="admin"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
              autoFocus
              autoComplete="username"
            />
          </div>

          {/* Password */}
          <div className="sf-input-group">
            <label className="sf-label">Senha</label>
            <div className="sf-input-with-icon" style={{ position: 'relative' }}>
              <input
                className="sf-input"
                type={showPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                style={{ paddingRight: '42px' }}
              />
              <button
                type="button"
                onClick={() => setShowPass(v => !v)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 0,
                }}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="sf-login__error">
              <AlertCircle size={15} />
              {error}
            </div>
          )}

          {/* Submit */}
          <button type="submit" className="sf-login__submit" disabled={loading}>
            {loading ? (
              <><div className="sf-spinner" style={{ width: 16, height: 16 }} /> Autenticando…</>
            ) : (
              <><LogIn size={16} /> Entrar</>
            )}
          </button>
        </form>

        {/* Footer note */}
        <div className="sf-login__footer">
          ShortForge Admin &nbsp;·&nbsp; Conexão segura via JWT
        </div>
      </div>
    </div>
  )
}
