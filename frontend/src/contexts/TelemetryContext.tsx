import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react'

export interface PumpStatus {
  state: 'off' | 'on' | 'fault' | 'starting' | 'stopping'
  power_kw?: number
  voltage?: number
  current?: number
  fault_code?: number
  fault_message?: string
  runtime_hours: number
  last_start_time?: string
  last_stop_time?: string
}

export interface ValveStatus {
  device_id: string
  position_percent: number
  position_label: string
  is_moving: boolean
  target_position?: number
  motor_current?: number
  valve_type?: string
  size_mm?: number
  last_command_time?: string
}

export interface TemperatureHumidity {
  temperature_celsius: number
  temperature_fahrenheit: number
  humidity_percent: number
  heat_index_celsius: number
  timestamp: string
}

export interface PressureReading {
  value_psi: number
  value_bar: number
  value_mpa: number
  timestamp: string
}

export interface FlowMeterData {
  flow_rate_m3h: number
  flow_rate_lps: number
  total_volume_m3: number
  velocity_ms: number
  timestamp: string
}

export interface PowerSystemStatus {
  solar_voltage: number
  solar_current: number
  solar_power_w: number
  battery_voltage: number
  battery_soc: number
  charge_current: number
  load_current: number
  secondary_solar_voltage?: number
  secondary_battery_voltage?: number
  secondary_battery_soc?: number
  timestamp: string
}

export interface TelemetryData {
  pump: PumpStatus
  valves: ValveStatus[]
  sensors: {
    temperature_humidity: TemperatureHumidity
    pressure: PressureReading
  }
  flow: FlowMeterData
  power: PowerSystemStatus
  modbus: {
    connected: boolean
    last_error: string | null
  }
}

export interface Alert {
  id: number
  type: 'info' | 'warning' | 'critical'
  message: string
  timestamp: string
  acknowledged: boolean
}

interface TelemetryContextType {
  telemetry: TelemetryData | null
  isConnected: boolean
  alerts: Alert[]
  historicalData: {
    flow: { timestamp: string; value: number }[]
    power: { timestamp: string; value: number }[]
    pressure: { timestamp: string; value: number }[]
  }
  sendCommand: (command: string, data?: any) => void
  acknowledgeAlert: (id: number) => void
}

const TelemetryContext = createContext<TelemetryContextType | undefined>(undefined)

// Simulated data for demo
function generateSimulatedData(): TelemetryData {
  return {
    pump: {
      state: 'on',
      power_kw: 37.5,
      voltage: 415,
      current: 52,
      runtime_hours: 1248.5,
      last_start_time: new Date(Date.now() - 86400000).toISOString()
    },
    valves: [
      {
        device_id: 'valve_1',
        position_percent: 50,
        position_label: '50% Open',
        is_moving: false,
        valve_type: 'butterfly',
        size_mm: 400,
        last_command_time: new Date(Date.now() - 3600000).toISOString()
      }
    ],
    sensors: {
      temperature_humidity: {
        temperature_celsius: 28.5,
        temperature_fahrenheit: 83.3,
        humidity_percent: 65.2,
        heat_index_celsius: 31.2,
        timestamp: new Date().toISOString()
      },
      pressure: {
        value_psi: 450,
        value_bar: 31.03,
        value_mpa: 3.103,
        timestamp: new Date().toISOString()
      }
    },
    flow: {
      flow_rate_m3h: 152.3,
      flow_rate_lps: 42.3,
      total_volume_m3: 3650.5,
      velocity_ms: 2.15,
      timestamp: new Date().toISOString()
    },
    power: {
      solar_voltage: 21.5,
      solar_current: 7.2,
      solar_power_w: 154.8,
      battery_voltage: 12.8,
      battery_soc: 78.5,
      charge_current: 5.8,
      load_current: 1.2,
      secondary_battery_voltage: 13.2,
      secondary_battery_soc: 85.3,
      timestamp: new Date().toISOString()
    },
    modbus: {
      connected: true,
      last_error: null
    }
  }
}

