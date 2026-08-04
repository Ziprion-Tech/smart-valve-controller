import { Sun, Battery, Zap, ArrowDown, ArrowUp } from 'lucide-react'
import { PowerSystemStatus } from '../../contexts/TelemetryContext'

interface PowerSystemCardProps {
  power?: PowerSystemStatus
}

export default function PowerSystemCard({ power }: PowerSystemCardProps) {
  const getBatteryColor = (soc: number) => {
    if (soc > 50) return 'text-green-500'
    if (soc > 20) return 'text-yellow-500'
    return 'text-red-500'
  }

  const getBatteryBarColor = (soc: number) => {
    if (soc > 50) return 'bg-green-500'
    if (soc > 20) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  return (
    <div className="scada-panel">
      <div className="scada-panel-header flex items-center justify-between">
        <span>Power System</span>
        <div className="flex items-center gap-1">
          <Sun className="w-4 h-4 text-yellow-500" />
          <span className="text-xs text-slate-400">Solar</span>
        </div>
      </div>

      <div className="space-y-3">
        {/* Solar panel status */}
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Sun className="w-5 h-5 text-yellow-500" />
              <span className="text-sm text-slate-300">160W Solar Panel</span>
            </div>
            <span className="text-sm font-mono text-yellow-500">
              {power?.solar_power_w?.toFixed(0) || '0'}W
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900/50 rounded p-2">
              <span className="text-slate-400">Voltage</span>
              <p className="text-white font-mono">{power?.solar_voltage?.toFixed(1) || '--'}V</p>
            </div>
            <div className="bg-slate-900/50 rounded p-2">
              <span className="text-slate-400">Current</span>
              <p className="text-white font-mono">{power?.solar_current?.toFixed(1) || '--'}A</p>
            </div>
          </div>
        </div>

        {/* Main battery */}
        <div className="bg-slate-900/50 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Battery className={`w-5 h-5 ${getBatteryColor(power?.battery_soc || 0)}`} />
              <span className="text-sm text-slate-300">Main Battery (70AH)</span>
            </div>
            <span className={`text-sm font-mono ${getBatteryColor(power?.battery_soc || 0)}`}>
              {power?.battery_soc?.toFixed(1) || '--'}%
            </span>
          </div>
          
          {/* Battery bar */}
          <div className="h-4 bg-slate-700 rounded-full overflow-hidden mb-2">
            <div 
              className={`h-full ${getBatteryBarColor(power?.battery_soc || 0)} transition-all duration-300`}
              style={{ width: `${power?.battery_soc || 0}%` }}
            />
          </div>
          
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="text-center">
              <ArrowUp className="w-3 h-3 text-green-500 mx-auto mb-1" />
              <span className="text-slate-400 block">Charge</span>
              <span className="text-white font-mono">{power?.charge_current?.toFixed(1) || '--'}A</span>
            </div>
            <div className="text-center">
              <ArrowDown className="w-3 h-3 text-red-500 mx-auto mb-1" />
              <span className="text-slate-400 block">Load</span>
              <span className="text-white font-mono">{power?.load_current?.toFixed(1) || '--'}A</span>
            </div>
            <div className="text-center">
              <Zap className="w-3 h-3 text-blue-500 mx-auto mb-1" />
              <span className="text-slate-400 block">Voltage</span>
              <span className="text-white font-mono">{power?.battery_voltage?.toFixed(1) || '--'}V</span>
            </div>
          </div>
        </div>

        {/* Flow meter battery (secondary) */}
        {power?.secondary_battery_soc !== undefined && (
          <div className="bg-slate-900/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Battery className={`w-4 h-4 ${getBatteryColor(power.secondary_battery_soc)}`} />
                <span className="text-xs text-slate-400">Flow Meter Battery (26AH)</span>
              </div>
              <span className={`text-xs font-mono ${getBatteryColor(power.secondary_battery_soc)}`}>
                {power.secondary_battery_soc?.toFixed(1)}%
              </span>
            </div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div 
                className={`h-full ${getBatteryBarColor(power.secondary_battery_soc)} transition-all duration-300`}
                style={{ width: `${power.secondary_battery_soc}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
