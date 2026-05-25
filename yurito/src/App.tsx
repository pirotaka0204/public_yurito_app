import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import AuthGate from '@/components/ui/AuthGate'
import InstallPrompt from '@/components/ui/InstallPrompt'
import AdminLayout from '@/pages/admin/AdminLayout'
import ScheduleList from '@/pages/admin/ScheduleList'
import ScheduleEditor from '@/pages/admin/ScheduleEditor'
import Settings from '@/pages/admin/Settings'
import CopingCardEditor from '@/pages/admin/CopingCardEditor'
import UserCardManager from '@/pages/admin/UserCardManager'
import ViewerLayout from '@/pages/viewer/ViewerLayout'
import DayView from '@/pages/viewer/DayView'
import PlaceView from '@/pages/viewer/PlaceView'
import ActivityDetail from '@/pages/viewer/ActivityDetail'
import PinGate from '@/components/ui/PinGate'

export default function App() {
  return (
    <AuthProvider>
      <AuthGate>
        <InstallPrompt />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/view" replace />} />
            <Route path="/admin" element={<PinGate><AdminLayout /></PinGate>}>
              <Route index element={<ScheduleList />} />
              <Route path="schedule/new" element={<ScheduleEditor />} />
              <Route path="schedule/:id" element={<ScheduleEditor />} />
              <Route path="settings" element={<Settings />} />
              <Route path="coping" element={<CopingCardEditor />} />
              <Route path="cards" element={<UserCardManager />} />
            </Route>
            <Route path="/view" element={<ViewerLayout />}>
              <Route index element={<DayView />} />
              <Route path=":scheduleId/:placeId" element={<PlaceView />} />
              <Route path=":scheduleId/:placeId/:blockId" element={<ActivityDetail />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthGate>
    </AuthProvider>
  )
}
