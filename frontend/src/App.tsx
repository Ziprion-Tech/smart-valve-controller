import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from './components/Dashboard'
import FlowMonitoringPage from './pages/FlowMonitoringPage'
import TemperaturePage from './pages/TemperaturePage'
import PowerSystemPage from './pages/PowerSystemPage'
import AnalyticsPage from './pages/AnalyticsPage'
import AlertsPage from './pages/AlertsPage'
import SystemPage from './pages/SystemPage'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import Login from './components/Login'
import ChatBot from './components/ChatBot'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { TelemetryProvider } from './contexts/TelemetryContext'
import { ChatProvider } from './contexts/ChatContext'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }
  
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />
}

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  
  return (
    <div className="min-h-screen flex flex-col">
      <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
      <div className="flex flex-1">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="flex-1 overflow-auto p-6 bg-slate-900 scada-grid">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/flow" element={<FlowMonitoringPage />} />
            <Route path="/temperature" element={<TemperaturePage />} />
            <Route path="/power" element={<PowerSystemPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/system" element={<SystemPage />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
      <ChatBot />
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <TelemetryProvider>
        <ChatProvider>
          <Router basename={import.meta.env.BASE_URL}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Router>
        </ChatProvider>
      </TelemetryProvider>
    </AuthProvider>
  )
}

export default App
