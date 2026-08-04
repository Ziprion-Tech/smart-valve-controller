import { Droplets, Activity, ArrowRight, Database } from 'lucide-react'
import { FlowMeterData } from '../../contexts/TelemetryContext'

interface FlowMeterCardProps {
  flow?: FlowMeterData
}

export default function FlowMeterCard({ flow }: FlowMeterCardProps) {
  return (
    <div className="scada-panel h-full">
      <div className="scada-panel-header flex items-center justify-between">
        <span>Flow Meter (RS485 Modbus)</span>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${flow ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className="text-xs text-slate-400">{flow ? 'Online' : 'Offline'}</span>
        </div>
      </div>

      <div className="space-y-4">
        {/* Main flow rate */}
        <div className="bg-slate-900/50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 uppercase">Flow Rate</p>
              <p className="text-4xl font-mono font-bold text-cyan-500">
                {flow?.flow_rate_m3h?.toFixed(1) || '0.0'}
              </p>
              <p className="text-sm text-slate-400">m³/h</p>
            </div>
            <div className="w-16 h-16 bg-cyan-500/20 rounded-full flex items-center justify-center">
              <Droplets className="w-8 h-8 text-cyan-500" />
            </div>
          </div>
        </div>

        {/* Secondary metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-900/50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="w-4 h-4 text-blue-500" />
              <span className="text-xs text-slate-400">Flow Rate</span>
            </div>
            <p className="text-xl font-mono text-white">
              {flow?.flow_rate_lps?.toFixed(2) || '0.00'}
            </p>
            <p className="text-xs text-slate-500">L/s</p>
          </div>

          <div className="bg-slate-900/50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <ArrowRight className="w-4 h-4 text-purple-500" />
              <span className="text-xs text-slate-400">Velocity</span>
            </div>
            <p className="text-xl font-mono text-white">
              {flow?.velocity_ms?.toFixed(3) || '0.000'}
            </p>
            <p className="text-xs text-slate-500">m/s</p>
          </div>
        </div>

        {/* Total volume */}
        <div className="bg-gradient-to-r from-blue-600/20 to-cyan-600/20 border border-blue-500/30 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-500" />
              <span className="text-sm text-slate-300">Total Volume</span>
            </div>
            <div className="text-right">
              <p className="text-xl font-mono font-bold text-white">
                {flow?.total_volume_m3?.toLocaleString() || '0'}
              </p>
              <p className="text-xs text-slate-400">m³</p>
            </div>
          </div>
        </div>

        {/* Flow visualization */}
        <div className="bg-slate-900/50 rounded-lg p-3">
          <p className="text-xs text-slate-400 mb-2">Real-time Flow</p>
          <div className="h-12 relative overflow-hidden bg-slate-800 rounded">
            {/* Animated flow line */}
            <div 
              className="absolute inset-y-0 left-0 animate-flow opacity-30"
              style={{ width: '100%' }}
            />
            {/* Flow bars */}
            <div className="absolute inset-0 flex items-end gap-1 p-1">
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="flex-1 bg-cyan-500 rounded-t transition-all duration-300"
                  style={{ 
                    height: `${30 + Math.random() * 70}%`,
                    opacity: 0.5 + Math.random() * 0.5
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
