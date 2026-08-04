import { useState } from 'react'
import { Settings, Wifi, WifiOff, Database, Shield, Clock, Server } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTelemetry } from '../contexts/TelemetryContext'

export default function SystemPage() {
  const { user } = useAuth()
  const { telemetry, isConnected } = useTelemetry()
  const [settings, setSettings] = useState({
    telemetryInterval: 1,
    pumpMaxPressure: 800,
    valveOpenTime: 30,
    telegramEnabled: true,
    emailEnabled: false
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">System Configuration</h1>
        <p className="text-slate-400 text-sm">System settings and status monitoring</p>
      </div>

      {/* System status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="scada-panel">
          <div className="flex items-center gap-3 mb-3">
            {isConnected ? (
              <Wifi className="w-6 h-6 text-green-500" />
            ) : (
              <WifiOff className="w-6 h-6 text-yellow-500" />
            )}
            <span className="text-white font-medium">Connection</span>
          </div>
          <p className={`text-lg ${isConnected ? 'text-green-500' : 'text-yellow-500'}`}>
            {isConnected ? 'Connected' : 'Simulation Mode'}
          </p>
        </div>
        <div className="scada-panel">
          <div className="flex items-center gap-3 mb-3">
            <Server className="w-6 h-6 text-blue-500" />
            <span className="text-white font-medium">Backend</span>
          </div>
          <p className="text-lg text-slate-400">localhost:8000</p>
        </div>
        <div className="scada-panel">
          <div className="flex items-center gap-3 mb-3">
            <Database className="w-6 h-6 text-purple-500" />
            <span className="text-white font-medium">Modbus</span>
          </div>
          <p className={`text-lg ${telemetry?.modbus?.connected ? 'text-green-500' : 'text-slate-400'}`}>
            {telemetry?.modbus?.connected ? 'Online' : 'Offline'}
          </p>
        </div>
        <div className="scada-panel">
          <div className="flex items-center gap-3 mb-3">
            <Clock className="w-6 h-6 text-cyan-500" />
            <span className="text-white font-medium">Uptime</span>
          </div>
          <p className="text-lg text-white font-mono">48h 23m</p>
        </div>
      </div>

      {/* User info */}
      <div className="scada-panel">
        <div className="scada-panel-header flex items-center gap-2">
          <Shield className="w-4 h-4" />
          User Information
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Current User</p>
            <p className="text-white text-lg">{user?.full_name || user?.username}</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Role</p>
            <p className="text-white text-lg capitalize">{user?.role}</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Email</p>
            <p className="text-white text-lg">{user?.email}</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Permissions</p>
            <div className="flex gap-2">
              {user?.role === 'admin' && (
                <>
                  <span className="px-2 py-1 bg-green-500/20 text-green-500 rounded text-sm">Full Access</span>
                  <span className="px-2 py-1 bg-blue-500/20 text-blue-500 rounded text-sm">User Management</span>
                </>
              )}
              {user?.role === 'operator' && (
                <>
                  <span className="px-2 py-1 bg-green-500/20 text-green-500 rounded text-sm">Control Access</span>
                  <span className="px-2 py-1 bg-yellow-500/20 text-yellow-500 rounded text-sm">View Only Reports</span>
                </>
              )}
              {user?.role === 'viewer' && (
                <span className="px-2 py-1 bg-slate-500/20 text-slate-400 rounded text-sm">View Only</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* System settings */}
      <div className="scada-panel">
        <div className="scada-panel-header flex items-center gap-2">
          <Settings className="w-4 h-4" />
          System Settings
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-2">Telemetry Update Interval (seconds)</label>
              <input
                type="number"
                value={settings.telemetryInterval}
                onChange={(e) => setSettings({ ...settings, telemetryInterval: parseInt(e.target.value) })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded text-white"
                min="1"
                max="60"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-2">Max Pump Pressure (PSI)</label>
              <input
                type="number"
                value={settings.pumpMaxPressure}
                onChange={(e) => setSettings({ ...settings, pumpMaxPressure: parseInt(e.target.value) })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded text-white"
                min="100"
                max="1000"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-2">Valve Open Time (seconds)</label>
              <input
                type="number"
                value={settings.valveOpenTime}
                onChange={(e) => setSettings({ ...settings, valveOpenTime: parseInt(e.target.value) })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded text-white"
                min="10"
                max="120"
              />
            </div>
          </div>
          <div className="space-y-4">
            <div className="bg-slate-900/50 rounded-lg p-4">
              <p className="text-white font-medium mb-3">Notification Channels</p>
              <div className="space-y-3">
                <label className="flex items-center justify-between">
                  <span className="text-slate-300">Telegram Notifications</span>
                  <input
                    type="checkbox"
                    checked={settings.telegramEnabled}
                    onChange={(e) => setSettings({ ...settings, telegramEnabled: e.target.checked })}
                    className="w-5 h-5 rounded"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span className="text-slate-300">Email Notifications</span>
                  <input
                    type="checkbox"
                    checked={settings.emailEnabled}
                    onChange={(e) => setSettings({ ...settings, emailEnabled: e.target.checked })}
                    className="w-5 h-5 rounded"
                  />
                </label>
              </div>
            </div>
            <button className="w-full scada-button scada-button-primary">
              Save Settings
            </button>
          </div>
        </div>
      </div>

      {/* Hardware info */}
      <div className="scada-panel">
        <div className="scada-panel-header">Hardware Information</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Edge Gateway</p>
            <p className="text-white">Raspberry Pi 5</p>
            <p className="text-slate-400 text-sm mt-1">8GB RAM</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Flow Meter</p>
            <p className="text-white">Ultrasonic DN50-600</p>
            <p className="text-slate-400 text-sm mt-1">RS485 Modbus RTU</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Power System</p>
            <p className="text-white">160W Solar + 70AH Battery</p>
            <p className="text-slate-400 text-sm mt-1">12V DC System</p>
          </div>
        </div>
      </div>
    </div>
  )
}
