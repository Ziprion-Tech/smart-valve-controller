import { Menu, Bell, Settings, LogOut, Wifi, WifiOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTelemetry } from '../contexts/TelemetryContext'

interface HeaderProps {
  onMenuToggle: () => void
}

export default function Header({ onMenuToggle }: HeaderProps) {
  const { user, logout } = useAuth()
  const { isConnected, alerts } = useTelemetry()
  
  const unacknowledgedAlerts = alerts.filter(a => !a.acknowledged)

  return (
    <header className="h-16 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-4 z-50">
      {/* Left side - Logo and menu */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="p-2 hover:bg-slate-700 rounded-lg transition-colors lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">SV</span>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-white font-semibold">Smart Valve Controller</h1>
            <p className="text-slate-400 text-xs">IoT SCADA System</p>
          </div>
        </div>
      </div>

      {/* Center - System status */}
      <div className="hidden md:flex items-center gap-6">
        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <Wifi className="w-4 h-4 text-green-500" />
              <span className="text-sm text-green-500">Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-yellow-500" />
              <span className="text-sm text-yellow-500">Simulation Mode</span>
            </>
          )}
        </div>
        
        <div className="h-6 w-px bg-slate-600" />
        
        <div className="text-sm text-slate-400">
          <span className="text-white font-mono">{new Date().toLocaleTimeString()}</span>
        </div>
      </div>

      {/* Right side - Alerts and user */}
      <div className="flex items-center gap-2">
        <button className="relative p-2 hover:bg-slate-700 rounded-lg transition-colors">
          <Bell className="w-5 h-5 text-slate-400" />
          {unacknowledgedAlerts.length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center text-white">
              {unacknowledgedAlerts.length}
            </span>
          )}
        </button>
        
        <button className="p-2 hover:bg-slate-700 rounded-lg transition-colors">
          <Settings className="w-5 h-5 text-slate-400" />
        </button>
        
        <div className="h-6 w-px bg-slate-600 mx-1" />
        
        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right">
            <p className="text-sm text-white">{user?.full_name || user?.username}</p>
            <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
          </div>
          
          <div className="w-9 h-9 bg-slate-600 rounded-full flex items-center justify-center">
            <span className="text-white font-medium">
              {(user?.full_name || user?.username || 'U').charAt(0).toUpperCase()}
            </span>
          </div>
          
          <button
            onClick={logout}
            className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5 text-slate-400" />
          </button>
        </div>
      </div>
    </header>
  )
}
