import { useTelemetry } from '../contexts/TelemetryContext'
import { Bell, AlertTriangle, AlertCircle, Info, CheckCircle, Filter } from 'lucide-react'
import { useState } from 'react'

export default function AlertsPage() {
  const { alerts, acknowledgeAlert } = useTelemetry()
  const [filter, setFilter] = useState<'all' | 'active' | 'acknowledged'>('all')

  // Sample alerts for demo
  const displayAlerts = [
    { id: 1, type: 'critical', message: 'Pressure spike detected (780 PSI)', timestamp: new Date(Date.now() - 1800000).toISOString(), acknowledged: false, source: 'Pressure Sensor' },
    { id: 2, type: 'warning', message: 'Battery SOC below 25% threshold', timestamp: new Date(Date.now() - 3600000).toISOString(), acknowledged: false, source: 'Power System' },
    { id: 3, type: 'info', message: 'Flow rate stabilized at 152 m³/h', timestamp: new Date(Date.now() - 5400000).toISOString(), acknowledged: true, source: 'Flow Meter' },
    { id: 4, type: 'warning', message: 'Temperature above normal (38°C)', timestamp: new Date(Date.now() - 7200000).toISOString(), acknowledged: true, source: 'DHT22 Sensor' },
    { id: 5, type: 'info', message: 'Valve position changed to 50%', timestamp: new Date(Date.now() - 9000000).toISOString(), acknowledged: true, source: 'Valve Controller' },
    { id: 6, type: 'critical', message: 'Pump overload fault detected', timestamp: new Date(Date.now() - 10800000).toISOString(), acknowledged: true, source: 'Pump Controller' },
  ]

  const filteredAlerts = displayAlerts.filter(alert => {
    if (filter === 'active') return !alert.acknowledged
    if (filter === 'acknowledged') return alert.acknowledged
    return true
  })

  const getSeverityIcon = (type: string) => {
    switch (type) {
      case 'critical': return <AlertTriangle className="w-5 h-5 text-red-500" />
      case 'warning': return <AlertCircle className="w-5 h-5 text-yellow-500" />
      default: return <Info className="w-5 h-5 text-blue-500" />
    }
  }

  const getSeverityBg = (type: string) => {
    switch (type) {
      case 'critical': return 'bg-red-500/10 border-red-500/30'
      case 'warning': return 'bg-yellow-500/10 border-yellow-500/30'
      default: return 'bg-blue-500/10 border-blue-500/30'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Alerts & Notifications</h1>
          <p className="text-slate-400 text-sm">System alerts and notification history</p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white"
          >
            <option value="all">All Alerts</option>
            <option value="active">Active</option>
            <option value="acknowledged">Acknowledged</option>
          </select>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="scada-panel border-2 border-red-500/30 bg-red-500/10">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-red-500" />
            <div>
              <p className="text-3xl font-mono font-bold text-red-500">1</p>
              <p className="text-slate-400 text-sm">Critical</p>
            </div>
          </div>
        </div>
        <div className="scada-panel border-2 border-yellow-500/30 bg-yellow-500/10">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-8 h-8 text-yellow-500" />
            <div>
              <p className="text-3xl font-mono font-bold text-yellow-500">2</p>
              <p className="text-slate-400 text-sm">Warning</p>
            </div>
          </div>
        </div>
        <div className="scada-panel border-2 border-blue-500/30 bg-blue-500/10">
          <div className="flex items-center gap-3">
            <Info className="w-8 h-8 text-blue-500" />
            <div>
              <p className="text-3xl font-mono font-bold text-blue-500">3</p>
              <p className="text-slate-400 text-sm">Info</p>
            </div>
          </div>
        </div>
        <div className="scada-panel border-2 border-green-500/30 bg-green-500/10">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-green-500" />
            <div>
              <p className="text-3xl font-mono font-bold text-green-500">4</p>
              <p className="text-slate-400 text-sm">Acknowledged</p>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts list */}
      <div className="scada-panel">
        <div className="scada-panel-header flex items-center justify-between">
          <span>Alert History</span>
          <span className="text-sm text-slate-400">{filteredAlerts.length} alerts</span>
        </div>
        <div className="space-y-3">
          {filteredAlerts.map(alert => (
            <div
              key={alert.id}
              className={`p-4 rounded-lg border ${getSeverityBg(alert.type)} ${alert.acknowledged ? 'opacity-60' : ''}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  {getSeverityIcon(alert.type)}
                  <div>
                    <p className="text-white font-medium">{alert.message}</p>
                    <div className="flex items-center gap-4 mt-2 text-sm">
                      <span className="text-slate-400">{alert.source}</span>
                      <span className="text-slate-400">{new Date(alert.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                {!alert.acknowledged && (
                  <button
                    onClick={() => acknowledgeAlert(alert.id)}
                    className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-sm text-white transition-colors"
                  >
                    Acknowledge
                  </button>
                )}
                {alert.acknowledged && (
                  <span className="flex items-center gap-1 text-green-500 text-sm">
                    <CheckCircle className="w-4 h-4" />
                    Acknowledged
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Notification settings */}
      <div className="scada-panel">
        <div className="scada-panel-header">Notification Settings</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-white font-medium mb-3">Telegram Notifications</p>
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-slate-300">Critical alerts</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-slate-300">Warning alerts</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="w-4 h-4 rounded" />
                <span className="text-slate-300">Info alerts</span>
              </label>
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-white font-medium mb-3">Email Notifications</p>
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-slate-300">Critical alerts</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="w-4 h-4 rounded" />
                <span className="text-slate-300">Warning alerts</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="w-4 h-4 rounded" />
                <span className="text-slate-300">Daily summary</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
