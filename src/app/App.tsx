import { useState, useEffect } from 'react';
import { Toaster } from 'sonner';
import { LoginScreen } from './components/login-screen';
import { Sidebar } from './components/sidebar';
import { TopBar } from './components/topbar';
import { DashboardScreen } from './components/dashboard-screen';
import { POSTerminalScreen } from './components/pos-terminal-screen';
import { ProductsScreen } from './components/products-screen';
import { InventoryScreen } from './components/inventory-screen';
import { WarehouseScreen } from './components/warehouse-screen';
import { OrdersScreen } from './components/orders-screen';
import { CustomersScreen } from './components/customers-screen';
import { ReportsScreen } from './components/reports-screen';
import { SettingsScreen } from './components/settings-screen';
import { Menu, X as CloseIcon, AlertCircle } from 'lucide-react';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [currentAction, setCurrentAction] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'inventory' | 'pharmacy' | 'warehouse'>('admin');
  const [userId, setUserId] = useState<number | null>(null);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState<{title: string, message: string} | null>(null);

  useEffect(() => {
    const savedId = localStorage.getItem('pharma_userId');
    const savedRole = localStorage.getItem('pharma_role');
    if (savedId && savedRole) {
      setUserId(parseInt(savedId));
      setUserRole(savedRole as any);
      setIsLoggedIn(true);
      if (savedRole === 'pharmacy') setCurrentPage('pos');
      else if (savedRole === 'warehouse') setCurrentPage('warehouse');
      else if (savedRole === 'inventory') setCurrentPage('inventory');
    }
  }, []);

  const handleLogin = (role: 'admin' | 'inventory' | 'pharmacy' | 'warehouse', id: number) => {
    setUserRole(role);
    setUserId(id);
    if (id) localStorage.setItem('pharma_userId', id.toString());
    localStorage.setItem('pharma_role', role);
    setIsLoggedIn(true);
    if (role === 'warehouse') setCurrentPage('warehouse');
    else if (role === 'inventory') setCurrentPage('inventory');
    else if (role === 'pharmacy') setCurrentPage('pos');
    else setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserId(null);
    localStorage.removeItem('pharma_userId');
    localStorage.removeItem('pharma_role');
  };

  const handleNavigate = (page: string, action?: string) => {
    if (userRole === 'pharmacy' && (page === 'inventory' || page === 'warehouse')) {
      setAccessDeniedMessage({ title: 'Access Denied', message: 'Your account does not have permission to access this module.' });
      return;
    }
    if (userRole === 'warehouse' && page === 'pos') {
      setAccessDeniedMessage({ title: 'Access Denied', message: 'Your account does not have permission to access the Pharmacy Module.' });
      return;
    }
    setCurrentPage(page);
    setCurrentAction(action || null);
    setIsMobileMenuOpen(false);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <DashboardScreen role={userRole} onNavigate={handleNavigate} />;
      case 'pos': return <POSTerminalScreen userId={userId} />;
      case 'inventory': return <InventoryScreen action={currentAction} clearAction={() => setCurrentAction(null)} role={userRole} />;
      case 'warehouse': return <WarehouseScreen onLogout={handleLogout} />;
      case 'products': return <ProductsScreen role={userRole} userId={userId} />;
      case 'customers': return <CustomersScreen role={userRole} />;
      case 'orders': return <OrdersScreen />;
      case 'reports': return <ReportsScreen role={userRole} />;
      case 'settings': return <SettingsScreen role={userRole} />;
      default: return <DashboardScreen role={userRole} onNavigate={handleNavigate} />;
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-background">
        <LoginScreen onLogin={handleLogin} />
        <Toaster position="top-right" />
      </div>
    );
  }

  // Warehouse users get a full standalone interface
  if (userRole === 'warehouse') {
    return (
      <div className="h-screen overflow-hidden">
        <WarehouseScreen onLogout={handleLogout} />
        <Toaster position="top-right" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#fdfdfd] overflow-hidden relative">
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm transition-all" onClick={() => setIsMobileMenuOpen(false)} />
      )}
      <div className={`fixed inset-y-0 left-0 z-50 lg:relative lg:block transition-transform duration-300 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <Sidebar userRole={userRole} currentPage={currentPage} onNavigate={(page) => handleNavigate(page)} onLogout={handleLogout} />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden w-full">
        <TopBar onMenuClick={() => setIsMobileMenuOpen(true)} />
        <div className="flex-1 overflow-y-auto w-full">{renderPage()}</div>
      </div>
      <Toaster position="top-right" />
      {accessDeniedMessage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-[32px] shadow-2xl border border-red-50 flex flex-col text-center p-8">
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-red-100"><AlertCircle className="w-8 h-8" /></div>
            <h2 className="text-2xl font-black text-[#1a1a5e] mb-2">{accessDeniedMessage.title}</h2>
            <p className="text-sm font-medium text-gray-400 mb-8 max-w-[280px] mx-auto">{accessDeniedMessage.message}</p>
            <button onClick={() => setAccessDeniedMessage(null)} className="w-full py-4 bg-gray-50 text-[#1a1a5e] font-black rounded-2xl hover:bg-gray-100 transition-colors">Acknowledge</button>
          </div>
        </div>
      )}
    </div>
  );
}
