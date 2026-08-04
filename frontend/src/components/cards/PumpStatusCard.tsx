import { Power, AlertTriangle, Clock, Zap } from 'lucide-react'
import { PumpStatus, useTelemetry } from '../../contexts/TelemetryContext'
import { useAuth } from '../../contexts/AuthContext'

interface PumpStatusCardProps {
  pump?: PumpStatus
}

export default function PumpStatusCard({ pump }: PumpStatusCardProps) {
  const { sendCommand } = useTelemetry()
  const { hasPermission } = useAuth()

  const getStateColor = (state: string) => {
    switch (state) {
      case 'on': return 'text-green-500'
      case 'off': return 'text-slate-400'
      case 'fault': return 'text-red-500'
      case 'starting':
      case 'stopping': return 'text-yellow-500'
      default: return 'text-slate-400'
    }
  }

  const getStateBg = (state: string) => {
    switch (state) {
      case 'on': return 'bg-green-500/20 border-green-500'
      case 'off': return 'bg-slate-500/20 border-slate-500'
      case 'fault': return 'bg-red-500/20 border-red-500 scada-glow-red'
      default: return 'bg-yellow-500/20 border-yellow-500'
    }
  }

  const isRunning = pump?.state === 'on'
  const isFault = pump?.state === 'fault'

  return (
    <div className="scada-panel h-full">
      <div className="scada-panel-header flex items-center justify-between">
        <span>Master Pump (40-50 HP)</span>
        {isFault && (
          <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />
        )}
      </div>

      {/* Status indicator */}
      <div className={`p-4 rounded-lg border-2 mb-4 ${getStateBg(pump?.state || 'off')}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase">Status</p>
            <p className={`text-2xl font-bold ${getStateColor(pump?.state || 'off')}`}>
              {pump?.state?.toUpperCase() || 'UNKNOWN'}
            </p>
          </div>
          <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
            isRunning ? 'bg-green-500/30 scada-glow-green' : 'bg-slate-600/30'
          }`}>
            <Power className={`w-8 h-8 ${isRunning ? 'text-green-500' : 'text-slate-500'}`} />
          </div>
        </div>
      </div>

      {/* Power metrics */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-slate-900/50 rounded p-2 text-center">
          <Zap className="w-4 h-4 text-yellow-500 mx-auto mb-1" />
          <p className="text-lg font-mono text-white">{pump?.power_kw?.toFixed(1) || '--'}</p>
          <p className="text-xs text-slate-400">kW</p>
        </div>
        <div className="bg-slate-900/50 rounded p-2 text-center">
          <p className="text-lg font-mono text-white">{pump?.voltage?.toFixed(0) || '--'}</p>
          <p className="text-xs text-slate-400">Volts</p>
        </div>
        <div className="bg-slate-900/50 rounded p-2 text-center">
          <p className="text-lg font-mono text-white">{pump?.current?.toFixed(1) || '--'}</p>
          <p className="text-xs text-slate-400">Amps</p>
        </div>
      </div>

      {/* Runtime */}
      <div className="flex items-center gap-2 text-sm text-slate-400 mb-4">
        <Clock className="w-4 h-4" />
        <span>Runtime: <span className="text-white font-mono">{pump?.runtime_hours?.toFixed(1) || 0}</span> hours</span>
      </div>

      {/* Fault message */}
      {isFault && pump?.fault_message && (
        <div className="bg-red-900/30 border border-red-700 rounded p-2 mb-4 text-sm text-red-400">
          {pump.fault_message}
        </div>
      )}

      {/* Control buttons */}
      {hasPermission('operator') && (
        <div className="flex gap-2">
          {!isRunning ? (
            <button
              onClick={() => sendCommand('pump_start')}
              className="flex-1 scada-button scada-button-success flex items-center justify-center gap-2"
            >
              <Power className="w-4 h-4" />
              Start
            </button>
          ) : (
            <button
              onClick={() => sendCommand('pump_stop')}
              className="flex-1 scada-button scada-button-warning flex items-center justify-center gap-2"
            >
              <Power className="w-4 h-4" />
              Stop
            </button>
          )}
          <button
            onClick={() => sendCommand('pump_emergency_stop')}
            className="scada-button scada-button-danger flex items-center justify-center gap-2"
          >
            <AlertTriangle className="w-4 h-4" />
            E-Stop
          </button>
        </div>
      )}
    </div>
  )
}
