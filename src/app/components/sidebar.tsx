import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  ClipboardList, 
  Users, 
  History, 
  Activity, 
  BarChart3, 
  Settings, 
  ChevronLeft,
  Pill,
  LogOut,
  Warehouse
} from 'lucide-react';
import { useState } from 'react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onLogout?: () => void;
  userRole?: string;
}

export function Sidebar({ currentPage, onNavigate, onLogout, userRole }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  let menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', label: 'POS Terminal', icon: ShoppingCart },
    { id: 'warehouse', label: 'Warehouse', icon: Warehouse },
    { id: 'inventory', label: 'Inventory', icon: Activity },
    { id: 'products', label: 'Medicines', icon: Pill },
    { id: 'orders', label: 'Sales History', icon: History },
    { id: 'customers', label: 'Patients', icon: Users },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  if (userRole === 'pharmacy') {
    menuItems = menuItems.filter(item => item.id !== 'inventory' && item.id !== 'warehouse');
  } else if (userRole === 'warehouse') {
    menuItems = menuItems.filter(item => item.id !== 'pos' && item.id !== 'customers' && item.id !== 'orders');
  }

  return (
    <div className={`${isCollapsed ? 'w-20' : 'w-72'} h-full bg-white border-r border-gray-200 flex flex-col transition-all duration-300 relative group shrink-0`}>
      <button 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-white border border-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-primary shadow-md z-10 opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <ChevronLeft className={`w-4 h-4 transition-transform ${isCollapsed ? 'rotate-180' : ''}`} />
      </button>

      <div className="p-6 mb-4 flex items-center gap-3">
        <div className="w-12 h-12 flex items-center justify-center shrink-0 overflow-hidden">
          <img src="/pharmaease_new_logo.png" alt="e-MEDICS Logo" className="w-full h-full object-contain" />
        </div>
        {!isCollapsed && (
          <div className="flex flex-col">
            <span className="font-black text-lg tracking-tighter text-[#1a1a5e] leading-none">e-MEDICS</span>
            <span className="text-[9px] font-bold text-primary tracking-widest mt-1 uppercase">City Health Dept</span>
          </div>
        )}
      </div>

      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all group ${
              currentPage === item.id
                ? 'bg-primary/10 text-primary'
                : 'text-gray-500 hover:bg-gray-50 hover:text-[#1a1a5e]'
            }`}
          >
            <item.icon className={`w-5 h-5 shrink-0 transition-transform ${currentPage === item.id ? 'scale-110' : ''}`} />
            {!isCollapsed && <span className="font-bold text-sm">{item.label}</span>}
          </button>
        ))}
      </nav>

      <div className="p-6 mt-auto border-t border-gray-100 pb-8 flex flex-col gap-4">
        {onLogout && (
          <button 
            onClick={onLogout}
            className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 hover:text-red-600 transition-all font-bold group ${isCollapsed ? 'justify-center' : ''}`}
          >
            <LogOut className={`w-5 h-5 shrink-0 ${isCollapsed ? '' : 'group-hover:-translate-x-1'} transition-transform`} />
            {!isCollapsed && <span className="text-sm">Log Out</span>}
          </button>
        )}
        
        <div className={`flex items-center gap-3 ${isCollapsed ? 'justify-center' : ''}`}>
          <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center text-secondary font-bold text-sm shrink-0">
            {userRole === 'warehouse' ? 'WH' : userRole === 'pharmacy' ? 'PH' : 'AD'}
          </div>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-[#1a1a5e] truncate">
                {userRole === 'warehouse' ? 'Warehouse Staff' : userRole === 'pharmacy' ? 'Pharmacy Staff' : 'Administrator'}
              </p>
              <p className="text-[10px] font-medium text-gray-400 truncate uppercase">Catbalogan City Health</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
