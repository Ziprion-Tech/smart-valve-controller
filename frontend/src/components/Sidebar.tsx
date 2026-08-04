import { Link, useLocation } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Droplets, 
  Thermometer, 
  Zap, 
  BarChart3, 
  Bell, 
  Settings,
  X,
  Activity
} from 'lucide-react'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard, href: '/' },
  { name: 'Flow Monitoring', icon: Droplets, href: '/flow' },
  { name: 'Temperature', icon: Thermometer, href: '/temperature' },
  { name: 'Power System', icon: Zap, href: '/power' },
  { name: 'Analytics', icon: BarChart3, href: '/analytics' },
  { name: 'Alerts', icon: Bell, href: '/alerts' },
  { name: 'System', icon: Settings, href: '/system' },
]

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation()

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 bg-slate-800 border-r border-slate-700
          transform transition-transform duration-200 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          lg:translate-x-0
        `}
      >
        <div className="flex flex-col h-full">
          {/* Close button on mobile */}
          <div className="flex items-center justify-end p-4 lg:hidden">
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={onClose}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-lg
                    text-sm font-medium transition-colors
                    ${isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                    }
                  `}
                >
                  <item.icon className="w-5 h-5" />
                  {item.name}
                </Link>
              )
            })}
          </nav>
          
          {/* System status */}
          <div className="p-4 border-t border-slate-700">
            <div className="bg-slate-900/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-green-500" />
                <span className="text-xs text-slate-400">System Status</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">Pump</span>
                  <p className="text-green-500 font-medium">Running</p>
                </div>
                <div>
                  <span className="text-slate-500">Modbus</span>
                  <p className="text-green-500 font-medium">Online</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
