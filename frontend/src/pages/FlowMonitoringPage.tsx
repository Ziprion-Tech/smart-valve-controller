import { useTelemetry } from '../contexts/TelemetryContext'
import { Droplets, Activity, ArrowRight, Database, TrendingUp, Clock } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { format } from 'date-fns'

export default function FlowMonitoringPage() {
  const { telemetry, historicalData } = useTelemetry()

  const chartData = historicalData.flow.map(d => ({
    time: format(new Date(d.timestamp), 'HH:mm'),
    value: d.value
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Flow Monitoring</h1>
        <p className="text-slate-400 text-sm">Ultrasonic Flow Meter - RS485 Modbus Communication</p>
      </div>

      {/* Main flow rate display */}
      <div className="scada-panel">
        <div className="scada-panel-header flex items-center justify-between">
          <span>Current Flow Rate</span>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${telemetry?.flow ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-xs text-slate-400">{telemetry?.flow ? 'Online' : 'Offline'}</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-slate-900/50 rounded-lg p-6 text-center">
            <Droplets className="w-12 h-12 text-cyan-500 mx-auto mb-3" />
            <p className="text-4xl font-mono font-bold text-cyan-500">
              {telemetry?.flow?.flow_rate_m3h?.toFixed(1) || '0.0'}
            </p>
            <p className="text-slate-400 mt-1">m³/h</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-6 text-center">
            <Activity className="w-12 h-12 text-blue-500 mx-auto mb-3" />
            <p className="text-4xl font-mono font-bold text-blue-500">
              {telemetry?.flow?.flow_rate_lps?.toFixed(2) || '0.00'}
            </p>
            <p className="text-slate-400 mt-1">Liters/sec</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-6 text-center">
            <ArrowRight className="w-12 h-12 text-purple-500 mx-auto mb-3" />
            <p className="text-4xl font-mono font-bold text-purple-500">
              {telemetry?.flow?.velocity_ms?.toFixed(3) || '0.000'}
            </p>
            <p className="text-slate-400 mt-1">m/s Velocity</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-6 text-center">
            <Database className="w-12 h-12 text-green-500 mx-auto mb-3" />
            <p className="text-4xl font-mono font-bold text-green-500">
              {telemetry?.flow?.total_volume_m3?.toLocaleString() || '0'}
            </p>
            <p className="text-slate-400 mt-1">m³ Total Volume</p>
          </div>
        </div>
      </div>

      {/* Real-time flow chart */}
      <div className="scada-panel">
        <div className="scada-panel-header flex items-center justify-between">
          <span>Flow Rate History (24h)</span>
          <div className="flex gap-2">
            {['1H', '6H', '12H', '24H'].map(range => (
              <button key={range} className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-sm text-slate-300">
                {range}
              </button>
            ))}
          </div>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="flowGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                labelStyle={{ color: '#94a3b8' }}
              />
              <Area type="monotone" dataKey="value" stroke="#06b6d4" strokeWidth={2} fill="url(#flowGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Flow meter stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="scada-panel">
          <div className="scada-panel-header">Daily Summary</div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-slate-400">Total Volume Today</span>
              <span className="text-white font-mono">3,650 m³</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Average Flow Rate</span>
              <span className="text-white font-mono">152 m³/h</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Peak Flow Rate</span>
              <span className="text-white font-mono">198 m³/h</span>
            </div>
          </div>
        </div>
        <div className="scada-panel">
          <div className="scada-panel-header">Pipe Status</div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-slate-400">Pipe Size</span>
              <span className="text-white font-mono">400mm OD</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Fill Level</span>
              <span className="text-white font-mono">85%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Reynolds Number</span>
              <span className="text-white font-mono">42,500</span>
            </div>
          </div>
        </div>
        <div className="scada-panel">
          <div className="scada-panel-header">Meter Info</div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-slate-400">Meter Type</span>
              <span className="text-white font-mono">Ultrasonic</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Range</span>
              <span className="text-white font-mono">DN50-600</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Protocol</span>
              <span className="text-white font-mono">Modbus RTU</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