export function TelemetryProvider({ children }: { children: ReactNode }) {
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [historicalData, setHistoricalData] = useState({
    flow: [] as { timestamp: string; value: number }[],
    power: [] as { timestamp: string; value: number }[],
    pressure: [] as { timestamp: string; value: number }[]
  })
  const wsRef = useRef<WebSocket | null>(null)

  // Generate historical data
  useEffect(() => {
    const now = new Date()
    const flowData = Array.from({ length: 24 }, (_, i) => ({
      timestamp: new Date(now.getTime() - (23 - i) * 3600000).toISOString(),
      value: 150 + Math.random() * 30 - 15
    }))
    const powerData = Array.from({ length: 24 }, (_, i) => {
      const hour = (now.getHours() - 23 + i + 24) % 24
      const solarFactor = Math.max(0, (6 - Math.abs(hour - 12)) / 6)
      return {
        timestamp: new Date(now.getTime() - (23 - i) * 3600000).toISOString(),
        value: Math.max(0, 140 * solarFactor + Math.random() * 20 - 10)
      }
    })
    const pressureData = Array.from({ length: 24 }, (_, i) => ({
      timestamp: new Date(now.getTime() - (23 - i) * 3600000).toISOString(),
      value: 450 + Math.random() * 40 - 20
    }))
    setHistoricalData({ flow: flowData, power: powerData, pressure: pressureData })
  }, [])

  // WebSocket connection (with fallback to simulated data)
  useEffect(() => {
    const connectWebSocket = () => {
      try {
        const token = localStorage.getItem('auth_token')
        const wsBaseUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000'
        const wsUrl = `${wsBaseUrl}/ws/telemetry${token ? `?token=${token}` : ''}`
        
        wsRef.current = new WebSocket(wsUrl)

        wsRef.current.onopen = () => {
          setIsConnected(true)
          console.log('WebSocket connected')
        }

        wsRef.current.onmessage = (event) => {
          const message = JSON.parse(event.data)
          
          if (message.type === 'telemetry') {
            setTelemetry(message.data)
          } else if (message.type === 'alert') {
            setAlerts(prev => [message.data, ...prev].slice(0, 50))
          }
        }

        wsRef.current.onclose = () => {
          setIsConnected(false)
          console.log('WebSocket disconnected, falling back to simulation')
          // Fall back to simulated data
          simulateData()
        }

        wsRef.current.onerror = () => {
          setIsConnected(false)
          simulateData()
        }
      } catch (error) {
        simulateData()
      }
    }

    connectWebSocket()

    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [])

  // Simulated data for demo/fallback
  const simulateData = useCallback(() => {
    setIsConnected(false) // Show as "simulated" mode
    
    const updateData = () => {
      const base = generateSimulatedData()
      // Add some randomness
      base.sensors.temperature_humidity.temperature_celsius += (Math.random() - 0.5) * 2
      base.sensors.pressure.value_psi += (Math.random() - 0.5) * 20
      base.flow.flow_rate_m3h += (Math.random() - 0.5) * 10
      base.power.battery_soc += (Math.random() - 0.5) * 2
      setTelemetry(base)
    }

    updateData()
    const interval = setInterval(updateData, 2000)
    return () => clearInterval(interval)
  }, [])

  const sendCommand = useCallback((command: string, data?: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ command, ...data }))
    } else {
      console.log('Simulating command:', command, data)
      // Simulate command response
      if (command === 'pump_start' && telemetry) {
        setTelemetry({
          ...telemetry,
          pump: { ...telemetry.pump, state: 'on' }
        })
      } else if (command === 'pump_stop' && telemetry) {
        setTelemetry({
          ...telemetry,
          pump: { ...telemetry.pump, state: 'off' }
        })
      } else if (command === 'valve_set_position' && telemetry) {
        const position = data?.position || 0
        setTelemetry({
          ...telemetry,
          valves: telemetry.valves.map(v => 
            v.device_id === data?.device_id 
              ? { ...v, position_percent: position, position_label: `${position}%` }
              : v
          )
        })
      }
    }
  }, [telemetry])

  const acknowledgeAlert = useCallback((id: number) => {
    setAlerts(prev => prev.map(a => 
      a.id === id ? { ...a, acknowledged: true } : a
    ))
  }, [])

  return (
    <TelemetryContext.Provider
      value={{
        telemetry,
        isConnected,
        alerts,
        historicalData,
        sendCommand,
        acknowledgeAlert
      }}
    >
      {children}
    </TelemetryContext.Provider>
  )
}

export function useTelemetry() {
  const context = useContext(TelemetryContext)
  if (context === undefined) {
    throw new Error('useTelemetry must be used within a TelemetryProvider')
  }
  return context
}
