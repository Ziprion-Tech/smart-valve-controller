import { useTelemetry } from '../contexts/TelemetryContext'
import { Sun, Battery, Zap, ArrowUp, ArrowDown, TrendingUp } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { format } from 'date-fns'

export default function PowerSystemPage() {
  const { telemetry, historicalData } = useTelemetry()
  const power = telemetry?.power

  const getBatteryColor = (soc: number) => {
    if (soc > 50) return 'text-green-500'
    if (soc > 20) return 'text-yellow-500'
    return 'text-red-500'
  }

  const chartData = historicalData.power.map(d => ({
    time: format(new Date(d.timestamp), 'HH:mm'),
    solar: d.value,
    battery: 75 + Math.sin(d.value / 20) * 15
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Power System</h1>
        <p className="text-slate-400 text-sm">Solar Power & Battery Management</p>
      </div>

      {/* Main power displays */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="scada-panel border-2 border-yellow-500/30 bg-yellow-500/10">
          <div className="flex items-center gap-3 mb-4">
            <Sun className="w-8 h-8 text-yellow-500" />
            <span className="text-slate-300">Solar Power</span>
          </div>
          <p className="text-5xl font-mono font-bold text-yellow-500">
            {power?.solar_power_w?.toFixed(0) || '0'}
          </p>
          <p className="text-xl text-slate-400 mt-2">Watts</p>
          <div className="grid grid-cols-2 gap-2 mt-4 text-sm">
            <div>
              <p className="text-slate-500">Voltage</p>
              <p className="text-white font-mono">{power?.solar_voltage?.toFixed(1) || '0'}V</p>
            </div>
            <div>
              <p className="text-slate-500">Current</p>
              <p className="text-white font-mono">{power?.solar_current?.toFixed(1) || '0'}A</p>
            </div>
          </div>
        </div>
        <div className="scada-panel border-2 border-green-500/30 bg-green-500/10">
          <div className="flex items-center gap-3 mb-4">
            <Battery className={`w-8 h-8 ${getBatteryColor(power?.battery_soc || 0)}`} />
            <span className="text-slate-300">Main Battery</span>
          </div>
          <p className={`text-5xl font-mono font-bold ${getBatteryColor(power?.battery_soc || 0)}`}>
            {power?.battery_soc?.toFixed(1) || '0'}%
          </p>
          <p className="text-xl text-slate-400 mt-2">70AH Capacity</p>
          <div className="h-4 bg-slate-700 rounded-full mt-4 overflow-hidden">
            <div
              className={`h-full ${power?.battery_soc && power.battery_soc > 50 ? 'bg-green-500' : power?.battery_soc && power.battery_soc > 20 ? 'bg-yellow-500' : 'bg-red-500'}`}
              style={{ width: `${power?.battery_soc || 0}%` }}
            />
          </div>
        </div>
        <div className="scada-panel border-2 border-green-500/30 bg-green-500/10">
          <div className="flex items-center gap-3 mb-4">
            <ArrowUp className="w-8 h-8 text-green-500" />
            <span className="text-slate-300">Charging</span>
          </div>
          <p className="text-5xl font-mono font-bold text-green-500">
            {power?.charge_current?.toFixed(1) || '0'}
          </p>
          <p className="text-xl text-slate-400 mt-2">Amps</p>
          <div className="mt-4 text-sm">
            <p className="text-slate-500">Battery Voltage</p>
            <p className="text-white font-mono">{power?.battery_voltage?.toFixed(1) || '0'}V</p>
          </div>
        </div>
        <div className="scada-panel border-2 border-red-500/30 bg-red-500/10">
          <div className="flex items-center gap-3 mb-4">
            <ArrowDown className="w-8 h-8 text-red-500" />
            <span className="text-slate-300">Load</span>
          </div>
          <p className="text-5xl font-mono font-bold text-red-500">
            {power?.load_current?.toFixed(1) || '0'}
          </p>
          <p className="text-xl text-slate-400 mt-2">Amps</p>
          <div className="mt-4 text-sm">
            <p className="text-slate-500">Power Consumed</p>
            <p className="text-white font-mono">{((power?.load_current || 0) * (power?.battery_voltage || 12)).toFixed(0)}W</p>
          </div>
        </div>
      </div>

      {/* Solar generation chart */}
      <div className="scada-panel">
        <div className="scada-panel-header flex items-center justify-between">
          <span>Solar Generation (24h)</span>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-yellow-500" />
            <span className="text-sm text-slate-400">2.85 kWh today</span>
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="solarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#eab308" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#eab308" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
              />
              <Area type="monotone" dataKey="solar" stroke="#eab308" strokeWidth={2} fill="url(#solarGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Secondary system */}
      <div className="scada-panel">
        <div className="scada-panel-header">Flow Meter Power System (Secondary)</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Solar Panel (40W)</p>
            <p className="text-2xl font-mono text-yellow-500">{power?.secondary_solar_voltage?.toFixed(1) || '18.0'}V</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Battery (26AH)</p>
            <p className={`text-2xl font-mono ${getBatteryColor(power?.secondary_battery_soc || 0)}`}>
              {power?.secondary_battery_soc?.toFixed(1) || '85.0'}%
            </p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Battery Voltage</p>
            <p className="text-2xl font-mono text-green-500">{power?.secondary_battery_voltage?.toFixed(1) || '13.2'}V</p>
          </div>
        </div>
      </div>
    </div>
  )
}
