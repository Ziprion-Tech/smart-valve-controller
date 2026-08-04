import { Bell, AlertTriangle, AlertCircle, Info, CheckCircle } from 'lucide-react'
import { useTelemetry } from '../../contexts/TelemetryContext'

export default function AlertsCard() {
  const { alerts, acknowledgeAlert } = useTelemetry()

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return AlertTriangle
      case 'warning': return AlertCircle
      case 'info': return Info
      default: return Bell
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-500 bg-red-500/10 border-red-500/30'
      case 'warning': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30'
      case 'info': return 'text-blue-500 bg-blue-500/10 border-blue-500/30'
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/30'
    }
  }

  // Sample alerts if none exist
  const displayAlerts = alerts.length > 0 ? alerts : [
    {
      id: 1,
      type: 'warning' as const,
      message: 'Battery SOC below 25% threshold',
      timestamp: new Date().toISOString(),
      acknowledged: false
    },
    {
      id: 2,
      type: 'info' as const,
      message: 'Flow rate stabilized at 152 m³/h',
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      acknowledged: false
    },
    {
      id: 3,
      type: 'critical' as const,
      message: 'Pressure spike detected (780 PSI)',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      acknowledged: true
    }
  ]

  return (
    <div className="scada-panel h-full">
      <div className="scada-panel-header flex items-center justify-between">
        <span>Recent Alerts</span>
        <span className="px-2 py-0.5 bg-slate-700 rounded text-xs text-slate-300">
          {displayAlerts.filter(a => !a.acknowledged).length} active
        </span>
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto">
        {displayAlerts.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500" />
            <p>No alerts</p>
          </div>
        ) : (
          displayAlerts.map(alert => {
            const Icon = getSeverityIcon(alert.type)
            return (
              <div
                key={alert.id}
                className={`p-3 rounded-lg border ${getSeverityColor(alert.type)} ${
                  alert.acknowledged ? 'opacity-50' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white">{alert.message}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                  {!alert.acknowledged && (
                    <button
                      onClick={() => acknowledgeAlert(alert.id)}
                      className="text-xs px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded transition-colors"
                    >
                      Ack
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
