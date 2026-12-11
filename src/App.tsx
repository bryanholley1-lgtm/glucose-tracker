import { useEffect } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Droplet, History as HistoryIcon, LayoutGrid, Moon, Plus, ShieldCheck, Sparkles, Sun } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import LogEntry from './pages/LogEntry'
import History from './pages/History'
import Analysis from './pages/Analysis'
import { saveUnit, useUnit } from './lib/storage'
import { setTheme, useTheme } from './lib/theme'

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/log', label: 'Log Reading', icon: Plus },
  { to: '/history', label: 'History', icon: HistoryIcon },
  { to: '/analysis', label: 'Insights', icon: Sparkles },
]

function Brand() {
  return (
    <NavLink to="/" className="brand">
      <span className="brand-mark">
        <Droplet size={18} strokeWidth={2.4} fill="currentColor" />
      </span>
      <span>
        <div className="brand-name">Lumen</div>
        <div className="brand-tag">Glucose intelligence</div>
      </span>
    </NavLink>
  )
}

function UnitToggle() {
  const unit = useUnit()
  return (
    <div className="segmented" role="group" aria-label="Glucose unit">
      {(['mg/dL', 'mmol/L'] as const).map((u) => (
        <button key={u} type="button" className={unit === u ? 'active' : ''} onClick={() => saveUnit(u)}>
          {u}
        </button>
      ))}
    </div>
  )
}

function ThemeToggle() {
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button type="button" className="icon-btn" onClick={() => setTheme(next)} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}

function ThemeTab() {
  const theme = useTheme()
  return (
    <button type="button" className="tab tab-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      {theme === 'dark' ? 'Light' : 'Dark'}
    </button>
  )
}

export default function App() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <nav className="nav" aria-label="Main">
          <span className="eyebrow nav-label">Menu</span>
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="nav-item">
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-row">
            <UnitToggle />
            <ThemeToggle />
          </div>
          <div className="privacy-note">
            <ShieldCheck size={16} />
            <span>Your data stays private on this device. Not a substitute for medical advice.</span>
          </div>
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <Brand />
          <div className="topbar-actions">
            <UnitToggle />
          </div>
        </header>

        <main className="page" key={pathname}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/log" element={<LogEntry />} />
            <Route path="/history" element={<History />} />
            <Route path="/analysis" element={<Analysis />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {pathname !== '/log' && (
        <nav className="tabbar" aria-label="Main">
          <NavLink to="/" end className="tab">
            <LayoutGrid size={20} />
            Overview
          </NavLink>
          <NavLink to="/history" className="tab">
            <HistoryIcon size={20} />
            History
          </NavLink>
          <NavLink to="/log" className="tab-fab" aria-label="Log reading">
            <Plus size={24} strokeWidth={2.5} />
          </NavLink>
          <NavLink to="/analysis" className="tab">
            <Sparkles size={20} />
            Insights
          </NavLink>
          <ThemeTab />
        </nav>
      )}
    </div>
  )
}
