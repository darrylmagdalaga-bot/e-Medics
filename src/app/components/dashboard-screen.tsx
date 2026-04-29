import { 
  Users, Activity, PhilippinePeso, TrendingUp, TrendingDown, Pill, AlertCircle, Package,
  ArrowUpRight, ArrowDownRight, ArrowRightLeft, Layers, Box, Archive, FileText,
  RefreshCw
} from 'lucide-react';
import { API_URL } from '../api-config';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';
import { useState, useEffect } from 'react';

// --- PHARMACY DATA ---
const DEFAULT_SALES_DATA = [
  { name: 'Mon', value: 0 },
  { name: 'Tue', value: 0 },
  { name: 'Wed', value: 0 },
  { name: 'Thu', value: 0 },
  { name: 'Fri', value: 0 },
  { name: 'Sat', value: 0 },
  { name: 'Sun', value: 0 },
];

const topMedicinesData = [
  { name: 'Amoxicillin', sales: 420 },
  { name: 'Paracetamol', sales: 380 },
  { name: 'Vitamin C', sales: 310 },
  { name: 'Losartan', sales: 250 },
  { name: 'Cetirizine', sales: 210 },
];

const pharStats = [
  { label: "Daily Sales", value: '₱24,500', icon: PhilippinePeso, trend: '+12.5%', isGood: true },
  { label: 'Total Transactions', value: '142', icon: FileText, trend: '+8.2%', isGood: true },
  { label: 'Top Selling', value: 'Amoxicillin', icon: TrendingUp, trend: '420 units', isGood: true },
  { label: 'Low Stock Meds', value: '14', icon: AlertCircle, trend: '+2 this week', isGood: false },
];

// --- INVENTORY DATA ---
const stockMovements = [
  { name: 'Mon', in: 1500, out: 800 },
  { name: 'Tue', in: 200, out: 1200 },
  { name: 'Wed', in: 3400, out: 900 },
  { name: 'Thu', in: 500, out: 1400 },
  { name: 'Fri', in: 1800, out: 2100 },
  { name: 'Sat', in: 100, out: 1500 },
  { name: 'Sun', in: 0, out: 600 },
];

const categoryDistribution = [
  { name: 'Antibiotics', value: 35 },
  { name: 'Vitamins', value: 25 },
  { name: 'Analgesics', value: 20 },
  { name: 'Cardio', value: 15 },
  { name: 'Others', value: 5 },
];
const COLORS = ['#00d2b1', '#7b61ff', '#ff8b3d', '#ff4d4d', '#94a3b8'];

const invStats = [
  { label: "Total Products", value: '1,248', icon: Box, trend: '+45 items' },
  { label: 'Total Stock Qty', value: '84,500', icon: Package, trend: '+12% vs last mo' },
  { label: 'Low Stock Items', value: '42', icon: Activity, trend: 'Needs Reorder' },
  { label: 'Out of Stock', value: '8', icon: Archive, trend: 'Alert', isAlert: true },
];


