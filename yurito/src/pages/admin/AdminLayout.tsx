import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useSettingsStore } from '@/store/settingsStore'

export default function AdminLayout() {
  const { setAdminUnlocked } = useSettingsStore()
  const navigate = useNavigate()

  function handleLock() {
    setAdminUnlocked(false)
    navigate('/view')
  }

  return (
    <div className="fixed inset-0 flex flex-col" style={{ background: '#F5F0E8' }}>
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b"
        style={{ borderColor: '#E0DBD3', background: '#FFFFFF', minHeight: 64 }}>
        <span className="text-xl font-bold" style={{ color: '#3D3D3D' }}>かんりがめん</span>
        <div className="flex gap-3">
          <button onClick={() => navigate('/view')}
            className="px-4 py-2 rounded-xl text-sm font-bold tap-card"
            style={{ background: '#E87A2A', color: '#FFF' }}>
            こどもがめんへ
          </button>
          <button onClick={handleLock}
            className="px-4 py-2 rounded-xl text-sm font-bold tap-card"
            style={{ background: '#EEE', color: '#666' }}>
            ロック
          </button>
        </div>
      </header>

      {/* Nav */}
      <nav className="flex gap-1 px-4 py-2" style={{ background: '#FFFFFF', borderBottom: '1px solid #E0DBD3' }}>
        {[
          { to: '/admin', label: 'スケジュール', end: true },
          { to: '/admin/cards', label: 'マイカード' },
          { to: '/admin/coping', label: 'よりそいカード' },
          { to: '/admin/settings', label: '設定' },
        ].map(({ to, label, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) =>
              `px-3 py-2 rounded-xl text-sm font-semibold tap-card flex-shrink-0 whitespace-nowrap ${isActive ? 'text-white' : ''}`
            }
            style={({ isActive }) => ({
              background: isActive ? '#3D3D3D' : 'transparent',
              color: isActive ? '#FFF' : '#666',
            })}>
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Content */}
      <div className="flex-1 min-h-0" style={{ overflowY: 'scroll', WebkitOverflowScrolling: 'touch' }}>
        <Outlet />
      </div>
    </div>
  )
}
