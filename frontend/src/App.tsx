import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import AuditLogPage from './pages/AuditLogPage'
import BenchmarksPage from './pages/BenchmarksPage'
import BrandRulesPage from './pages/BrandRulesPage'
import ControlTowerPage from './pages/ControlTowerPage'
import CustomerPortalPage from './pages/CustomerPortalPage'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import ResolvedTicketsPage from './pages/ResolvedTicketsPage'
import SetupPage from './pages/SetupPage'
import TicketChatPage from './pages/TicketChatPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/setup" element={<SetupPage />} />
      <Route path="/benchmarks" element={<BenchmarksPage />} />
      <Route path="/chat" element={<CustomerPortalPage />} />
      <Route element={<AppShell />}>
        <Route path="/ops" element={<ControlTowerPage />} />
        <Route path="/resolved-tickets" element={<ResolvedTicketsPage />} />
        <Route path="/resolved-tickets/:ticketId" element={<TicketChatPage />} />
        <Route path="/audit" element={<AuditLogPage />} />
        <Route path="/brands" element={<BrandRulesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