function PharmacyDashboardView({ onNavigate }: { onNavigate?: (page: string, action?: string) => void }) {
  const [stats, setStats] = useState({ dailySales: 0, totalTransactions: 0, topSelling: 'None', lowStockCount: 0 });
  const [salesTrend, setSalesTrend] = useState<any[]>(DEFAULT_SALES_DATA);
  const [topMeds, setTopMeds] = useState<any[]>([]);
  const [recentTxns, setRecentTxns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [sRes, tRes, mRes, rRes] = await Promise.all([
        fetch(`${API_URL}/api/pharmacy/dashboard/stats`),
        fetch(`${API_URL}/api/pharmacy/dashboard/sales-trend`),
        fetch(`${API_URL}/api/pharmacy/dashboard/top-medicines`),
        fetch(`${API_URL}/api/pharmacy/dashboard/recent-transactions`)
      ]);
      
      const [sData, tData, mData, rData] = await Promise.all([
        sRes.json(), tRes.json(), mRes.json(), rRes.json()
      ]);
      
      setStats(sData);
      if (tData && tData.length > 0) setSalesTrend(tData);
      setTopMeds(mData);
      setRecentTxns(rData);
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const pharStatsItems = [
    { label: "Daily Sales", value: `₱${stats.dailySales.toLocaleString()}`, icon: PhilippinePeso, trend: '+0%', isGood: true },
    { label: 'Total Transactions', value: stats.totalTransactions.toString(), icon: FileText, trend: 'Today', isGood: true },
    { label: 'Top Selling', value: stats.topSelling, icon: TrendingUp, trend: 'Best Performer', isGood: true },
    { label: 'Low Stock Meds', value: stats.lowStockCount.toString(), icon: AlertCircle, trend: 'Needs Reorder', isGood: stats.lowStockCount === 0 },
  ];

  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 bg-[#fdfdfd] min-h-full">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-[#1a1a5e] tracking-tight">Pharmacy POS Overview</h1>
          <p className="text-sm text-gray-400 font-medium mt-1">Clean and minimal sales focus for immediate actions.</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button className="flex-1 md:flex-none px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-bold text-[#1a1a5e] hover:bg-gray-50 transition-all shadow-sm">
            End of Day Report
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {pharStatsItems.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-[28px] border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-primary/5 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                <stat.icon className="w-6 h-6 transition-colors" />
              </div>
              <div className={`flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-lg ${stat.isGood ? 'text-green-500 bg-green-500/10' : 'text-orange-500 bg-orange-500/10'}`}>
                {stat.isGood ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {stat.trend}
              </div>
            </div>
            <div>
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest leading-none mb-1">{stat.label}</p>
              <p className="text-2xl font-black text-[#1a1a5e] tracking-tight">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <div className="lg:col-span-2 bg-white rounded-[32px] p-6 md:p-8 border border-gray-100 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
              <h3 className="text-lg font-black text-[#1a1a5e]">Sales Trends</h3>
              <p className="text-xs font-bold text-gray-400">Weekly sales performance</p>
            </div>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrend} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00d2b1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#00d2b1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8'}} />
                <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', fontWeight: 'bold'}} />
                <Area type="monotone" dataKey="value" stroke="#00d2b1" strokeWidth={4} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Medicines Bar */}
        <div className="bg-white rounded-[32px] p-6 md:p-8 border border-gray-100 shadow-sm flex flex-col">
          <div className="mb-8">
             <h3 className="text-lg font-black text-[#1a1a5e]">Top Medicines</h3>
             <p className="text-xs font-bold text-gray-400">By sales volume</p>
          </div>
          <div className="flex-1 min-h-[250px]">
             <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topMeds} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 11, fontWeight: 700, fill: '#1a1a5e'}} width={80} />
                  <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)'}} />
                  <Bar dataKey="sales" fill="#7b61ff" radius={[0, 8, 8, 0]} barSize={20} />
                </BarChart>
             </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Bottom Section: Recent Transactions */}
      <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex items-center justify-between">
          <h3 className="text-lg font-black text-[#1a1a5e]">Recent Transactions</h3>
          <button className="text-xs font-bold text-primary hover:underline">View All</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50/50">
              <tr>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">OR No.</th>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Date & Time</th>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Cashier</th>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recentTxns.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-xs font-bold text-gray-400 uppercase tracking-widest">No recent transactions</td>
                </tr>
              ) : recentTxns.map((txn) => (
                <tr key={txn.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 text-xs font-bold text-[#1a1a5e]">OR-{txn.id.toString().padStart(6, '0')}</td>
                  <td className="px-6 py-4 text-xs font-medium text-gray-500">{new Date(txn.date).toLocaleString()}</td>
                  <td className="px-6 py-4 text-xs font-medium text-gray-500">{txn.cashier}</td>
                  <td className="px-6 py-4 text-sm font-black text-primary text-right">₱{txn.total.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


function WarehouseDashboardView({ onNavigate }: { onNavigate?: (page: string, action?: string) => void }) {
  const [stats, setStats] = useState({ totalProducts: 0, totalStockQty: 0, lowStockItems: 0, outOfStock: 0 });
  const [categoryDist, setCategoryDist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sRes, cRes] = await Promise.all([
          fetch(`${API_URL}/api/warehouse/dashboard/stats`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } }),
          fetch(`${API_URL}/api/warehouse/dashboard/category-distribution`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } })
        ]);
        const sData = await sRes.json();
        const cData = await cRes.json();
        setStats(sData);
        setCategoryDist(cData);
      } catch (err) {
        console.error("Failed to fetch warehouse dashboard", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const invStatsItems = [
    { label: "Total Products", value: stats.totalProducts.toLocaleString(), icon: Box, trend: 'Registered' },
    { label: 'Total Stock Qty', value: stats.totalStockQty.toLocaleString(), icon: Package, trend: 'In Warehouse' },
    { label: 'Low Stock Items', value: stats.lowStockItems.toString(), icon: Activity, trend: 'Needs Reorder', isAlert: stats.lowStockItems > 0 },
    { label: 'Out of Stock', value: stats.outOfStock.toString(), icon: Archive, trend: 'Critical', isAlert: stats.outOfStock > 0 },
  ];

  if (loading) return (
    <div className="h-full flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 bg-slate-50 min-h-full">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-[#0f172a] tracking-tight">Warehouse & Inventory Management</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">Structured data overview for stock movements and levels.</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button 
            onClick={() => onNavigate?.('inventory', 'open-bulk-issue')}
            className="flex-1 md:flex-none px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-md flex items-center gap-2 justify-center"
          >
            <ArrowRightLeft className="w-4 h-4" /> Issue Stock
          </button>
        </div>
      </div>

      {/* Heavy/Dense Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {invStatsItems.map((stat, i) => (
          <div key={i} className={`p-5 rounded-2xl border shadow-sm ${stat.isAlert ? 'bg-red-50 border-red-100' : 'bg-white border-slate-200'}`}>
            <div className="flex items-center justify-between mb-3">
              <stat.icon className={`w-5 h-5 ${stat.isAlert ? 'text-red-500' : 'text-slate-400'}`} />
              <span className={`text-[10px] font-bold ${stat.isAlert ? 'text-red-600' : 'text-slate-400'}`}>{stat.trend}</span>
            </div>
            <p className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${stat.isAlert ? 'text-red-800/70' : 'text-slate-500'}`}>{stat.label}</p>
            <p className={`text-2xl font-black tracking-tight ${stat.isAlert ? 'text-red-600' : 'text-[#0f172a]'}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Section - Dense Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Stock Movement Details */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-black text-[#0f172a]">Stock Movement Details</h3>
              <p className="text-[11px] font-bold text-slate-400">Weekly inflow vs outflow</p>
            </div>
            <div className="flex items-center gap-4">
               <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500"><div className="w-2 h-2 rounded-sm bg-indigo-500" /> Stock In</div>
               <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500"><div className="w-2 h-2 rounded-sm bg-rose-400" /> Stock Out</div>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockMovements} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 600, fill: '#64748b'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 600, fill: '#64748b'}} />
                <Tooltip cursor={{fill: '#f1f5f9'}} contentStyle={{borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'}} />
                <Bar dataKey="in" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={12} />
                <Bar dataKey="out" fill="#fb7185" radius={[4, 4, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Pie Chart */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col">
          <div className="mb-4">
             <h3 className="text-base font-black text-[#0f172a]">Category Distribution</h3>
             <p className="text-[11px] font-bold text-slate-400">Stock availability by type</p>
          </div>
          <div className="flex-1 flex items-center justify-center relative min-h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryDist.length > 0 ? categoryDist : categoryDistribution} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value" stroke="none">
                  {(categoryDist.length > 0 ? categoryDist : categoryDistribution).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
              </PieChart>
            </ResponsiveContainer>
            {/* Inner text for donut hole */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-800">{categoryDist.length || 5}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Categories</span>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Section: Low Stock and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Low Stock Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h3 className="text-sm font-black text-[#0f172a] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-orange-500" /> Low Stock Alerts
            </h3>
          </div>
          <table className="w-full text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase">Product</th>
                <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase text-right">Available</th>
                <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase text-right">Min Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                { name: 'Insulin Glargine', stock: 4, min: 10 },
                { name: 'Cough Syrup', stock: 28, min: 50 },
                { name: 'Amoxicillin drops', stock: 12, min: 20 },
              ].map((item, i) => (
                <tr key={i} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3 text-xs font-bold text-[#0f172a]">{item.name}</td>
                  <td className="px-5 py-3 text-xs font-black text-orange-600 text-right">{item.stock}</td>
                  <td className="px-5 py-3 text-xs font-medium text-slate-400 text-right">{item.min}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h3 className="text-sm font-black text-[#0f172a] flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-500" /> Recent Activity Logs
            </h3>
          </div>
          <div className="p-2">
            <ul className="space-y-1">
              {[
                { type: 'in', label: 'Stock In: Amoxicillin 500mg', qty: '+500', date: '2 hrs ago' },
                { type: 'out', label: 'Issued to ER Ward', qty: '-150', date: '4 hrs ago' },
                { type: 'in', label: 'Stock In: Vitamin C', qty: '+1,200', date: 'Yesterday' },
              ].map((log, i) => (
                <li key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${log.type === 'in' ? 'bg-indigo-50 text-indigo-600' : 'bg-rose-50 text-rose-500'}`}>
                      {log.type === 'in' ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0f172a]">{log.label}</p>
                      <p className="text-[10px] font-medium text-slate-400">{log.date}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-black ${log.type === 'in' ? 'text-indigo-600' : 'text-rose-500'}`}>
                    {log.qty}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

      </div>

    </div>
  );
}


interface DashboardProps {
  role?: 'admin' | 'inventory' | 'pharmacy' | 'warehouse';
  onNavigate?: (page: string, action?: string) => void;
}

export function DashboardScreen({ role = 'pharmacy', onNavigate }: DashboardProps) {
  if (role === 'inventory' || role === 'warehouse') {
    return <WarehouseDashboardView onNavigate={onNavigate} />;
  }
  return <PharmacyDashboardView onNavigate={onNavigate} />;
}

