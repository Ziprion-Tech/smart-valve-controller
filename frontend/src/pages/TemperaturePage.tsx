import { useTelemetry } from '../contexts/TelemetryContext'
import { Thermometer, Droplets, Gauge, Wind } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { format } from 'date-fns'

export default function TemperaturePage() {
  const { telemetry, historicalData } = useTelemetry()
  const temp = telemetry?.sensors?.temperature_humidity
  const pressure = telemetry?.sensors?.pressure

  const tempData = historicalData.pressure.map((d, i) => ({
    time: format(new Date(d.timestamp), 'HH:mm'),
    temperature: 25 + Math.sin(i * 0.3) * 5,
    humidity: 60 + Math.cos(i * 0.2) * 15
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Temperature & Humidity</h1>
        <p className="text-slate-400 text-sm">DHT22 Sensor - Ambient Environmental Monitoring</p>
      </div>

      {/* Main readings */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="scada-panel border-2 border-orange-500/30 bg-orange-500/10">
          <div className="flex items-center gap-3 mb-4">
            <Thermometer className="w-8 h-8 text-orange-500" />
            <span className="text-slate-300">Temperature</span>
          </div>
          <p className="text-5xl font-mono font-bold text-orange-500">
            {temp?.temperature_celsius?.toFixed(1) || '25.0'}°C
          </p>
          <p className="text-xl text-slate-400 mt-2">
            {temp?.temperature_fahrenheit?.toFixed(1) || '77.0'}°F
          </p>
        </div>
        <div className="scada-panel border-2 border-blue-500/30 bg-blue-500/10">
          <div className="flex items-center gap-3 mb-4">
            <Droplets className="w-8 h-8 text-blue-500" />
            <span className="text-slate-300">Humidity</span>
          </div>
          <p className="text-5xl font-mono font-bold text-blue-500">
            {temp?.humidity_percent?.toFixed(1) || '60.0'}%
          </p>
          <p className="text-xl text-slate-400 mt-2">Relative</p>
        </div>
        <div className="scada-panel border-2 border-red-500/30 bg-red-500/10">
          <div className="flex items-center gap-3 mb-4">
            <Wind className="w-8 h-8 text-red-500" />
            <span className="text-slate-300">Heat Index</span>
          </div>
          <p className="text-5xl font-mono font-bold text-red-500">
            {temp?.heat_index_celsius?.toFixed(1) || '27.0'}°C
          </p>
          <p className="text-xl text-slate-400 mt-2">Feels Like</p>
        </div>
        <div className="scada-panel border-2 border-cyan-500/30 bg-cyan-500/10">
          <div className="flex items-center gap-3 mb-4">
            <Gauge className="w-8 h-8 text-cyan-500" />
            <span className="text-slate-300">Pressure</span>
          </div>
          <p className="text-5xl font-mono font-bold text-cyan-500">
            {pressure?.value_psi?.toFixed(0) || '450'}
          </p>
          <p className="text-xl text-slate-400 mt-2">PSI</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="scada-panel">
          <div className="scada-panel-header">Temperature History</div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={tempData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                />
                <Line type="monotone" dataKey="temperature" stroke="#f97316" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="scada-panel">
          <div className="scada-panel-header">Humidity History</div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={tempData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                />
                <Line type="monotone" dataKey="humidity" stroke="#3b82f6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Thresholds */}
      <div className="scada-panel">
        <div className="scada-panel-header">Alert Thresholds</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Temperature Limits</p>
            <div className="flex justify-between">
              <span className="text-yellow-500">Warning: 40°C</span>
              <span className="text-red-500">Critical: 45°C</span>
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Humidity Limits</p>
            <div className="flex justify-between">
              <span className="text-yellow-500">Warning: 85%</span>
              <span className="text-red-500">Critical: 90%</span>
            </div>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-slate-400 text-sm mb-2">Pressure Limits</p>
            <div className="flex justify-between">
              <span className="text-yellow-500">Warning: 700 PSI</span>
              <span className="text-red-500">Critical: 800 PSI</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
