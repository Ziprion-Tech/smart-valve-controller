import { useState } from 'react'
import { BarChart3, TrendingUp, Download, Calendar } from 'lucide-react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { format } from 'date-fns'

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState('24h')

  const flowData = Array.from({ length: 24 }, (_, i) => ({
    hour: format(new Date(Date.now() - (23 - i) * 3600000), 'HH:mm'),
    flowRate: 150 + Math.random() * 40 - 20,
    volume: 1500 + i * 150
  }))

  const powerData = Array.from({ length: 24 }, (_, i) => {
    const hour = (new Date().getHours() - 23 + i + 24) % 24
    const solarFactor = Math.max(0, (6 - Math.abs(hour - 12)) / 6)
    return {
      hour: format(new Date(Date.now() - (23 - i) * 3600000), 'HH:mm'),
      solar: Math.max(0, 140 * solarFactor + Math.random() * 20 - 10),
      consumption: 15 + Math.random() * 10
    }
  })

  const dailyStats = [
    { day: 'Mon', flow: 3650, power: 2.8 },
    { day: 'Tue', flow: 3420, power: 2.5 },
    { day: 'Wed', flow: 3780, power: 3.1 },
    { day: 'Thu', flow: 3550, power: 2.7 },
    { day: 'Fri', flow: 3690, power: 2.9 },
    { day: 'Sat', flow: 2100, power: 1.8 },
    { day: 'Sun', flow: 1800, power: 1.5 }
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics & Reports</h1>
          <p className="text-slate-400 text-sm">Historical data analysis and reporting</p>
        </div>
        <button className="scada-button scada-button-primary flex items-center gap-2">
          <Download className="w-4 h-4" />
          Export Report
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="scada-panel">
          <p className="text-slate-400 text-sm">Total Flow (24h)</p>
          <p className="text-3xl font-mono font-bold text-cyan-500">3,650 m³</p>
          <p className="text-green-500 text-sm mt-1">↑ 5.2% vs yesterday</p>
        </div>
        <div className="scada-panel">
          <p className="text-slate-400 text-sm">Solar Generated</p>
          <p className="text-3xl font-mono font-bold text-yellow-500">2.85 kWh</p>
          <p className="text-green-500 text-sm mt-1">↑ 12% vs yesterday</p>
        </div>
        <div className="scada-panel">
          <p className="text-slate-400 text-sm">Pump Runtime</p>
          <p className="text-3xl font-mono font-bold text-blue-500">18.5 hrs</p>
          <p className="text-slate-400 text-sm mt-1">77% duty cycle</p>
        </div>
        <div className="scada-panel">
          <p className="text-slate-400 text-sm">Alerts Today</p>
          <p className="text-3xl font-mono font-bold text-orange-500">3</p>
          <p className="text-green-500 text-sm mt-1">2 acknowledged</p>
        </div>
      </div>

      {/* Flow analytics chart */}
      <div className="scada-panel">
        <div className="scada-panel-header flex items-center justify-between">
          <span>Flow Rate & Volume Trend</span>
          <div className="flex gap-2">
            {['1H', '6H', '12H', '24H', '7D'].map(range => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1 rounded text-sm ${timeRange === range ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={flowData}>
              <defs>
                <linearGradient id="flowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="hour" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
              <Legend />
              <Area type="monotone" dataKey="flowRate" name="Flow Rate (m³/h)" stroke="#06b6d4" fill="url(#flowGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Power analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="scada-panel">
          <div className="scada-panel-header">Solar vs Consumption</div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={powerData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="hour" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
                <Legend />
                <Area type="monotone" dataKey="solar" name="Solar (W)" stroke="#eab308" fill="rgba(234,179,8,0.2)" />
                <Area type="monotone" dataKey="consumption" name="Load (W)" stroke="#ef4444" fill="rgba(239,68,68,0.2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="scada-panel">
          <div className="scada-panel-header">Weekly Summary</div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
                <Legend />
                <Bar dataKey="flow" name="Flow (m³)" fill="#06b6d4" />
                <Bar dataKey="power" name="Power (kWh)" fill="#eab308" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Export options */}
      <div className="scada-panel">
        <div className="scada-panel-header">Export Data</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="scada-card flex items-center gap-3 hover:border-blue-500">
            <Calendar className="w-8 h-8 text-blue-500" />
            <div className="text-left">
              <p className="text-white font-medium">Daily Report</p>
              <p className="text-slate-400 text-sm">PDF format</p>
            </div>
          </button>
          <button className="scada-card flex items-center gap-3 hover:border-green-500">
            <BarChart3 className="w-8 h-8 text-green-500" />
            <div className="text-left">
              <p className="text-white font-medium">Flow Data</p>
              <p className="text-slate-400 text-sm">CSV format</p>
            </div>
          </button>
          <button className="scada-card flex items-center gap-3 hover:border-yellow-500">
            <TrendingUp className="w-8 h-8 text-yellow-500" />
            <div className="text-left">
              <p className="text-white font-medium">Full Audit Log</p>
              <p className="text-slate-400 text-sm">CSV format</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}
