import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import BrandRulesPage from './pages/BrandRulesPage'
import ControlTowerPage from './pages/ControlTowerPage'
import CustomerPortalPage from './pages/CustomerPortalPage'
import ResolvedTicketsPage from './pages/ResolvedTicketsPage'
import TicketChatPage from './pages/TicketChatPage'

export default function App() {
  return (
    <Routes>
      <Route path="/chat" element={<CustomerPortalPage />} />
      <Route element={<AppShell />}>
        <Route path="/" element={<ControlTowerPage />} />
        <Route path="/resolved-tickets" element={<ResolvedTicketsPage />} />
        <Route path="/resolved-tickets/:ticketId" element={<TicketChatPage />} />
        <Route path="/brands" element={<BrandRulesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
