import { Thermometer, Droplets, Gauge, TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface SensorCardProps {
  title: string
  value?: number
  unit: string
  type: 'temperature' | 'humidity' | 'pressure'
  min?: number
  max?: number
  thresholds?: {
    warning?: number
    danger?: number
  }
}

export default function SensorCard({ 
  title, 
  value, 
  unit, 
  type,
  min = 0,
  max = 100,
  thresholds 
}: SensorCardProps) {
  const displayValue = value?.toFixed(1) || '--'
  
  const getIcon = () => {
    switch (type) {
      case 'temperature': return Thermometer
      case 'humidity': return Droplets
      case 'pressure': return Gauge
    }
  }

  const getStatus = () => {
    if (value === undefined) return 'unknown'
    if (thresholds?.danger && value >= thresholds.danger) return 'danger'
    if (thresholds?.warning && value >= thresholds.warning) return 'warning'
    return 'ok'
  }

  const getColor = () => {
    const status = getStatus()
    switch (status) {
      case 'danger': return 'text-red-500'
      case 'warning': return 'text-yellow-500'
      case 'ok': return 'text-green-500'
      default: return 'text-slate-400'
    }
  }

  const getBgColor = () => {
    const status = getStatus()
    switch (status) {
      case 'danger': return 'bg-red-500/10 border-red-500/30'
      case 'warning': return 'bg-yellow-500/10 border-yellow-500/30'
      case 'ok': return 'bg-green-500/10 border-green-500/30'
      default: return 'bg-slate-500/10 border-slate-500/30'
    }
  }

  const Icon = getIcon()

  // Calculate gauge percentage
  const gaugePercent = value !== undefined 
    ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
    : 0

  return (
    <div className={`scada-panel border-2 transition-colors ${getBgColor()}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon className={`w-5 h-5 ${getColor()}`} />
          <span className="scada-label">{title}</span>
        </div>
        {getStatus() === 'danger' && (
          <span className="px-2 py-0.5 bg-red-500/20 text-red-500 text-xs rounded animate-pulse">
            HIGH
          </span>
        )}
      </div>

      <div className="text-center">
        <p className={`text-3xl font-mono font-bold ${getColor()}`}>
          {displayValue}
        </p>
        <p className="text-sm text-slate-400">{unit}</p>
      </div>

      {/* Gauge bar */}
      <div className="mt-4">
        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all duration-300 ${
              getStatus() === 'danger' 
                ? 'bg-red-500' 
                : getStatus() === 'warning'
                  ? 'bg-yellow-500'
                  : 'bg-green-500'
            }`}
            style={{ width: `${gaugePercent}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-xs text-slate-500">{min}{unit}</span>
          <span className="text-xs text-slate-500">{max}{unit}</span>
        </div>
      </div>

      {/* Threshold markers */}
      {thresholds && (
        <div className="relative h-1 mt-2">
          {thresholds.warning && (
            <div 
              className="absolute w-0.5 h-3 bg-yellow-500 -top-1"
              style={{ left: `${((thresholds.warning - min) / (max - min)) * 100}%` }}
            />
          )}
          {thresholds.danger && (
            <div 
              className="absolute w-0.5 h-3 bg-red-500 -top-1"
              style={{ left: `${((thresholds.danger - min) / (max - min)) * 100}%` }}
            />
          )}
        </div>
      )}
    </div>
  )
}
