import { useState } from 'react'
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts'
import { useTelemetry } from '../../contexts/TelemetryContext'
import { format } from 'date-fns'

type ChartType = 'flow' | 'power' | 'pressure'

export default function ChartsPanel() {
  const [activeChart, setActiveChart] = useState<ChartType>('flow')
  const { historicalData, telemetry } = useTelemetry()

  const chartTypes = [
    { id: 'flow' as ChartType, label: 'Flow Rate' },
    { id: 'power' as ChartType, label: 'Solar Power' },
    { id: 'pressure' as ChartType, label: 'Pressure' },
  ]

  const getData = () => {
    return historicalData[activeChart].map(d => ({
      time: format(new Date(d.timestamp), 'HH:mm'),
      value: d.value
    }))
  }

  const getChartColor = () => {
    switch (activeChart) {
      case 'flow': return '#06b6d4'
      case 'power': return '#eab308'
      case 'pressure': return '#3b82f6'
    }
  }

  const getUnit = () => {
    switch (activeChart) {
      case 'flow': return 'm³/h'
      case 'power': return 'Watts'
      case 'pressure': return 'PSI'
    }
  }

  const getCurrentValue = () => {
    switch (activeChart) {
      case 'flow': return telemetry?.flow?.flow_rate_m3h
      case 'power': return telemetry?.power?.solar_power_w
      case 'pressure': return telemetry?.sensors?.pressure?.value_psi
    }
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-lg">
          <p className="text-slate-400 text-sm">{label}</p>
          <p className="text-white font-mono">
            {payload[0].value.toFixed(1)} {getUnit()}
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="scada-panel">
      <div className="scada-panel-header flex items-center justify-between">
        <span>Historical Data</span>
        <div className="flex gap-1">
          {chartTypes.map(type => (
            <button
              key={type.id}
              onClick={() => setActiveChart(type.id)}
              className={`px-3 py-1 rounded text-sm transition-colors ${
                activeChart === type.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Current value display */}
      <div className="flex items-center gap-4 mb-4 p-3 bg-slate-900/50 rounded-lg">
        <div>
          <p className="text-xs text-slate-400">Current</p>
          <p className="text-2xl font-mono font-bold" style={{ color: getChartColor() }}>
            {getCurrentValue()?.toFixed(1) || '--'}
          </p>
        </div>
        <div className="h-10 w-px bg-slate-700" />
        <div>
          <p className="text-xs text-slate-400">24h Average</p>
          <p className="text-lg font-mono text-white">
            {(historicalData[activeChart].reduce((a, b) => a + b.value, 0) / 
              Math.max(1, historicalData[activeChart].length)).toFixed(1)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">24h Peak</p>
          <p className="text-lg font-mono text-white">
            {Math.max(...historicalData[activeChart].map(d => d.value)).toFixed(1)}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={getData()} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`gradient-${activeChart}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={getChartColor()} stopOpacity={0.3} />
                <stop offset="95%" stopColor={getChartColor()} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis 
              dataKey="time" 
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
            />
            <YAxis 
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="value"
              stroke={getChartColor()}
              strokeWidth={2}
              fill={`url(#gradient-${activeChart})`}
              dot={false}
              animationDuration={300}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Time range selector */}
      <div className="flex justify-center gap-2 mt-4">
        {['1H', '6H', '12H', '24H'].map(range => (
          <button
            key={range}
            className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-sm text-slate-300 transition-colors"
          >
            {range}
          </button>
        ))}
      </div>
    </div>
  )
}
