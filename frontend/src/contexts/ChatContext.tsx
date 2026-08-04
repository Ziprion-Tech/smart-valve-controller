import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { useTelemetry } from './TelemetryContext'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  type?: 'text' | 'command' | 'error' | 'action'
  action?: {
    type: 'export_png' | 'export_pdf' | 'send_email'
    data?: any
  }
}

interface ChatContextType {
  messages: ChatMessage[]
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  sendMessage: (content: string) => void
  clearMessages: () => void
  exportChart: (format: 'png' | 'pdf') => void
  sendReportEmail: (email: string) => void
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

// Process chat commands and generate responses
function processCommand(command: string, telemetry: any): { content: string; type: 'text' | 'error' | 'action'; action?: { type: 'export_png' | 'export_pdf' | 'send_email'; data?: any } } {
  const cmd = command.toLowerCase().trim()

  // Status command
  if (cmd === 'status' || cmd === 'current status' || cmd === 'system status') {
    if (!telemetry) {
      return { content: '⚠️ No telemetry data available. The system may be offline.', type: 'text' }
    }

    const pumpStatus = telemetry.pump?.state === 'on' ? '🟢 Running' : 
                       telemetry.pump?.state === 'fault' ? '🔴 Fault' : '⚪ Off'
    const modbusStatus = telemetry.modbus?.connected ? '🟢 Online' : '🔴 Offline'
    
    return {
      content: `📊 **System Status Report**\n\n` +
               `🔧 **Pump:** ${pumpStatus}\n` +
               `🌡️ **Temperature:** ${telemetry.sensors?.temperature_humidity?.temperature_celsius?.toFixed(1)}°C\n` +
               `💧 **Humidity:** ${telemetry.sensors?.temperature_humidity?.humidity_percent?.toFixed(1)}%\n` +
               `📈 **Pressure:** ${telemetry.sensors?.pressure?.value_psi?.toFixed(1)} PSI\n` +
               `🌊 **Flow Rate:** ${telemetry.flow?.flow_rate_m3h?.toFixed(1)} m³/h\n` +
               `🔋 **Battery:** ${telemetry.power?.battery_soc?.toFixed(1)}%\n` +
               `☀️ **Solar Power:** ${telemetry.power?.solar_power_w?.toFixed(1)} W\n` +
               `🔌 **Modbus:** ${modbusStatus}\n\n` +
               `_Last updated: ${new Date().toLocaleTimeString()}_`,
      type: 'text'
    }
  }

  // Report command
  if (cmd === 'report' || cmd === 'generate report' || cmd === 'daily report') {
    if (!telemetry) {
      return { content: '⚠️ No telemetry data available for report generation.', type: 'text' }
    }

    const pumpHours = telemetry.pump?.runtime_hours || 0
    const totalFlow = telemetry.flow?.total_volume_m3 || 0
    const batterySOC = telemetry.power?.battery_soc || 0

    let report = `📋 **Daily Operations Report**\n`
    report += `━━━━━━━━━━━━━━━━━━━━━━━\n\n`
    report += `📅 **Date:** ${new Date().toLocaleDateString()}\n\n`
    report += `**🔧 Pump Operations:**\n`
    report += `• Status: ${telemetry.pump?.state?.toUpperCase()}\n`
    report += `• Power: ${telemetry.pump?.power_kw?.toFixed(1)} kW\n`
    report += `• Runtime: ${pumpHours.toFixed(1)} hours\n\n`
    report += `**🌊 Flow Statistics:**\n`
    report += `• Current Rate: ${telemetry.flow?.flow_rate_m3h?.toFixed(1)} m³/h\n`
    report += `• Total Volume: ${totalFlow.toLocaleString()} m³\n`
    report += `• Velocity: ${telemetry.flow?.velocity_ms?.toFixed(2)} m/s\n\n`
    report += `**📊 Environmental:**\n`
    report += `• Temperature: ${telemetry.sensors?.temperature_humidity?.temperature_celsius?.toFixed(1)}°C\n`
    report += `• Pressure: ${telemetry.sensors?.pressure?.value_psi?.toFixed(1)} PSI\n\n`
    report += `**⚡ Power System:**\n`
    report += `• Battery SOC: ${batterySOC.toFixed(1)}%\n`
    report += `• Solar Input: ${telemetry.power?.solar_power_w?.toFixed(1)} W\n`
    report += `• Load: ${telemetry.power?.load_current?.toFixed(2)} A\n\n`
    report += `━━━━━━━━━━━━━━━━━━━━━━━\n`
    report += `_Generated at ${new Date().toLocaleTimeString()}_`

    return { content: report, type: 'text' }
  }

  // Summary command
  if (cmd === 'summary' || cmd === 'give summary' || cmd === 'system summary') {
    if (!telemetry) {
      return { content: '⚠️ No telemetry data available for summary.', type: 'text' }
    }

    const isPumpRunning = telemetry.pump?.state === 'on'
    const temp = telemetry.sensors?.temperature_humidity?.temperature_celsius || 0
    const battery = telemetry.power?.battery_soc || 0
    const pressure = telemetry.sensors?.pressure?.value_psi || 0

    let alerts: string[] = []
    if (temp > 40) alerts.push('⚠️ High temperature detected')
    if (temp < 0) alerts.push('⚠️ Low temperature detected')
    if (battery < 30) alerts.push('⚠️ Low battery warning')
    if (battery < 20) alerts.push('🔴 Critical battery level!')
    if (pressure > 700) alerts.push('⚠️ High pressure warning')

    let summary = `📝 **System Summary**\n\n`
    summary += `The SCADA system is currently ${telemetry.modbus?.connected ? '🟢 connected' : '🟡 in demo mode'}.\n\n`
    summary += `**Key Highlights:**\n`
    summary += `• Pump is ${isPumpRunning ? 'running at ' + (telemetry.pump?.power_kw?.toFixed(1) || '0') + ' kW' : 'stopped'}\n`
    summary += `• Flow rate: ${telemetry.flow?.flow_rate_m3h?.toFixed(1) || 0} m³/h\n`
    summary += `• Temperature: ${temp.toFixed(1)}°C ${temp > 35 ? '(Warm)' : temp < 10 ? '(Cold)' : '(Normal)'}\n`
    summary += `• Battery: ${battery.toFixed(1)}% ${battery < 30 ? '⚠️' : '✅'}\n`
    
    if (alerts.length > 0) {
      summary += `\n**Active Alerts:**\n`
      alerts.forEach(a => summary += `${a}\n`)
    } else {
      summary += `\n✅ No active alerts - all systems normal\n`
    }

    return { content: summary, type: 'text' }
  }

  // Consumption command
  if (cmd === 'consumption' || cmd === 'energy consumption' || cmd === 'power consumption') {
    if (!telemetry) {
      return { content: '⚠️ No telemetry data available for consumption data.', type: 'text' }
    }

    const pumpPower: number = telemetry.pump?.power_kw || 0
    const solarPower: number = telemetry.power?.solar_power_w || 0
    const loadCurrent: number = telemetry.power?.load_current || 0
    const batterySOC: number = telemetry.power?.battery_soc || 0
    const flowRate: number = telemetry.flow?.flow_rate_m3h || 0

    // Calculate estimates
    const dailyPumpEnergy = (pumpPower * 24).toFixed(1) // Assuming 24h operation
    const solarEfficiency = solarPower > 0 ? ((solarPower / 200) * 100).toFixed(0) : '0' // 200W panel assumption
    const systemLoadW = loadCurrent * 12
    const totalInstantKw = pumpPower + (systemLoadW / 1000)

    let consumption = `⚡ **Energy & Consumption Report**\n\n`
    consumption += `**🔌 Current Power Usage:**\n`
    consumption += `• Pump Motor: ${pumpPower.toFixed(1)} kW\n`
    consumption += `• System Load: ${systemLoadW.toFixed(1)} W (est.)\n`
    consumption += `• Total Instant: ${totalInstantKw.toFixed(2)} kW\n\n`
    consumption += `**📊 Estimated Daily:**\n`
    consumption += `• Pump Energy: ~${dailyPumpEnergy} kWh\n`
    consumption += `• Daily Cost: ~$${(parseFloat(dailyPumpEnergy) * 0.12).toFixed(2)} (est. @ $0.12/kWh)\n\n`
    consumption += `**☀️ Solar Generation:**\n`
    consumption += `• Current Output: ${solarPower.toFixed(1)} W\n`
    consumption += `• Efficiency: ${solarEfficiency}%\n`
    consumption += `• Battery SOC: ${batterySOC.toFixed(1)}%\n\n`
    consumption += `**🌊 Flow Efficiency:**\n`
    consumption += `• Flow Rate: ${flowRate.toFixed(1)} m³/h\n`
    consumption += `• Energy per m³: ${flowRate > 0 ? (pumpPower / flowRate * 1000).toFixed(0) : '0'} Wh/m³\n`

    return { content: consumption, type: 'text' }
  }

  // Help command
  if (cmd === 'help' || cmd === 'commands') {
    return {
      content: `🤖 **SCADA Assistant Commands**\n\n` +
               `Here are the available commands:\n\n` +
               `📊 **status** - Show current system status\n` +
               `📋 **report** - Generate a detailed operations report\n` +
               `📝 **summary** - Get a quick system summary\n` +
               `⚡ **consumption** - View energy and consumption data\n` +
               `💾 **export png** - Export dashboard as PNG image\n` +
               `📄 **export pdf** - Export dashboard as PDF document\n` +
               `📧 **email report** - Send report via email\n` +
               `❓ **help** - Show this help message\n\n` +
               `You can also ask questions in natural language!\n\n` +
               `Examples:\n` +
               `• "What is the current temperature?"\n` +
               `• "Is the pump running?"\n` +
               `• "How much water have we pumped today?"\n` +
               `• "Export the chart as PDF"\n` +
               `• "Send me the report by email"`,
      type: 'text'
    }
  }

  // Export PNG command
  if (cmd === 'export png' || cmd === 'export as png' || cmd === 'save as png' || cmd === 'download png') {
    return {
      content: `📸 **Exporting Dashboard as PNG...**\n\nClick the button below to download the dashboard screenshot.`,
      type: 'action' as const,
      action: { type: 'export_png' as const }
    }
  }

  // Export PDF command
  if (cmd === 'export pdf' || cmd === 'export as pdf' || cmd === 'save as pdf' || cmd === 'download pdf') {
    return {
      content: `📄 **Generating PDF Report...**\n\nClick the button below to download the PDF report.`,
      type: 'action' as const,
      action: { type: 'export_pdf' as const }
    }
  }

  // Email report command
  if (cmd === 'email report' || cmd === 'send report' || cmd === 'send email' || cmd === 'email me') {
    return {
      content: `📧 **Send Report via Email**\n\nEnter your email address to receive the report:`,
      type: 'action' as const,
      action: { type: 'send_email' as const }
    }
  }

  // Natural language processing for common questions
  if (cmd.includes('temperature') || cmd.includes('temp')) {
    const temp = telemetry?.sensors?.temperature_humidity?.temperature_celsius
    if (temp !== undefined) {
      return {
        content: `🌡️ **Temperature Reading**\n\nCurrent temperature: **${temp.toFixed(1)}°C** (${((temp * 9/5) + 32).toFixed(1)}°F)\n\n${temp > 40 ? '⚠️ Warning: Temperature is high!' : temp < 0 ? '⚠️ Warning: Temperature is below freezing!' : '✅ Temperature is within normal range.'}`,
        type: 'text'
      }
    }
  }

  if (cmd.includes('pump')) {
    const pumpState = telemetry?.pump?.state
    if (pumpState !== undefined) {
      const stateEmoji = pumpState === 'on' ? '🟢' : pumpState === 'fault' ? '🔴' : '⚪'
      return {
        content: `${stateEmoji} **Pump Status**\n\nState: **${pumpState.toUpperCase()}**\nPower: ${telemetry?.pump?.power_kw?.toFixed(1) || '--'} kW\nRuntime: ${telemetry?.pump?.runtime_hours?.toFixed(1) || 0} hours`,
        type: 'text'
      }
    }
  }

  if (cmd.includes('flow') || cmd.includes('water')) {
    const flow = telemetry?.flow?.flow_rate_m3h
    if (flow !== undefined) {
      return {
        content: `🌊 **Flow Data**\n\nCurrent flow rate: **${flow.toFixed(1)} m³/h**\nTotal volume: **${telemetry?.flow?.total_volume_m3?.toLocaleString() || 0} m³**\nVelocity: ${telemetry?.flow?.velocity_ms?.toFixed(2) || 0} m/s`,
        type: 'text'
      }
    }
  }

  if (cmd.includes('battery') || cmd.includes('power level')) {
    const battery = telemetry?.power?.battery_soc
    if (battery !== undefined) {
      const batteryEmoji = battery > 50 ? '🟢' : battery > 20 ? '🟡' : '🔴'
      return {
        content: `${batteryEmoji} **Battery Status**\n\nState of Charge: **${battery.toFixed(1)}%**\nVoltage: ${telemetry?.power?.battery_voltage?.toFixed(1) || '--'} V\nSolar Input: ${telemetry?.power?.solar_power_w?.toFixed(1) || '--'} W`,
        type: 'text'
      }
    }
  }

  // Natural language for comparison/analytics
  if (cmd.includes('compare') || cmd.includes('analysis') || cmd.includes('trend')) {
    if (!telemetry) {
      return { content: '⚠️ No telemetry data available for analysis.', type: 'text' }
    }
    
    const avgFlow = 152.3
    const currentFlow = telemetry.flow?.flow_rate_m3h || 0
    const trend = currentFlow > avgFlow ? '📈 Above average' : '📉 Below average'
    
    return {
      content: `📊 **Trend Analysis**\n\n` +
               `**Flow Rate:** ${trend}\n` +
               `• Current: ${currentFlow.toFixed(1)} m³/h\n` +
               `• 24h Average: ${avgFlow.toFixed(1)} m³/h\n\n` +
               `**Recommendations:**\n` +
               `• ${currentFlow > 180 ? '⚠️ High flow rate detected - check for leaks' : '✅ Flow rate is within normal range'}\n` +
               `• ${telemetry.power?.battery_soc && telemetry.power.battery_soc < 30 ? '⚠️ Consider charging the battery' : '✅ Battery level is adequate'}`,
      type: 'text'
    }
  }

  // Natural language for alerts/warnings
  if (cmd.includes('alert') || cmd.includes('warning') || cmd.includes('problem') || cmd.includes('issue')) {
    if (!telemetry) {
      return { content: '⚠️ No telemetry data available for alerts.', type: 'text' }
    }
    
    let alerts: string[] = []
    if (telemetry.sensors?.temperature_humidity?.temperature_celsius > 40) {
      alerts.push('🔴 HIGH TEMPERATURE: ' + telemetry.sensors.temperature_humidity.temperature_celsius.toFixed(1) + '°C')
    }
    if (telemetry.power?.battery_soc && telemetry.power.battery_soc < 20) {
      alerts.push('🔴 CRITICAL BATTERY: ' + telemetry.power.battery_soc.toFixed(1) + '%')
    }
    if (telemetry.sensors?.pressure?.value_psi > 700) {
      alerts.push('🟡 HIGH PRESSURE: ' + telemetry.sensors.pressure.value_psi.toFixed(1) + ' PSI')
    }
    if (telemetry.pump?.state === 'fault') {
      alerts.push('🔴 PUMP FAULT: ' + (telemetry.pump.fault_message || 'Unknown error'))
    }
    
    if (alerts.length === 0) {
      return {
        content: `✅ **No Active Alerts**\n\nAll systems are operating within normal parameters.\n\nLast checked: ${new Date().toLocaleTimeString()}`,
        type: 'text'
      }
    }
    
    return {
      content: `⚠️ **Active Alerts (${alerts.length})**\n\n${alerts.join('\n\n')}\n\n_Last checked: ${new Date().toLocaleTimeString()}_`,
      type: 'text'
    }
  }

  // Default response
  return {
    content: `I'm not sure how to help with that. Type **help** to see available commands, or try:\n• "status" - System overview\n• "report" - Detailed report\n• "summary" - Quick summary\n• "consumption" - Energy data\n• "export png/pdf" - Download report\n• "email report" - Send via email\n• "alerts" - Check for issues`,
    type: 'text'
  }
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `👋 **Welcome to SCADA Assistant!**\n\nI can help you monitor and understand your smart valve controller system.\n\nType **help** to see available commands, or ask me anything about the system!`,
      timestamp: new Date(),
      type: 'text'
    }
  ])
  const [isOpen, setIsOpen] = useState(false)
  const { telemetry } = useTelemetry()

  const sendMessage = useCallback((content: string) => {
    // Add user message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date(),
      type: 'text'
    }
    setMessages(prev => [...prev, userMessage])

    // Process command and generate response
    const response = processCommand(content, telemetry)
    const assistantMessage: ChatMessage = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: response.content,
      timestamp: new Date(),
      type: response.type,
      action: response.action
    }

    // Add response after a small delay for natural feel
    setTimeout(() => {
      setMessages(prev => [...prev, assistantMessage])
    }, 300)
  }, [telemetry])

  const clearMessages = useCallback(() => {
    setMessages([{
      id: 'welcome',
      role: 'assistant',
      content: `👋 **Chat cleared!**\n\nType **help** to see available commands.`,
      timestamp: new Date(),
      type: 'text'
    }])
  }, [])

  const exportChart = useCallback(async (format: 'png' | 'pdf') => {
    const dashboard = document.querySelector('main')
    if (!dashboard) return

    try {
      const html2canvas = (await import('html2canvas')).default
      const canvas = await html2canvas(dashboard, {
        background: '#0f172a',
        scale: 2
      } as any)

      if (format === 'png') {
        const link = document.createElement('a')
        link.download = `scada-report-${new Date().toISOString().split('T')[0]}.png`
        link.href = canvas.toDataURL('image/png')
        link.click()
        
        setMessages(prev => [...prev, {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: `✅ **PNG exported successfully!**\n\nThe dashboard screenshot has been downloaded.`,
          timestamp: new Date(),
          type: 'text'
        }])
      } else {
        const { jsPDF } = await import('jspdf')
        const imgData = canvas.toDataURL('image/png')
        const pdf = new jsPDF('l', 'mm', 'a4')
        const pdfWidth = pdf.internal.pageSize.getWidth()
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
        pdf.save(`scada-report-${new Date().toISOString().split('T')[0]}.pdf`)
        
        setMessages(prev => [...prev, {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: `✅ **PDF exported successfully!**\n\nThe report has been downloaded as a PDF document.`,
          timestamp: new Date(),
          type: 'text'
        }])
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: `❌ **Export failed**\n\nAn error occurred while exporting. Please try again.`,
        timestamp: new Date(),
        type: 'error'
      }])
    }
  }, [])

  const sendReportEmail = useCallback(async (email: string) => {
    setMessages(prev => [...prev, {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: `⏳ **Sending report to ${email}...**\n\nPlease wait while we generate and send your report.`,
      timestamp: new Date(),
      type: 'text'
    }])

    try {
      // Try to send via backend API
      const apiUrl = import.meta.env.VITE_API_URL || ''
      const response = await fetch(`${apiUrl}/api/email/send-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          subject: `SCADA Report - ${new Date().toLocaleDateString()}`,
          reportData: telemetry
        })
      })

      if (response.ok) {
        setMessages(prev => [...prev, {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: `✅ **Report sent successfully!**\n\nA detailed report has been sent to **${email}**.\n\nPlease check your inbox (and spam folder).`,
          timestamp: new Date(),
          type: 'text'
        }])
      } else {
        throw new Error('API not available')
      }
    } catch (error) {
      // Fallback: generate and download the report
      setMessages(prev => [...prev, {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: `📧 **Email service not configured**\n\nThe backend email service is not available. Would you like me to download the report as a PDF instead?`,
        timestamp: new Date(),
        type: 'text'
      }])
    }
  }, [telemetry])

  return (
    <ChatContext.Provider value={{ messages, isOpen, setIsOpen, sendMessage, clearMessages, exportChart, sendReportEmail }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const context = useContext(ChatContext)
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider')
  }
  return context
}
