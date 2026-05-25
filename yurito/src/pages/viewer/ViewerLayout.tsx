import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import ChangeAlert from '@/components/change/ChangeAlert'
import StoryViewer from '@/components/viewer/StoryViewer'
import AdminAccessButton from '@/components/ui/AdminAccessButton'
import CopingBoard from '@/components/viewer/CopingBoard'

// No navbar in viewer - clean minimal UI for children
export default function ViewerLayout() {
  const [copingOpen, setCopingOpen] = useState(false)

  return (
    <div className="fixed inset-0 flex flex-col" style={{ background: '#F5F0E8' }}>
      <AdminAccessButton />
      <div className="flex-1 min-h-0">
        <Outlet />
      </div>

      {/* こまったとき floating button - always accessible */}
      <button
        onClick={() => setCopingOpen(true)}
        className="tap-card"
        style={{
          position: 'fixed',
          bottom: 24,
          right: 20,
          zIndex: 40,
          background: '#CC4444',
          color: '#FFF',
          borderRadius: 28,
          padding: '12px 20px',
          fontSize: 15,
          fontWeight: 'bold',
          boxShadow: '0 4px 16px rgba(204,68,68,0.35)',
          border: 'none',
        }}>
        こまったとき
      </button>

      <ChangeAlert />
      <StoryViewer />
      {copingOpen && <CopingBoard onClose={() => setCopingOpen(false)} />}
    </div>
  )
}
