import { ReactNode } from 'react'
import Sidebar from './Sidebar'

interface LayoutProps {
  children: ReactNode
  breadcrumb?: string
  page?: string
}

export default function Layout({ children, breadcrumb, page }: LayoutProps) {
  return (
    <div className="sf-layout">
      <Sidebar />
      <div className="sf-main">
        {/* Top bar */}
        <header className="sf-topbar">
          <span className="sf-topbar__breadcrumb">
            ShortForge &nbsp;/&nbsp; <strong>{breadcrumb ?? page}</strong>
          </span>
          <div className="sf-topbar__spacer" />
          <div className="sf-topbar__badge">
            <span className="dot" />
            API Online
          </div>
        </header>

        {/* Page content */}
        <div className="sf-page">{children}</div>
      </div>
    </div>
  )
}
