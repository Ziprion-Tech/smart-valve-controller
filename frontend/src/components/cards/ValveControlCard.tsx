import { useState } from 'react'
import { Droplets, Move, Check } from 'lucide-react'
import { ValveStatus, useTelemetry } from '../../contexts/TelemetryContext'
import { useAuth } from '../../contexts/AuthContext'

interface ValveControlCardProps {
  valves: ValveStatus[]
}

export default function ValveControlCard({ valves }: ValveControlCardProps) {
  const { sendCommand } = useTelemetry()
  const { hasPermission } = useAuth()
  const [selectedValve, setSelectedValve] = useState(valves[0]?.device_id || 'valve_1')

  const valve = valves.find(v => v.device_id === selectedValve) || valves[0]
  const positions = [0, 25, 50, 100]

  const handlePositionChange = (position: number) => {
    sendCommand('valve_set_position', { device_id: selectedValve, position })
  }

  return (
    <div className="scada-panel h-full">
      <div className="scada-panel-header flex items-center justify-between">
        <span>Valve Control</span>
        <div className="flex items-center gap-2">
          {valves.length > 1 && (
            <select
              value={selectedValve}
              onChange={(e) => setSelectedValve(e.target.value)}
              className="bg-slate-700 border border-slate-600 rounded px-2 py-1 text-sm text-white"
            >
              {valves.map(v => (
                <option key={v.device_id} value={v.device_id}>
                  {v.device_id.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {valve ? (
        <div className="space-y-4">
          {/* Valve status */}
          <div className="flex items-center justify-between bg-slate-900/50 rounded-lg p-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-20 h-20 rounded-full border-4 border-slate-600 flex items-center justify-center">
                  <div 
                    className="absolute inset-0 rounded-full border-4 border-blue-500 transition-all duration-300"
                    style={{
                      clipPath: `polygon(50% 50%, 50% 0%, ${50 + 50 * Math.cos((valve.position_percent / 100) * Math.PI * 2 - Math.PI / 2)}% ${50 + 50 * Math.sin((valve.position_percent / 100) * Math.PI * 2 - Math.PI / 2)}%, 50% 50%)`
                    }}
                  />
                  <Droplets className={`w-8 h-8 ${valve.position_percent > 0 ? 'text-blue-500' : 'text-slate-500'}`} />
                </div>
              </div>
              <div>
                <p className="text-sm text-slate-400">Current Position</p>
                <p className="text-3xl font-bold text-white">{valve.position_percent}%</p>
                <p className="text-sm text-slate-400">{valve.position_label}</p>
              </div>
            </div>
            
            <div className="text-right">
              <p className="text-xs text-slate-400">Type</p>
              <p className="text-sm text-white capitalize">{valve.valve_type || 'Butterfly'}</p>
              <p className="text-xs text-slate-400 mt-1">Size</p>
              <p className="text-sm text-white">{valve.size_mm || 400}mm</p>
            </div>
          </div>

          {/* Moving indicator */}
          {valve.is_moving && (
            <div className="flex items-center gap-2 text-yellow-500 text-sm">
              <Move className="w-4 h-4 animate-spin" />
              <span>Moving to {valve.target_position}%...</span>
            </div>
          )}

          {/* Position control buttons */}
          {hasPermission('operator') && (
            <div className="space-y-3">
              <p className="text-sm text-slate-400">Set Position</p>
              <div className="grid grid-cols-4 gap-2">
                {positions.map(pos => (
                  <button
                    key={pos}
                    onClick={() => handlePositionChange(pos)}
                    disabled={valve.is_moving}
                    className={`
                      py-3 rounded-lg font-medium transition-all
                      ${valve.position_percent === pos
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                      }
                      disabled:opacity-50 disabled:cursor-not-allowed
                    `}
                  >
                    {pos}%
                  </button>
                ))}
              </div>
              
              {/* Quick actions */}
              <div className="flex gap-2">
                <button
                  onClick={() => handlePositionChange(0)}
                  disabled={valve.is_moving || valve.position_percent === 0}
                  className="flex-1 scada-button scada-button-danger flex items-center justify-center gap-2"
                >
                  Close
                </button>
                <button
                  onClick={() => handlePositionChange(100)}
                  disabled={valve.is_moving || valve.position_percent === 100}
                  className="flex-1 scada-button scada-button-success flex items-center justify-center gap-2"
                >
                  Open
                </button>
              </div>
            </div>
          )}

          {/* Position visualization bar */}
          <div className="bg-slate-900/50 rounded-lg p-3">
            <div className="flex justify-between text-xs text-slate-400 mb-2">
              <span>CLOSED</span>
              <span>FULLY OPEN</span>
            </div>
            <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-600 to-cyan-500 transition-all duration-300"
                style={{ width: `${valve.position_percent}%` }}
              />
            </div>
            <div className="flex justify-between mt-2">
              {[0, 25, 50, 75, 100].map(mark => (
                <div key={mark} className="flex flex-col items-center">
                  <div className={`w-1 h-2 ${valve.position_percent >= mark ? 'bg-blue-500' : 'bg-slate-600'}`} />
                  <span className="text-xs text-slate-500 mt-1">{mark}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center text-slate-400 py-8">
          No valve configured
        </div>
      )}
    </div>
  )
}
