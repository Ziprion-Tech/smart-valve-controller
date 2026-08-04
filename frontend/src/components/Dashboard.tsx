import { useTelemetry } from '../contexts/TelemetryContext'
import PumpStatusCard from './cards/PumpStatusCard'
import ValveControlCard from './cards/ValveControlCard'
import SensorCard from './cards/SensorCard'
import FlowMeterCard from './cards/FlowMeterCard'
import PowerSystemCard from './cards/PowerSystemCard'
import AlertsCard from './cards/AlertsCard'
import ChartsPanel from './charts/ChartsPanel'

export default function Dashboard() {
  const { telemetry } = useTelemetry()

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">SCADA Dashboard</h1>
          <p className="text-slate-400 text-sm">Real-time monitoring and control</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          <span className="text-slate-400">Live Data</span>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Pump Status - Large card */}
        <div className="lg:col-span-2 xl:col-span-1">
          <PumpStatusCard pump={telemetry?.pump} />
        </div>

        {/* Flow Meter */}
        <div className="lg:col-span-2 xl:col-span-1">
          <FlowMeterCard flow={telemetry?.flow} />
        </div>

        {/* Valve Control */}
        <div className="lg:col-span-2 xl:col-span-2">
          <ValveControlCard valves={telemetry?.valves || []} />
        </div>
      </div>

      {/* Sensors row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SensorCard
          title="Temperature"
          value={telemetry?.sensors?.temperature_humidity?.temperature_celsius}
          unit="°C"
          type="temperature"
          min={-10}
          max={50}
          thresholds={{ warning: 40, danger: 45 }}
        />
        <SensorCard
          title="Humidity"
          value={telemetry?.sensors?.temperature_humidity?.humidity_percent}
          unit="%"
          type="humidity"
          min={0}
          max={100}
          thresholds={{ warning: 85, danger: 90 }}
        />
        <SensorCard
          title="Pressure"
          value={telemetry?.sensors?.pressure?.value_psi}
          unit="PSI"
          type="pressure"
          min={0}
          max={1000}
          thresholds={{ warning: 700, danger: 800 }}
        />
        <PowerSystemCard power={telemetry?.power} />
      </div>

      {/* Charts and Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <ChartsPanel />
        </div>
        <div>
          <AlertsCard />
        </div>
      </div>
    </div>
  )
}
