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
import WorkspaceChooserPage from './pages/WorkspaceChooserPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/workspace" element={<WorkspaceChooserPage />} />
      <Route path="/setup" element={<SetupPage />} />
      <Route path="/chat" element={<CustomerPortalPage />} />
      <Route path="/benchmarks" element={<Navigate to="/guardrails" replace />} />
      <Route element={<AppShell />}>
        <Route path="/ops" element={<ControlTowerPage />} />
        <Route path="/guardrails" element={<BenchmarksPage />} />
        <Route path="/resolved-tickets" element={<ResolvedTicketsPage />} />
        <Route path="/resolved-tickets/:ticketId" element={<TicketChatPage />} />
        <Route path="/audit" element={<AuditLogPage />} />
        <Route path="/brands" element={<BrandRulesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
