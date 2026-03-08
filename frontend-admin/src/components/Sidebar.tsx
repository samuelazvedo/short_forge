import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Link2, LogOut } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import ChainLinkIcon from './ChainLinkIcon'

export default function Sidebar() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className="sf-sidebar">
      {/* Logo */}
      <div className="sf-sidebar__logo">
        <ChainLinkIcon size={26} color="#00d4ff" />
        <span className="sf-sidebar__logo-text">
          Short<span>Forge</span>
        </span>
      </div>

      {/* Navigation */}
      <nav className="sf-sidebar__nav">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `sf-sidebar__item${isActive ? ' active' : ''}`
          }
        >
          <LayoutDashboard className="sf-sidebar__item-icon" size={18} />
          Dashboard
        </NavLink>

        <NavLink
          to="/links"
          className={({ isActive }) =>
            `sf-sidebar__item${isActive ? ' active' : ''}`
          }
        >
          <Link2 className="sf-sidebar__item-icon" size={18} />
          Links
        </NavLink>
      </nav>

      {/* Footer */}
      <div className="sf-sidebar__footer">
        <div className="sf-sidebar__user">
          <div className="sf-sidebar__avatar">A</div>
          <div className="sf-sidebar__user-info">
            <div className="sf-sidebar__user-name">Admin</div>
            <div className="sf-sidebar__user-role">Administrador</div>
          </div>
        </div>
        <button className="sf-sidebar__item" onClick={handleLogout} style={{ width: '100%', background: 'none', cursor: 'pointer' }}>
          <LogOut className="sf-sidebar__item-icon" size={18} />
          Sair
        </button>
      </div>
    </aside>
  )
}
