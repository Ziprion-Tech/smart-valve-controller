import { useState, useRef, useEffect } from 'react'
import { 
  MessageSquare, 
  X, 
  Send, 
  Trash2, 
  Bot, 
  User,
  HelpCircle,
  BarChart3,
  FileText,
  Zap,
  Activity,
  Download,
  FileImage,
  Mail
} from 'lucide-react'
import { useChat, ChatMessage } from '../contexts/ChatContext'

// Quick action buttons
const quickActions = [
  { icon: Activity, label: 'Status', command: 'status', color: 'text-green-500' },
  { icon: FileText, label: 'Report', command: 'report', color: 'text-blue-500' },
  { icon: BarChart3, label: 'Summary', command: 'summary', color: 'text-purple-500' },
  { icon: Zap, label: 'Consumption', command: 'consumption', color: 'text-yellow-500' },
  { icon: HelpCircle, label: 'Help', command: 'help', color: 'text-cyan-500' },
]

export default function ChatBot() {
  const { messages, isOpen, setIsOpen, sendMessage, clearMessages, exportChart, sendReportEmail } = useChat()
  const [input, setInput] = useState('')
  const [awaitingEmail, setAwaitingEmail] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim()) {
      if (awaitingEmail) {
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (emailRegex.test(input.trim())) {
          sendReportEmail(input.trim())
          setAwaitingEmail(false)
        } else {
          sendMessage('Please enter a valid email address.')
        }
      } else {
        sendMessage(input.trim())
      }
      setInput('')
    }
  }

  const handleQuickAction = (command: string) => {
    sendMessage(command)
  }

  // Check if last message is an action that needs handling
  useEffect(() => {
    const lastMessage = messages[messages.length - 1]
    if (lastMessage?.role === 'assistant' && lastMessage?.type === 'action') {
      if (lastMessage.action?.type === 'send_email') {
        setAwaitingEmail(true)
      } else if (lastMessage.action?.type === 'export_png') {
        exportChart('png')
      } else if (lastMessage.action?.type === 'export_pdf') {
        exportChart('pdf')
      }
    }
  }, [messages, exportChart])

  const formatMessage = (content: string) => {
    // Simple markdown-like formatting
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="text-slate-300">$1</em>')
      .replace(/`(.*?)`/g, '<code class="bg-slate-700 px-1 rounded text-cyan-400">$1</code>')
      .replace(/\n/g, '<br/>')
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-lg 
          flex items-center justify-center transition-all duration-300 
          ${isOpen 
            ? 'bg-slate-700 hover:bg-slate-600 rotate-0' 
            : 'bg-blue-600 hover:bg-blue-700 hover:scale-110'
          }`}
        title={isOpen ? 'Close chat' : 'Open SCADA Assistant'}
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <MessageSquare className="w-6 h-6 text-white" />
        )}
        {!isOpen && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full animate-pulse" />
        )}
      </button>

      {/* Chat Window */}
      <div
        className={`fixed bottom-24 right-6 z-50 w-96 h-[600px] max-h-[80vh] 
          bg-slate-800 border border-slate-600 rounded-lg shadow-2xl
          flex flex-col transition-all duration-300 origin-bottom-right
          ${isOpen 
            ? 'scale-100 opacity-100' 
            : 'scale-95 opacity-0 pointer-events-none'
          }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-3 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500/30 rounded-full flex items-center justify-center">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-white font-semibold">SCADA Assistant</h3>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  <span className="text-blue-200 text-xs">Online</span>
                </div>
              </div>
            </div>
            <button
              onClick={clearMessages}
              className="p-2 hover:bg-blue-500/30 rounded-lg transition-colors"
              title="Clear chat"
            >
              <Trash2 className="w-4 h-4 text-blue-200" />
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="px-3 py-2 bg-slate-750 border-b border-slate-600">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {quickActions.map((action) => (
              <button
                key={action.command}
                onClick={() => handleQuickAction(action.command)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 
                  rounded-full text-xs font-medium text-slate-300 hover:text-white
                  transition-colors whitespace-nowrap"
              >
                <action.icon className={`w-3.5 h-3.5 ${action.color}`} />
                {action.label}
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'assistant' && (
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-white" />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-lg px-4 py-3 ${
                  message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-200'
                }`}
              >
                <div 
                  className="text-sm leading-relaxed whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ __html: formatMessage(message.content) }}
                />
                {/* Action buttons for export/email */}
                {message.role === 'assistant' && message.type === 'action' && message.action && (
                  <div className="mt-3 flex gap-2">
                    {message.action.type === 'export_png' && (
                      <button
                        onClick={() => exportChart('png')}
                        className="flex items-center gap-2 px-3 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg text-sm text-white transition-colors"
                      >
                        <FileImage className="w-4 h-4" />
                        Download PNG
                      </button>
                    )}
                    {message.action.type === 'export_pdf' && (
                      <button
                        onClick={() => exportChart('pdf')}
                        className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm text-white transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        Download PDF
                      </button>
                    )}
                    {message.action.type === 'send_email' && (
                      <div className="flex items-center gap-2 text-sm text-slate-400">
                        <Mail className="w-4 h-4" />
                        <span>Enter your email below to send the report</span>
                      </div>
                    )}
                  </div>
                )}
                <div className={`text-xs mt-2 ${
                  message.role === 'user' ? 'text-blue-200' : 'text-slate-500'
                }`}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              {message.role === 'user' && (
                <div className="w-8 h-8 bg-slate-600 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-white" />
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-600">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a command or question..."
              className="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-4 py-3
                text-white placeholder-slate-400 text-sm
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                transition-all"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 
                disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              <Send className="w-5 h-5 text-white" />
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2 text-center">
            {awaitingEmail ? (
              <span className="text-yellow-400">Enter your email address</span>
            ) : (
              <>Type <span className="text-blue-400">help</span> for available commands</>
            )}
          </p>
        </form>
      </div>
    </>
  )
}
