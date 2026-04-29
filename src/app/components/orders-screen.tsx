import { useState, useEffect } from 'react';
import { Search, Filter, Eye, Download, Calendar, Pill, User, CreditCard } from 'lucide-react';
import { toast } from 'sonner';

import { API_URL } from '../api-config';

interface Order {
  id: string;
  date: string;
  time: string;
  patient: string;
  items: number;
  total: number;
  status: string;
  payment: string;
}

export function OrdersScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/api/pharmacy/sales-history`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } })
      .then(res => res.json())
      .then(data => {
        const formatted = data.map((item: any) => {
          const dateObj = new Date(item.SaleDate);
          return {
            id: `#RX-${item.SaleID}`,
            date: dateObj.toLocaleDateString(),
            time: dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            patient: item.PatientName || 'Walk-in',
            items: item.TotalItems,
            total: item.TotalValue,
            status: 'Completed',
            payment: 'Cash'
          };
        });
        setOrders(formatted);
      })
      .catch(err => {
        console.error("Failed to fetch sales history:", err);
        toast.error("Could not load sales history.");
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredOrders = orders.filter(
    (order) =>
      (selectedStatus === 'All Status' || order.status === selectedStatus) &&
      (order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
       order.patient.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="p-8 space-y-8 bg-[#fdfdfd] min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-[#1a1a5e] tracking-tight">Sales & Rx History</h1>
          <p className="text-sm text-gray-400 font-medium mt-1">Audit log of all dispensed medications and sales.</p>
        </div>
        <div className="flex gap-3">
          <button className="px-5 py-2.5 bg-white border border-gray-100 rounded-xl text-sm font-bold text-[#1a1a5e] hover:bg-gray-50 transition-all shadow-sm flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Date Range
          </button>
          <button className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center gap-2">
            <Download className="w-4 h-4" />
            Generate Report
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-gray-50">
          <div className="flex gap-4">
            <div className="flex-1 relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Rx ID, Patient Name, or Pharmacist..."
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all font-medium text-sm"
              />
            </div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-6 py-3 bg-gray-50 border border-transparent rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm font-bold text-[#1a1a5e]"
            >
              <option>All Status</option>
              <option>Completed</option>
              <option>Pending</option>
              <option>Cancelled</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50/50 border-b border-gray-50">
              <tr>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Transaction ID</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Date & Time</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Patient</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Value</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Payment</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-4 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-8 py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-4">
                      <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                      <p className="text-sm font-black text-gray-400 uppercase tracking-widest">Loading history...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-8 py-12 text-center text-sm font-bold text-gray-400">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-8 py-6 text-sm font-black text-primary">{order.id}</td>
                    <td className="px-8 py-6 text-xs font-bold text-gray-500">
                      {order.date} <span className="text-gray-300 ml-1">{order.time}</span>
                    </td>
                    <td className="px-8 py-6 text-sm font-black text-[#1a1a5e]">{order.patient}</td>
                    <td className="px-8 py-6 text-sm font-black text-[#1a1a5e]">₱{order.total.toFixed(2)}</td>
                    <td className="px-8 py-6 text-xs font-bold text-gray-500">{order.payment}</td>
                    <td className="px-8 py-6">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        order.status === 'Completed' ? 'bg-green-500/10 text-green-500' : 'bg-orange-500/10 text-orange-500'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="p-2 hover:bg-white rounded-xl shadow-sm border border-transparent hover:border-gray-100 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Eye className="w-4 h-4 text-primary" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
