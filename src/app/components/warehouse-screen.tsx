import { useState, useEffect } from 'react';
import {
  LayoutDashboard, Pill, Truck, ArrowUpRight, BarChart3, Settings,
  Plus, Search, Filter, Printer, Download, ChevronRight, Package,
  AlertTriangle, CheckCircle, XCircle, TrendingUp, TrendingDown,
  Edit2, Trash2, X, Save, LogOut, Eye, FileText, Users, Building2,
  Calendar, Hash, RefreshCw, Bell, ShieldCheck, Lock, User, Menu, Warehouse
} from 'lucide-react';
import { API_URL } from '../api-config';
import { toast } from 'sonner';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts';

// --- Types --------------------------------------------------------------------
interface Medicine {
  id: string; name: string; category: string; description: string;
  unit: string; currentStock: number; reorderLevel: number;
}
interface DREntry {
  id: string; drNo: string; supplier: string; medicineName: string;
  quantity: number; unit: string; expiryDate: string; dateReceived: string; remarks: string;
}
interface Issuance {
  id: string; refNo: string; medicineName: string; quantity: number;
  destination: string; requestor: string; dateIssued: string; remarks: string;
}
interface StockRequest {
  RequestID: number;
  RequestedBy: number;
  MedicineID: number;
  RequesterName: string;
  ItemName: string;
  QuantityRequested: number;
  RequestDate: string;
  Status: string;
  Priority: string;
}

// --- Sample Data ---------------------------------------------------------------
const INIT_MEDS: Medicine[] = [
  { id:'M001', name:'Amoxicillin 500mg', category:'Antibiotics', description:'Broad-spectrum antibiotic capsule', unit:'Capsule', currentStock:1200, reorderLevel:200 },
  { id:'M002', name:'Paracetamol 500mg', category:'Analgesics', description:'Analgesic and antipyretic tablet', unit:'Tablet', currentStock:5000, reorderLevel:500 },
  { id:'M003', name:'Vitamin C 1000mg', category:'Vitamins', description:'Ascorbic acid supplement', unit:'Tablet', currentStock:600, reorderLevel:100 },
  { id:'M004', name:'Insulin Glargine', category:'Hormones', description:'Long-acting insulin vial', unit:'Vial', currentStock:40, reorderLevel:50 },
  { id:'M005', name:'Salbutamol Inhaler', category:'Respiratory', description:'Bronchodilator inhaler', unit:'Inhaler', currentStock:15, reorderLevel:30 },
  { id:'M006', name:'Losartan 50mg', category:'Cardiovascular', description:'ARB antihypertensive tablet', unit:'Tablet', currentStock:800, reorderLevel:150 },
];
const INIT_DRS: DREntry[] = [
  { id:'D001', drNo:'DR-2026-001', supplier:'PharmaCo Inc.', medicineName:'Amoxicillin 500mg', quantity:500, unit:'Capsule', expiryDate:'2027-12-31', dateReceived:'2026-04-20', remarks:'Complete delivery' },
  { id:'D002', drNo:'DR-2026-002', supplier:'MediSupply Co.', medicineName:'Paracetamol 500mg', quantity:2000, unit:'Tablet', expiryDate:'2028-06-30', dateReceived:'2026-04-22', remarks:'' },
  { id:'D003', drNo:'DR-2026-003', supplier:'VitaPharm', medicineName:'Vitamin C 1000mg', quantity:300, unit:'Tablet', expiryDate:'2027-09-15', dateReceived:'2026-04-25', remarks:'Batch LN-221' },
];
const INIT_ISS: Issuance[] = [
  { id:'I001', refNo:'IS-2026-001', medicineName:'Amoxicillin 500mg', quantity:100, destination:'Emergency Ward', requestor:'Dr. Santos', dateIssued:'2026-04-21', remarks:'' },
  { id:'I002', refNo:'IS-2026-002', medicineName:'Paracetamol 500mg', quantity:500, destination:'Pharmacy', requestor:'Pharmacist Cruz', dateIssued:'2026-04-23', remarks:'Regular replenishment' },
  { id:'I003', refNo:'IS-2026-003', medicineName:'Salbutamol Inhaler', quantity:5, destination:'Barangay Canlapwas', requestor:'BHW Reyes', dateIssued:'2026-04-26', remarks:'' },
];
const CATEGORIES = ['Antibiotics','Analgesics','Vitamins','Hormones','Respiratory','Cardiovascular','Biologics','Others'];
const UNITS = ['Tablet','Capsule','Bottle','Vial','Inhaler','Ampule','Sachet','Box','Piece'];
const DESTINATIONS = ['Pharmacy','Emergency Ward','OPD','Barangay Health Center','ICU','Pediatric Ward','Other Department'];
const weeklyData = [
  {day:'Mon',received:500,issued:200},{day:'Tue',received:0,issued:350},
  {day:'Wed',received:1200,issued:180},{day:'Thu',received:300,issued:420},
  {day:'Fri',received:800,issued:560},{day:'Sat',received:0,issued:120},{day:'Sun',received:0,issued:80},
];

// --- Status helpers ------------------------------------------------------------
const stockStatus = (m: Medicine) => {
  if (m.currentStock === 0) return { label:'Out of Stock', cls:'bg-red-100 text-red-700 border border-red-200' };
  if (m.currentStock <= m.reorderLevel) return { label:'Low Stock', cls:'bg-amber-100 text-amber-700 border border-amber-200' };
  return { label:'Available', cls:'bg-emerald-100 text-emerald-700 border border-emerald-200' };
};

// --- Modal Backdrop ------------------------------------------------------------
function Modal({ onClose, children }: { onClose:()=>void, children:React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white rounded-[32px] shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-xl transition-colors z-10">
          <X className="w-5 h-5 text-gray-400" />
        </button>
        {children}
      </div>
    </div>
  );
}

// --- DASHBOARD VIEW ------------------------------------------------------------
function DashboardView({ medicines, drs, issuances, stockRequests, onNav, onRefreshRequests, onApproveClick }: { 
  medicines:Medicine[], 
  drs:DREntry[], 
  issuances:Issuance[], 
  stockRequests:StockRequest[],
  onNav:(p:string)=>void,
  onRefreshRequests:()=>void,
  onApproveClick:(req:StockRequest)=>void
}) {
  const totalStock = medicines.reduce((a,m)=>a+m.currentStock,0);
  const lowStock = medicines.filter(m=>m.currentStock>0&&m.currentStock<=m.reorderLevel).length;
  const outOfStock = medicines.filter(m=>m.currentStock===0).length;
  const today = new Date().toISOString().split('T')[0];
  const receivedToday = drs.filter(d=>d.dateReceived===today).reduce((a,d)=>a+d.quantity,0);
  const issuedToday = issuances.filter(i=>i.dateIssued===today).reduce((a,i)=>a+i.quantity,0);

  const stats = [
    { label:'Total Medicines', value: medicines.length, icon:Pill, color:'bg-violet-50 text-violet-600', border:'border-l-violet-500' },
    { label:'Total Stock On Hand', value: totalStock.toLocaleString(), icon:Package, color:'bg-primary/10 text-primary', border:'border-l-teal-500' },
    { label:'Received Today', value: receivedToday||0, icon:TrendingUp, color:'bg-blue-50 text-blue-600', border:'border-l-blue-500' },
    { label:'Issued Today', value: issuedToday||0, icon:TrendingDown, color:'bg-orange-50 text-orange-600', border:'border-l-orange-500' },
    { label:'Low Stock Alerts', value: lowStock, icon:AlertTriangle, color:'bg-amber-50 text-amber-600', border:'border-l-amber-500' },
    { label:'Out of Stock', value: outOfStock, icon:XCircle, color:'bg-red-50 text-red-600', border:'border-l-red-500' },
  ];

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-[#1a1a5e] tracking-tight">Warehouse Dashboard</h1>
          <p className="text-sm text-slate-400 font-medium mt-1">{new Date().toLocaleDateString('en-PH',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={()=>onNav('medicines')} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-[#1a1a5e] rounded-xl text-sm font-bold shadow-sm hover:bg-gray-50 transition-all"><Plus className="w-4 h-4" /> Add Medicine</button>
          <button onClick={()=>onNav('receiving')} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold shadow-md hover:bg-teal-600 transition-all"><Truck className="w-4 h-4" /> Receive Stock</button>
          <button onClick={()=>onNav('issuance')} className="flex items-center gap-2 px-5 py-2.5 bg-[#1a1a5e] text-white rounded-xl text-sm font-bold shadow-md hover:bg-[#1a3a5e] transition-all"><ArrowUpRight className="w-4 h-4" /> Issue Stock</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((s,i)=>(
          <div key={i} className={`bg-white rounded-2xl p-5 border-l-4 ${s.border} shadow-sm hover:shadow-md transition-all`}>
            <div className={`w-10 h-10 ${s.color} rounded-xl flex items-center justify-center mb-3`}><s.icon className="w-5 h-5" /></div>
            <p className="text-2xl font-black text-[#1a1a5e]">{s.value}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-[28px] p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div><h3 className="text-base font-black text-[#1a1a5e]">Weekly Stock Movement</h3><p className="text-xs text-slate-400 font-medium">Received vs Issued this week</p></div>
            <div className="flex gap-4 text-[10px] font-bold text-slate-500">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-primary/80 rounded-sm inline-block" />Received</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-orange-400 rounded-sm inline-block" />Issued</span>
            </div>
          </div>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{top:0,right:0,left:-20,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize:10,fontWeight:700,fill:'#94a3b8'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize:10,fontWeight:700,fill:'#94a3b8'}} />
                <Tooltip contentStyle={{borderRadius:'12px',border:'none',boxShadow:'0 4px 20px rgba(0,0,0,0.08)',fontWeight:'bold'}} />
                <Bar dataKey="received" fill="#2dd4bf" radius={[6,6,0,0]} barSize={14} />
                <Bar dataKey="issued" fill="#fb923c" radius={[6,6,0,0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pharmacy Restock Requests Card */}
        <div className="bg-white rounded-[28px] p-6 border border-gray-100 shadow-sm flex flex-col h-full">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-black text-[#1a1a5e]">Pharmacy Restock Requests</h3>
              <p className="text-xs text-slate-400 font-medium">Recent requests from departments</p>
            </div>
            <RefreshCw onClick={onRefreshRequests} className="w-4 h-4 text-slate-400 cursor-pointer hover:text-primary transition-colors" />
          </div>

          <div className="flex-1 overflow-y-auto pr-1">
            {stockRequests.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-center">
                <FileText className="w-8 h-8 text-slate-200 mb-2" />
                <p className="text-xs font-bold text-slate-400">No pending restock requests</p>
              </div>
            ) : (
              <div className="space-y-4">
                {stockRequests.slice(0, 6).map((req) => (
                  <div key={req.RequestID} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-primary/20 transition-all group">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">REQ #{req.RequestID}</p>
                        <h4 className="text-sm font-black text-[#1a1a5e] leading-tight">{req.ItemName}</h4>
                        <p className="text-xs font-bold text-slate-400 mt-0.5">{req.RequesterName}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                        req.Priority === 'High' ? 'bg-red-100 text-red-600' : 
                        req.Priority === 'Medium' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {req.Priority}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="text-xs font-black text-[#1a1a5e]">
                        Qty: <span className="text-primary">{req.QuantityRequested}</span>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            const remark = prompt("Optional remarks for rejection:");
                            fetch(`http://127.0.0.1:5000/api/stock-request/${req.RequestID}/status`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'Rejected', remarks: remark })
                            }).then(() => {
                              toast.error(`Request #${req.RequestID} Rejected`);
                              onRefreshRequests();
                            });
                          }}
                          className="p-1.5 bg-white border border-red-100 text-red-500 rounded-lg hover:bg-red-50 transition-all"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => onApproveClick(req)}
                          className="p-1.5 bg-primary text-white rounded-lg hover:bg-teal-600 shadow-md shadow-primary/20 transition-all"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button 
            onClick={() => onNav('requests')} 
            className="w-full mt-6 py-3 bg-slate-50 text-[#1a1a5e] rounded-xl text-xs font-black hover:bg-slate-100 transition-all flex items-center justify-center gap-2"
          >
            View All Requests <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
    </div>
    </div>
  );
}

// ─── MEDICINES VIEW (LIVE DATABASE) ───────────────────────────────────────────
function MedicinesView() {
  const [medicines, setMedicines] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<any>(null);
  const [formData, setFormData] = useState({
    ProductName: '', GenericName: '', BrandName: '', Dosage: '', Form: '',
    CategoryID: '', UnitID: '', ReorderLevel: '50', Description: ''
  });

  const [units, setUnits] = useState<any[]>([]);

  useEffect(() => {
    refreshData();
    fetch(`${API_URL}/api/medicine-categories`).then(r=>r.json()).then(setCategories);
    fetch(`${API_URL}/api/medicine-units`).then(r=>r.json()).then(setUnits);
  }, []);

  const refreshData = () => {
    setLoading(true);
    fetch(`${API_URL}/api/warehouse/medicines-full`)
      .then(r => r.json())
      .then(data => { setMedicines(data); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  };

  const handleOpenAdd = () => {
    setEditingMed(null);
    setFormData({ 
      ProductName: '', GenericName: '', BrandName: '', Dosage: '', Form: '',
      CategoryID: '', UnitID: '', ReorderLevel: '50', Description: '' 
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (m: any) => {
    setEditingMed(m);
    setFormData({
      ProductName: m.ProductName, GenericName: m.GenericName, 
      BrandName: m.BrandName || '', Dosage: m.Dosage || '', Form: m.Form || '',
      CategoryID: m.CategoryID, UnitID: m.UnitID, 
      ReorderLevel: m.ReorderLevel?.toString() || '50', Description: m.Description || ''
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if(!formData.ProductName || !formData.CategoryID || !formData.UnitID) return toast.error('Name, Category, and Unit are required');
    const url = editingMed ? `${API_URL}/api/medicines/update/${editingMed.MedicineID}` : `${API_URL}/api/medicines/add`;
    const method = editingMed ? 'PUT' : 'POST';

    try {
      const payload = {
        productName: formData.ProductName,
        genericName: formData.GenericName,
        brandName: formData.BrandName,
        dosage: formData.Dosage,
        form: formData.Form,
        categoryId: parseInt(formData.CategoryID),
        unitId: parseInt(formData.UnitID),
        description: formData.Description
      };

      const r = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if(r.ok) {
        toast.success(editingMed ? 'Medicine updated' : 'Medicine added');
        setIsModalOpen(false);
        refreshData();
      }
    } catch(e) { toast.error('Error saving medicine'); }
  };

  const handleDelete = async (id: number) => {
    if(!confirm('Are you sure you want to remove this medicine?')) return;
    try {
      const r = await fetch(`${API_URL}/api/medicines/remove/${id}`, { method: 'DELETE' });
      if(r.ok) { toast.success('Medicine removed'); refreshData(); }
    } catch(e) { toast.error('Error removing medicine'); }
  };

  const filtered = medicines.filter(m => 
    (filterCat === 'All' || m.CategoryName === filterCat) &&
    (m.ProductName.toLowerCase().includes(search.toLowerCase()) || m.GenericName.toLowerCase().includes(search.toLowerCase()))
  );

  const stats = [
    { label: 'Total Medicines', value: medicines.length, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Available', value: medicines.filter(m=>m.TotalStock > 50).length, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Low Stock', value: medicines.filter(m=>m.TotalStock > 0 && m.TotalStock <= 50).length, color: 'bg-amber-50 text-amber-600' },
    { label: 'Out of Stock', value: medicines.filter(m=>m.TotalStock === 0).length, color: 'bg-red-50 text-red-600' },
  ];

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-black text-[#1a1a5e]">Medicine Registry</h1><p className="text-sm text-slate-400 mt-1">Manage items and stock levels</p></div>
        <button onClick={handleOpenAdd} className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl font-black shadow-lg shadow-teal-100 hover:bg-teal-600 transition-all"><Plus className="w-5 h-5" /> Add New Medicine</button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {stats.map((s,i)=>(
          <div key={i} className="bg-white p-5 rounded-[24px] border border-slate-100 shadow-sm">
            <div className={`w-10 h-10 ${s.color} rounded-xl flex items-center justify-center mb-3 font-black text-xs`}>{s.label.charAt(0)}</div>
            <div className="text-2xl font-black text-[#1a1a5e]">{s.value}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex gap-4 bg-slate-50/30">
          <div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input placeholder="Search name or generic..." value={search} onChange={e=>setSearch(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-white rounded-xl text-sm border-none shadow-sm focus:ring-2 focus:ring-primary/20" /></div>
          <select value={filterCat} onChange={e=>setFilterCat(e.target.value)} className="px-4 py-3 bg-white rounded-xl text-sm font-bold border-none shadow-sm focus:ring-2 focus:ring-primary/20">
            <option value="All">All Categories</option>
            {categories.map(c=><option key={c.CategoryID} value={c.CategoryName}>{c.CategoryName}</option>)}
          </select>
          <button onClick={refreshData} className="p-3 bg-white rounded-xl border-none shadow-sm hover:bg-slate-50 text-slate-400"><RefreshCw className={`w-5 h-5 ${loading?'animate-spin':''}`} /></button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/70"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <th className="px-6 py-4">Medicine Name</th><th className="px-6 py-4">Category</th><th className="px-6 py-4">Current Stock</th><th className="px-6 py-4">Status</th><th className="px-6 py-4 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(m=>(
                <tr key={m.MedicineID} className="hover:bg-slate-50/50 group transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-black text-[#1a1a5e]">{m.ProductName}</div>
                    <div className="text-[10px] font-bold text-slate-400">{m.GenericName}</div>
                  </td>
                  <td className="px-6 py-4 text-xs font-bold text-slate-500">{m.CategoryName}</td>
                  <td className="px-6 py-4 font-black text-slate-700">{m.TotalStock} <span className="text-[10px] text-slate-400 font-bold uppercase">{m.UnitName}</span></td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase ${m.TotalStock > 50 ? 'bg-emerald-50 text-emerald-600' : m.TotalStock > 0 ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'}`}>
                      {m.TotalStock > 50 ? 'Available' : m.TotalStock > 0 ? 'Low Stock' : 'Out of Stock'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                    <button onClick={()=>handleOpenEdit(m)} className="p-2 text-indigo-400 hover:bg-indigo-50 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={()=>handleDelete(m.MedicineID)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={5} className="px-6 py-16 text-center text-slate-400 text-sm font-bold">No medicines found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>


      {isModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[32px] w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <h3 className="text-xl font-black text-[#1a1a5e]">{editingMed ? 'Edit Medicine' : 'Add New Medicine'}</h3>
              <button onClick={()=>setIsModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-full"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-8 space-y-4">
              <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Product Name *</label><input value={formData.ProductName} onChange={e=>setFormData({...formData, ProductName: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-primary/20" /></div>
              <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Generic Name</label><input value={formData.GenericName} onChange={e=>setFormData({...formData, GenericName: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-primary/20" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Brand Name</label><input value={formData.BrandName} onChange={e=>setFormData({...formData, BrandName: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-primary/20" /></div>
                <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Form (e.g. Tablet)</label><input value={formData.Form} onChange={e=>setFormData({...formData, Form: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-primary/20" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Dosage</label><input value={formData.Dosage} onChange={e=>setFormData({...formData, Dosage: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-primary/20" /></div>
                <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reorder Level</label><input type="number" value={formData.ReorderLevel} onChange={e=>setFormData({...formData, ReorderLevel: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-black border-none focus:ring-2 focus:ring-primary/20" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Category *</label>
                  <select value={formData.CategoryID} onChange={e=>setFormData({...formData, CategoryID: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-primary/20">
                    <option value="">Select Category</option>
                    {categories.map(c=><option key={c.CategoryID} value={c.CategoryID}>{c.CategoryName}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Unit *</label>
                  <select value={formData.UnitID} onChange={e=>setFormData({...formData, UnitID: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-primary/20">
                    <option value="">Select Unit</option>
                    {units.map(u=><option key={u.UnitID} value={u.UnitID}>{u.UnitName}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Description</label><textarea value={formData.Description} onChange={e=>setFormData({...formData, Description: e.target.value})} rows={2} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-medium border-none focus:ring-2 focus:ring-primary/20 resize-none" /></div>
            </div>
            <div className="p-6 bg-slate-50 flex gap-3">
              <button onClick={()=>setIsModalOpen(false)} className="flex-1 py-4 bg-white text-slate-500 rounded-2xl font-black uppercase tracking-widest text-[10px] border border-slate-200">Cancel</button>
              <button onClick={handleSave} className="flex-1 py-4 bg-primary text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-teal-100">Save Medicine</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── RECEIVING VIEW ───────────────────────────────────────────────────────────
function ReceivingView({ medicines, setMedicines, drs, setDrs }: any) {
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'form'|'history'>('form');
  const [search, setSearch] = useState('');

  const [header, setHeader] = useState({
    drNumber: '',
    dateDelivered: new Date().toISOString().split('T')[0],
    supplierName: '',
    receivedBy: '',
    remarks: ''
  });

  const emptyItem = () => ({ id: Date.now() + Math.random(), medicineId: null, unitId: null, quantity: '', unit: '', productName: '', lotNumber: '', expiryDate: '', price: '' });
  const [items, setItems] = useState([emptyItem()]);

  const [medicinesList, setMedicinesList] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeRowId, setActiveRowId] = useState<number | null>(null);
  const [modalSearch, setModalSearch] = useState('');
  const [medicineLots, setMedicineLots] = useState<Record<number, any[]>>({});

  useEffect(() => {
    fetch(`${API_URL}/api/warehouse/medicines-full`)
      .then(r => r.json())
      .then(data => { if(Array.isArray(data)) setMedicinesList(data); })
      .catch(e => console.error(e));
  }, []);

  const addItem = () => setItems([...items, emptyItem()]);
  const removeItem = (id: number) => { if(items.length > 1) setItems(items.filter(i => i.id !== id)); };

  const fetchLots = async (medicineId: number) => {
    try {
      const r = await fetch(`${API_URL}/api/warehouse/medicine/${medicineId}/lots`);
      const data = await r.json();
      setMedicineLots(prev => ({ ...prev, [medicineId]: data }));
    } catch (e) { console.error("Error fetching lots", e); }
  };

  const updateItem = (id: number, field: string, value: any) => {
    setItems(items.map(item => {
      if(item.id === id) {
        let updated = { ...item, [field]: value };
        if(field === 'productName') {
           const match = medicinesList.find(m => `${m.ProductName} (${m.GenericName}) - ${m.CategoryName}` === value);
           if(match) {
             updated.medicineId = match.MedicineID;
             updated.unitId = match.UnitID;
             updated.unit = match.UnitName;
             fetchLots(match.MedicineID);
           }
        }
        if(field === 'lotNumber' && item.medicineId) {
          const lotMatch = (medicineLots[item.medicineId] || []).find(l => l.LotNumber === value);
          if(lotMatch) {
            updated.price = lotMatch.Price;
            updated.expiryDate = lotMatch.ExpiryDate ? lotMatch.ExpiryDate.split('T')[0] : '';
          }
        }
        return updated;
      }
      return item;
    }));
  };

  const handleSave = async () => {
    if(!header.drNumber || !header.supplierName) return toast.error('DR Number and Supplier are required');
    const validItems = items.filter(i => i.medicineId && i.quantity && i.price);
    if(validItems.length === 0) return toast.error('Please add at least one medicine with quantity and price');

    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/warehouse/receive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...header, items: validItems })
      });
      if(response.ok) {
        toast.success('DR Transaction saved successfully!');
        setHeader({ ...header, drNumber: '', supplierName: '', remarks: '' });
        setItems([emptyItem()]);
        // History will refresh on tab switch or could be re-fetched here
      } else {
        const err = await response.json();
        toast.error(err.message || 'Failed to save transaction');
      }
    } catch(e) { toast.error('Network error occurred'); }
    finally { setSaving(false); }
  };

  const filtered = drs.filter((d: any) => d.drNo.toLowerCase().includes(search.toLowerCase()) || d.medicineName.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-black text-[#1a1a5e]">Delivery Receipt Entry</h1><p className="text-sm text-slate-400 mt-1">Receive new stocks into the warehouse</p></div>
        <div className="flex gap-1 p-1.5 bg-slate-100/80 rounded-2xl">
          {(['form','history'] as const).map(t=>(
            <button key={t} onClick={()=>setTab(t)} className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${tab===t?'bg-white text-[#1a1a5e] shadow-sm':'text-slate-400'}`}>{t==='form'?'New Entry':'History'}</button>
          ))}
        </div>
      </div>

      {tab === 'form' && (<>
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white rounded-[28px] p-8 border border-gray-100 shadow-sm space-y-6">
             <div className="flex items-center gap-3 pb-4 border-b border-slate-50">
               <div className="w-10 h-10 bg-indigo-50 text-indigo-500 rounded-xl flex items-center justify-center"><Truck className="w-5 h-5" /></div>
               <div><h2 className="font-black text-[#1a1a5e]">DR Header Information</h2><p className="text-xs text-slate-400">Essential details for the delivery receipt</p></div>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
               <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">DR Number *</label><input value={header.drNumber} onChange={e=>setHeader({...header, drNumber: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-black border-none focus:ring-2 focus:ring-indigo-200" placeholder="DR-00000" /></div>
               <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Supplier Name *</label><input value={header.supplierName} onChange={e=>setHeader({...header, supplierName: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-indigo-200" placeholder="Supplier Name" /></div>
               <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date Delivered</label><input type="date" value={header.dateDelivered} onChange={e=>setHeader({...header, dateDelivered: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-indigo-200" /></div>
               <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Received By</label><input value={header.receivedBy} onChange={e=>setHeader({...header, receivedBy: e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-indigo-200" placeholder="Name" /></div>
             </div>
          </div>

          <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden flex flex-col min-h-[400px]">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
              <h2 className="font-black text-[#1a1a5e] flex items-center gap-2"><Plus className="w-5 h-5 text-primary" /> Item Entries</h2>
              <button onClick={addItem} className="px-5 py-2.5 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-100 transition-all">Add Another Item</button>
            </div>
            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/70"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest"><th className="px-4 py-3 w-10 text-center">#</th><th className="px-4 py-3 min-w-[250px]">Medicine Name *</th><th className="px-4 py-3 w-28">Qty *</th><th className="px-4 py-3 w-32">Unit Price *</th><th className="px-4 py-3 w-32">Unit</th><th className="px-4 py-3 w-40">Lot / Batch No.</th><th className="px-4 py-3 w-44">Expiry Date *</th><th className="px-4 py-3 w-12 text-center"></th></tr></thead>
                <tbody className="divide-y divide-gray-50">
                  {items.map((item, idx) => (
                    <tr key={item.id} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3 text-center text-xs font-black text-slate-300">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2 items-center">
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input list={`meds-${idx}`} value={item.productName} onChange={e => updateItem(item.id, 'productName', e.target.value)} className="w-full pl-9 pr-3 py-2.5 bg-slate-50 rounded-lg text-sm font-bold border-none focus:ring-2 focus:ring-primary/30" placeholder="Type or Search..." />
                            <datalist id={`meds-${idx}`}>{medicinesList.map((m: any) => <option key={m.MedicineID} value={`${m.ProductName} (${m.GenericName}) - ${m.CategoryName}`} />)}</datalist>
                          </div>
                          <button onClick={() => { setActiveRowId(item.id); setIsModalOpen(true); }} className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors shadow-sm" title="Open Medicine List">
                            <Menu className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3"><input type="number" min="1" value={item.quantity} onChange={e => updateItem(item.id, 'quantity', e.target.value)} className="w-full py-2.5 px-3 bg-slate-50 rounded-lg text-sm font-black border-none focus:ring-2 focus:ring-indigo-200 text-center" placeholder="0" /></td>
                      <td className="px-4 py-3"><input type="number" step="0.01" value={item.price} onChange={e => updateItem(item.id, 'price', e.target.value)} className="w-full py-2.5 px-3 bg-slate-50 rounded-lg text-sm font-black border-none focus:ring-2 focus:ring-emerald-200 text-center" placeholder="0.00" /></td>
                      <td className="px-4 py-3"><input value={item.unit} readOnly className="w-full py-2.5 px-3 bg-slate-100/60 rounded-lg text-sm font-bold uppercase border-none text-slate-400 text-center cursor-not-allowed" placeholder="Auto" /></td>
                      <td className="px-4 py-3">
                        <div className="relative">
                          <input list={`lots-${idx}`} value={item.lotNumber} onChange={e => updateItem(item.id, 'lotNumber', e.target.value)} className="w-full py-2.5 px-3 bg-slate-50 rounded-lg text-sm font-bold border-none focus:ring-2 focus:ring-indigo-200" placeholder="LN/BN" />
                          <datalist id={`lots-${idx}`}>
                            {(medicineLots[item.medicineId || 0] || []).map((l: any) => (
                              <option key={l.LotNumber} value={l.LotNumber}>{`Qty: ${l.Quantity} - Price: ₱${l.Price}`}</option>
                            ))}
                          </datalist>
                        </div>
                      </td>
                      <td className="px-4 py-3"><input type="date" value={item.expiryDate} onChange={e => updateItem(item.id, 'expiryDate', e.target.value)} className="w-full py-2.5 px-3 bg-slate-50 rounded-lg text-sm font-bold border-none focus:ring-2 focus:ring-indigo-200" /></td>
                      <td className="px-4 py-3 text-center"><button onClick={() => removeItem(item.id)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bg-slate-50 p-4 border-t border-gray-100 flex items-center justify-end gap-6 text-sm">
               <div className="flex gap-2 items-center"><span className="text-slate-400 font-bold">Total Items:</span> <span className="font-black text-[#1a1a5e] text-lg">{items.filter((i:any)=>i.productName).length}</span></div>
               <div className="flex gap-2 items-center"><span className="text-slate-400 font-bold">Grand Total:</span> <span className="font-black text-indigo-600 text-lg">₱ {items.reduce((a: number, i: any) => a + (Number(i.quantity) * Number(i.price) || 0), 0).toLocaleString(undefined, {minimumFractionDigits:2})}</span></div>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button onClick={handleSave} disabled={saving} className="px-10 py-4 bg-primary text-white rounded-2xl font-black shadow-xl shadow-teal-200 hover:bg-teal-600 transition-all transform hover:-translate-y-1 flex items-center gap-3 disabled:opacity-70 text-lg">
              {saving ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
              {saving ? 'Saving Transaction...' : 'Save DR Transaction'}
            </button>
          </div>
        </div>
      </>)}

      {tab === 'history' && (
        <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-300">
          <div className="p-6 border-b border-slate-50 flex gap-4 bg-slate-50/30">
            <div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input placeholder="Search DR or medicine..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-white rounded-xl text-sm border-none shadow-sm focus:ring-2 focus:ring-indigo-200" /></div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/70"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-4">DR No.</th><th className="px-6 py-4">Medicine</th><th className="px-6 py-4 text-right">Qty</th><th className="px-6 py-4">Unit</th><th className="px-6 py-4">Date Received</th><th className="px-6 py-4">Expiry</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {[...filtered].reverse().map((d: any) => (
                  <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 text-xs font-black text-[#1a1a5e]">{d.drNo}</td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-700">{d.medicineName}</td>
                    <td className="px-6 py-4 text-right text-sm font-black text-primary">+{d.quantity}</td>
                    <td className="px-6 py-4 text-xs text-slate-400 uppercase">{d.unit}</td>
                    <td className="px-6 py-4 text-xs text-slate-500">{d.dateReceived}</td>
                    <td className="px-6 py-4 text-xs text-slate-500">{d.expiryDate || '—'}</td>
                  </tr>
                ))}
                {filtered.length === 0 && <tr><td colSpan={6} className="px-6 py-16 text-center text-slate-400 text-sm font-bold">No delivery receipts found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}


      {/* Medicine Selection Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="text-xl font-black text-[#1a1a5e]">Select Medicine</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Choose from your medicine registry</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-6 border-b border-slate-50">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input autoFocus placeholder="Search by name, generic, or category..." value={modalSearch} onChange={e => setModalSearch(e.target.value)} className="w-full pl-12 pr-4 py-4 bg-slate-100/50 rounded-2xl text-sm font-bold border-none focus:ring-2 focus:ring-indigo-200 transition-all" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              <div className="grid grid-cols-1 gap-2">
                {medicinesList.filter(m => m.ProductName.toLowerCase().includes(modalSearch.toLowerCase()) || m.GenericName.toLowerCase().includes(modalSearch.toLowerCase()) || m.CategoryName.toLowerCase().includes(modalSearch.toLowerCase())).map((m: any) => (
                  <button key={m.MedicineID} onClick={() => { if(activeRowId !== null) { updateItem(activeRowId, 'productName', `${m.ProductName} (${m.GenericName}) - ${m.CategoryName}`); setIsModalOpen(false); setModalSearch(''); } }} className="flex items-center justify-between p-4 rounded-2xl hover:bg-indigo-50 group transition-all text-left border border-transparent hover:border-indigo-100">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center group-hover:bg-white group-hover:text-indigo-600 transition-colors font-black text-xs">{m.ProductName.charAt(0)}</div>
                      <div><div className="font-black text-[#1a1a5e] group-hover:text-indigo-700 transition-colors">{m.ProductName}</div><div className="text-xs text-slate-400 font-bold">{m.GenericName} • <span className="text-indigo-400">{m.CategoryName}</span></div></div>
                    </div>
                    <div className="flex items-center gap-3"><div className="text-right mr-4"><div className="text-[10px] font-black text-slate-300 uppercase tracking-widest">In Stock</div><div className="text-sm font-black text-slate-600">{m.TotalStock} {m.UnitName}</div></div><ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-400 transition-colors" /></div>
                  </button>
                ))}
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center"><span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total: {medicinesList.length} Medicines</span><button onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 bg-white text-slate-600 rounded-xl text-xs font-black uppercase tracking-widest border border-slate-200 hover:bg-slate-100 transition-all">Cancel</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
// --- ISSUANCE VIEW -------------------------------------------------------------
function IssuanceView({ medicines, setMedicines, issuances, setIssuances }: { medicines:Medicine[], setMedicines:(m:Medicine[])=>void, issuances:Issuance[], setIssuances:(i:Issuance[])=>void }) {
  const blankForm = { refNo:'', medicineName:'', quantity:0, destination:'', requestor:'', dateIssued:new Date().toISOString().split('T')[0], remarks:'' };
  const [form, setForm] = useState(blankForm);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'form'|'history'>('form');

  const handleIssue = () => {
    if (!form.refNo||!form.medicineName||form.quantity<=0||!form.destination) return toast.error('Reference No., Medicine, Quantity, and Destination are required');
    const med = medicines.find(m=>m.name===form.medicineName);
    if (!med) return toast.error('Medicine not found');
    if (med.currentStock < form.quantity) return toast.error(`Insufficient stock! Available: ${med.currentStock}`);
    const newIss: Issuance = { ...form, id:'I'+Date.now() };
    setIssuances([...issuances, newIss]);
    setMedicines(medicines.map(m=>m.name===form.medicineName?{...m,currentStock:m.currentStock-form.quantity}:m));
    toast.success('Stock issued successfully!');
    setForm({...blankForm, dateIssued:new Date().toISOString().split('T')[0]});
  };

  const filtered = issuances.filter(i=>i.medicineName.toLowerCase().includes(search.toLowerCase())||i.refNo.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-black text-[#1a1a5e]">Stock Issuance</h1><p className="text-sm text-slate-400 mt-1">Distribute stocks to departments and facilities</p></div>
        <div className="flex gap-1 p-1.5 bg-slate-100/80 rounded-2xl">
          {(['form','history'] as const).map(t=>(
            <button key={t} onClick={()=>setTab(t)} className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${tab===t?'bg-white text-[#1a1a5e] shadow-sm':'text-slate-400'}`}>
              {t==='form'?'New Issuance':'History'}
            </button>
          ))}
        </div>
      </div>

      {tab==='form'&&(<>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
          <div className="lg:col-span-2 bg-white rounded-[28px] p-8 border border-gray-100 shadow-sm space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-50">
              <div className="w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center"><ArrowUpRight className="w-5 h-5" /></div>
              <div><h2 className="font-black text-[#1a1a5e]">Issuance Details</h2><p className="text-xs text-slate-400">All fields marked * are required</p></div>
            </div>
            <div className="grid grid-cols-2 gap-5">
              <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reference No. *</label><div className="relative"><Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input value={form.refNo} onChange={e=>setForm({...form,refNo:e.target.value})} placeholder="IS-2026-001" className="w-full pl-10 pr-4 py-3.5 bg-slate-50 rounded-2xl text-sm font-black border-none focus:ring-2 focus:ring-orange-200" /></div></div>
              <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Destination *</label>
                <select value={form.destination} onChange={e=>setForm({...form,destination:e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-orange-200">
                  <option value="">Select Destination</option>{DESTINATIONS.map(d=><option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="col-span-2 space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Medicine *</label>
                <select value={form.medicineId || ''} onChange={e=>{
                  const m = medicines.find(x=>x.id===Number(e.target.value));
                  if(m) setForm({...form, medicineId: m.id, medicineName: m.name});
                }} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-orange-200">
                  <option value="">Select Medicine</option>
                  {medicines.filter(m=>m.currentStock>0).map(m=><option key={m.id} value={m.id}>{m.name} (Stock: {m.currentStock})</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Quantity to Issue *</label><input type="number" value={form.quantity||''} onChange={e=>setForm({...form,quantity:+e.target.value})} placeholder="0" className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-black border-none focus:ring-2 focus:ring-orange-200" /></div>
              <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Requestor</label><div className="relative"><User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input value={form.requestor} onChange={e=>setForm({...form,requestor:e.target.value})} placeholder="Name of requestor" className="w-full pl-10 pr-4 py-3.5 bg-slate-50 rounded-2xl text-sm font-bold border-none focus:ring-2 focus:ring-orange-200" /></div></div>
              <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date Issued</label><input type="date" value={form.dateIssued} onChange={e=>setForm({...form,dateIssued:e.target.value})} className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-orange-200" /></div>
              <div className="col-span-2 space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Remarks</label><textarea value={form.remarks} onChange={e=>setForm({...form,remarks:e.target.value})} rows={2} placeholder="Optional notes..." className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-medium border-none focus:ring-2 focus:ring-orange-200 resize-none" /></div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={()=>setForm({...blankForm,dateIssued:new Date().toISOString().split('T')[0]})} className="px-8 py-4 border-2 border-slate-100 text-slate-500 rounded-2xl font-bold hover:bg-slate-50 transition-all">Clear</button>
              <button onClick={handleIssue} className="flex-1 py-4 bg-orange-500 text-white rounded-2xl font-black shadow-xl shadow-orange-200 hover:bg-orange-600 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2"><ArrowUpRight className="w-5 h-5" /> Issue Stock</button>
            </div>
          </div>
          <div className="bg-white rounded-[28px] p-6 border border-gray-100 shadow-sm space-y-5">
            <h3 className="font-black text-[#1a1a5e] flex items-center gap-2"><Bell className="w-4 h-4 text-amber-500" /> Stock Preview</h3>
            {form.medicineName?(()=>{
              const m = medicines.find(x=>x.name===form.medicineName);
              if(!m) return null;
              const newStock = m.currentStock - (form.quantity||0);
              return (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-2xl"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Medicine</p><p className="font-black text-[#1a1a5e]">{m.name}</p></div>
                  <div className="p-4 bg-slate-50 rounded-2xl"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Current Stock</p><p className="text-2xl font-black text-[#1a1a5e]">{m.currentStock.toLocaleString()}</p></div>
                  <div className={`p-4 rounded-2xl border ${newStock>=0?'bg-orange-50 border-orange-100':'bg-red-50 border-red-200'}`}><p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${newStock>=0?'text-orange-500':'text-red-500'}`}>Stock After Issuance</p><p className={`text-2xl font-black ${newStock>=0?'text-orange-700':'text-red-700'}`}>{newStock.toLocaleString()}</p></div>
                  {newStock<0&&<p className="text-xs font-bold text-red-500 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Insufficient stock!</p>}
                </div>
              );
            })():<div className="flex flex-col items-center justify-center py-16 text-slate-300"><Package className="w-12 h-12 mb-3" /><p className="text-sm font-bold">Select a medicine to preview stock</p></div>}
          </div>
        </div>
      </>)}
      {tab==='history'&&(
        <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-300">
          <div className="p-6 border-b border-slate-50 flex gap-4">
            <div className="relative flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input placeholder="Search issuance..." value={search} onChange={e=>setSearch(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-slate-50 rounded-xl text-sm border-none focus:ring-2 focus:ring-orange-200" /></div>
            <button className="flex items-center gap-2 px-5 py-3 border border-gray-200 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50"><Printer className="w-4 h-4" /> Print</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/70"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-4">Ref No.</th><th className="px-6 py-4">Medicine</th><th className="px-6 py-4 text-right">Qty</th>
                <th className="px-6 py-4">Destination</th><th className="px-6 py-4">Requestor</th><th className="px-6 py-4">Date Issued</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {[...filtered].reverse().map(i=>(
                  <tr key={i.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 text-xs font-black text-[#1a1a5e]">{i.refNo}</td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-700">{i.medicineName}</td>
                    <td className="px-6 py-4 text-right text-sm font-black text-orange-500">-{i.quantity}</td>
                    <td className="px-6 py-4 text-xs text-slate-600">{i.destination}</td>
                    <td className="px-6 py-4 text-xs text-slate-500">{i.requestor}</td>
                    <td className="px-6 py-4 text-xs text-slate-500">{i.dateIssued}</td>
                  </tr>
                ))}
                {filtered.length===0&&<tr><td colSpan={6} className="px-6 py-16 text-center text-slate-400 text-sm">No issuance records found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>
  );
}

// --- REPORTS VIEW ---------------------------------------------------------------
function ReportsView({ medicines, drs, issuances }: { medicines:Medicine[], drs:DREntry[], issuances:Issuance[] }) {
  const [repType, setRepType] = useState<'inventory'|'receiving'|'issuance'|'movement'>('inventory');
  const [searchRep, setSearchRep] = useState('');

  const filteredMeds = medicines.filter(m=>m.name.toLowerCase().includes(searchRep.toLowerCase()));
  const stockMovement = medicines.map(m=>({
    name: m.name.length>15?m.name.substring(0,15)+'...':m.name,
    received: drs.filter(d=>d.medicineName===m.name).reduce((a,d)=>a+d.quantity,0),
    issued: issuances.filter(i=>i.medicineName===m.name).reduce((a,i)=>a+i.quantity,0),
  }));

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-black text-[#1a1a5e]">Reports</h1><p className="text-sm text-slate-400 mt-1">View and export warehouse records</p></div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50"><Printer className="w-4 h-4" /> Print</button>
          <button className="flex items-center gap-2 px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50"><Download className="w-4 h-4" /> Export CSV</button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {([['inventory','Inventory Log'],['receiving','Delivery Receipts'],['issuance','Issuance Records'],['movement','Stock Movement']] as const).map(([key,label])=>(
          <button key={key} onClick={()=>setRepType(key)} className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${repType===key?'bg-[#1a1a5e] text-white shadow-md':'bg-white text-slate-400 border border-gray-200 hover:bg-slate-50'}`}>{label}</button>
        ))}
      </div>

      {repType==='inventory'&&(
        <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input placeholder="Search medicine..." value={searchRep} onChange={e=>setSearchRep(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-white rounded-xl text-sm border border-gray-200 focus:ring-2 focus:ring-teal-200" /></div>
      )}

      {repType==='movement'&&(
        <div className="bg-white rounded-[28px] p-6 border border-gray-100 shadow-sm">
          <h3 className="text-base font-black text-[#1a1a5e] mb-4">Stock Movement Overview</h3>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockMovement.slice(0,8)} margin={{top:0,right:0,left:-10,bottom:60}}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize:9,fontWeight:700,fill:'#94a3b8'}} angle={-30} textAnchor="end" />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize:10,fontWeight:700,fill:'#94a3b8'}} />
                <Tooltip contentStyle={{borderRadius:'12px',border:'none',boxShadow:'0 4px 20px rgba(0,0,0,0.08)'}} />
                <Bar dataKey="received" fill="#2dd4bf" radius={[4,4,0,0]} barSize={12} name="Received" />
                <Bar dataKey="issued" fill="#fb923c" radius={[4,4,0,0]} barSize={12} name="Issued" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-[#1a1a5e] text-white flex items-center justify-between">
          <h3 className="font-black text-sm uppercase tracking-widest">{repType==='inventory'?'Inventory Log Sheet':repType==='receiving'?'Delivery Receipt Report':repType==='issuance'?'Issuance Report':'Monthly Stock Movement'}</h3>
          <span className="text-xs font-bold text-white/60">As of {new Date().toLocaleDateString()}</span>
        </div>
        <div className="overflow-x-auto">
          {repType==='inventory'&&(
            <table className="w-full text-left"><thead className="bg-slate-50/70"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <th className="px-5 py-4">SN</th><th className="px-5 py-4">Medicine Name</th><th className="px-5 py-4">Category</th><th className="px-5 py-4">Unit</th>
              <th className="px-5 py-4 text-right">Stock</th><th className="px-5 py-4 text-right">Reorder Lvl</th><th className="px-5 py-4">Status</th>
            </tr></thead><tbody className="divide-y divide-slate-50">
              {filteredMeds.map((m,i)=>{ const st=stockStatus(m); return(<tr key={m.id} className="hover:bg-slate-50/50">
                <td className="px-5 py-4 text-xs text-slate-400">{i+1}</td><td className="px-5 py-4 text-sm font-bold text-[#1a1a5e]">{m.name}</td>
                <td className="px-5 py-4 text-xs text-slate-500">{m.category}</td><td className="px-5 py-4 text-xs text-slate-500 uppercase">{m.unit}</td>
                <td className="px-5 py-4 text-right font-black text-[#1a1a5e]">{m.currentStock.toLocaleString()}</td>
                <td className="px-5 py-4 text-right text-xs text-slate-400">{m.reorderLevel}</td>
                <td className="px-5 py-4"><span className={"px-2.5 py-1 rounded-full text-[9px] font-black uppercase "+st.cls}>{st.label}</span></td>
              </tr>); })}
            </tbody></table>
          )}
          {repType==='receiving'&&(
            <table className="w-full text-left"><thead className="bg-slate-50/70"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <th className="px-5 py-4">DR No.</th><th className="px-5 py-4">Supplier</th><th className="px-5 py-4">Medicine</th><th className="px-5 py-4 text-right">Qty</th><th className="px-5 py-4">Unit</th><th className="px-5 py-4">Date</th><th className="px-5 py-4">Remarks</th>
            </tr></thead><tbody className="divide-y divide-slate-50">
              {drs.map(d=><tr key={d.id} className="hover:bg-slate-50/50"><td className="px-5 py-4 text-xs font-black text-[#1a1a5e]">{d.drNo}</td><td className="px-5 py-4 text-xs">{d.supplier}</td><td className="px-5 py-4 text-xs font-bold">{d.medicineName}</td><td className="px-5 py-4 text-right text-sm font-black text-primary">+{d.quantity}</td><td className="px-5 py-4 text-xs uppercase">{d.unit}</td><td className="px-5 py-4 text-xs">{d.dateReceived}</td><td className="px-5 py-4 text-xs text-slate-400 italic">{d.remarks||'\u2014'}</td></tr>)}
            </tbody></table>
          )}
          {repType==='issuance'&&(
            <table className="w-full text-left"><thead className="bg-slate-50/70"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <th className="px-5 py-4">Ref No.</th><th className="px-5 py-4">Medicine</th><th className="px-5 py-4 text-right">Qty</th><th className="px-5 py-4">Destination</th><th className="px-5 py-4">Requestor</th><th className="px-5 py-4">Date</th>
            </tr></thead><tbody className="divide-y divide-slate-50">
              {issuances.map(i=><tr key={i.id} className="hover:bg-slate-50/50"><td className="px-5 py-4 text-xs font-black text-[#1a1a5e]">{i.refNo}</td><td className="px-5 py-4 text-xs font-bold">{i.medicineName}</td><td className="px-5 py-4 text-right text-sm font-black text-orange-500">-{i.quantity}</td><td className="px-5 py-4 text-xs">{i.destination}</td><td className="px-5 py-4 text-xs">{i.requestor}</td><td className="px-5 py-4 text-xs">{i.dateIssued}</td></tr>)}
            </tbody></table>
          )}
          {repType==='movement'&&(
            <table className="w-full text-left"><thead className="bg-slate-50/70"><tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <th className="px-5 py-4">Medicine</th><th className="px-5 py-4 text-right">Total Received</th><th className="px-5 py-4 text-right">Total Issued</th><th className="px-5 py-4 text-right">Net</th><th className="px-5 py-4 text-right">Current Stock</th><th className="px-5 py-4">Unit</th>
            </tr></thead><tbody className="divide-y divide-slate-50">
              {medicines.map(m=>{ const rec=drs.filter(d=>d.medicineName===m.name).reduce((a,d)=>a+d.quantity,0); const iss=issuances.filter(i=>i.medicineName===m.name).reduce((a,i)=>a+i.quantity,0); return(<tr key={m.id} className="hover:bg-slate-50/50"><td className="px-5 py-4 text-sm font-bold text-[#1a1a5e]">{m.name}</td><td className="px-5 py-4 text-right text-sm font-black text-primary">+{rec}</td><td className="px-5 py-4 text-right text-sm font-black text-orange-500">-{iss}</td><td className={`px-5 py-4 text-right text-sm font-black ${rec-iss>=0?'text-primary':'text-red-500'}`}>{rec-iss}</td><td className="px-5 py-4 text-right font-black text-[#1a1a5e]">{m.currentStock.toLocaleString()}</td><td className="px-5 py-4 text-xs uppercase text-slate-400">{m.unit}</td></tr>); })}
            </tbody></table>
          )}
        </div>
      </div>
    </div>
  );
}

// --- SETTINGS VIEW -------------------------------------------------------------
function SettingsView() {
  const [form, setForm] = useState({ fullName:'Warehouse Staff', username:'warehouse1', email:'warehouse@chd.gov.ph', currentPw:'', newPw:'', confirmPw:'' });
  const handleSaveProfile = () => { toast.success('Profile updated successfully'); };
  const handleChangePw = () => {
    if (!form.currentPw) return toast.error('Current password is required');
    if (form.newPw !== form.confirmPw) return toast.error('New passwords do not match');
    if (form.newPw.length < 6) return toast.error('Password must be at least 6 characters');
    toast.success('Password changed successfully');
    setForm(f=>({...f,currentPw:'',newPw:'',confirmPw:''}));
  };
  return (
    <div className="p-8 space-y-6">
      <div><h1 className="text-3xl font-black text-[#1a1a5e]">Settings</h1><p className="text-sm text-slate-400 mt-1">Manage your account and preferences</p></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-[28px] p-8 border border-gray-100 shadow-sm space-y-6">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-50">
            <div className="w-14 h-14 bg-[#1a1a5e] rounded-2xl flex items-center justify-center text-white font-black text-xl">WH</div>
            <div><h2 className="text-lg font-black text-[#1a1a5e]">User Profile</h2><span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-[10px] font-black uppercase border border-primary/20 flex items-center gap-1.5 mt-1 w-fit"><ShieldCheck className="w-3 h-3" /> Warehouse Staff</span></div>
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Full Name</label><div className="relative"><User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} className="w-full pl-10 pr-4 py-3.5 bg-slate-50 rounded-2xl text-sm font-bold border-none focus:ring-2 focus:ring-teal-200" /></div></div>
            <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Username</label><div className="relative"><User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input value={form.username} onChange={e=>setForm({...form,username:e.target.value})} className="w-full pl-10 pr-4 py-3.5 bg-slate-50 rounded-2xl text-sm font-bold border-none focus:ring-2 focus:ring-teal-200" /></div></div>
            <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email</label><div className="relative"><FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="w-full pl-10 pr-4 py-3.5 bg-slate-50 rounded-2xl text-sm font-bold border-none focus:ring-2 focus:ring-teal-200" /></div></div>
          </div>
          <button onClick={handleSaveProfile} className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-lg hover:bg-teal-600 transition-all flex items-center justify-center gap-2"><Save className="w-4 h-4" /> Save Profile</button>
        </div>
        <div className="bg-white rounded-[28px] p-8 border border-gray-100 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-50"><div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center"><Lock className="w-5 h-5" /></div><div><h2 className="text-lg font-black text-[#1a1a5e]">Change Password</h2><p className="text-xs text-slate-400">Use a strong, unique password</p></div></div>
          <div className="space-y-4">
            <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Current Password</label><input type="password" value={form.currentPw} onChange={e=>setForm({...form,currentPw:e.target.value})} placeholder="••••••••" className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-teal-200" /></div>
            <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">New Password</label><input type="password" value={form.newPw} onChange={e=>setForm({...form,newPw:e.target.value})} placeholder="••••••••" className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-teal-200" /></div>
            <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Confirm New Password</label><input type="password" value={form.confirmPw} onChange={e=>setForm({...form,confirmPw:e.target.value})} placeholder="••••••••" className="w-full bg-slate-50 rounded-2xl py-3.5 px-5 text-sm font-bold border-none focus:ring-2 focus:ring-teal-200" /></div>
          </div>
          <button onClick={handleChangePw} className="w-full py-4 bg-[#1a1a5e] text-white rounded-2xl font-black shadow-lg hover:bg-[#1a3a5e] transition-all flex items-center justify-center gap-2"><Lock className="w-4 h-4" /> Update Password</button>
        </div>
        <div className="lg:col-span-2 bg-white rounded-[28px] p-8 border border-gray-100 shadow-sm">
          <h2 className="text-lg font-black text-[#1a1a5e] mb-6 flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-primary" /> Access Control</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[['Receiving Stocks','bg-primary/10 text-primary border-primary/20','?'],['Medicine Registry','bg-primary/10 text-primary border-primary/20','?'],['Stock Issuance','bg-primary/10 text-primary border-primary/20','?'],['Reports & Logs','bg-primary/10 text-primary border-primary/20','?'],['POS Terminal','bg-red-50 text-red-600 border-red-100','??'],['Pharmacy Stock','bg-red-50 text-red-600 border-red-100','??'],['Sales Records','bg-red-50 text-red-600 border-red-100','??'],['Admin Panel','bg-red-50 text-red-600 border-red-100','??']].map(([label,cls,icon])=>(
              <div key={label} className={`p-4 rounded-2xl border ${cls} flex items-center gap-3`}>
                <span className="text-lg">{icon}</span>
                <span className="text-xs font-black uppercase">{label}</span>
              </div>
            ))}
          </div>
        </div>
    </div>
    </div>
  );
}

// --- RESTOCK REQUESTS VIEW ------------------------------------------------------
function RestockRequestsView({ stockRequests, onRefresh, onApproveClick }: { stockRequests:StockRequest[], onRefresh:()=>void, onApproveClick:(req:StockRequest)=>void }) {
  return (
    <div className="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-[#1a1a5e] tracking-tight">Pharmacy Restock Requests</h1>
          <p className="text-sm text-slate-400 font-medium mt-1">Review and manage pending requests from the pharmacy department</p>
        </div>
        <button onClick={onRefresh} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-[#1a1a5e] rounded-xl text-sm font-bold shadow-sm hover:bg-gray-50 transition-all">
          <RefreshCw className="w-4 h-4" /> Refresh Data
        </button>
      </div>

      <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/70 border-b border-slate-100">
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-5">Req ID</th>
                <th className="px-6 py-5">Date</th>
                <th className="px-6 py-5">Requester</th>
                <th className="px-6 py-5">Item Name</th>
                <th className="px-6 py-5 text-center">Quantity</th>
                <th className="px-6 py-5">Priority</th>
                <th className="px-6 py-5">Status</th>
                <th className="px-6 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {stockRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <FileText className="w-12 h-12 text-slate-200" />
                      <p className="text-sm font-bold text-slate-400">No pending restock requests found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                stockRequests.map((req) => (
                  <tr key={req.RequestID} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-5 text-xs font-black text-slate-400">#{req.RequestID}</td>
                    <td className="px-6 py-5 text-xs text-slate-500">{new Date(req.RequestDate).toLocaleDateString()}</td>
                    <td className="px-6 py-5 text-sm font-bold text-[#1a1a5e]">{req.RequesterName}</td>
                    <td className="px-6 py-5 text-sm font-bold text-[#1a1a5e]">{req.ItemName}</td>
                    <td className="px-6 py-5 text-center font-black text-primary">{req.QuantityRequested}</td>
                    <td className="px-6 py-5">
                      <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase ${
                        req.Priority === 'High' ? 'bg-red-100 text-red-600' : 
                        req.Priority === 'Medium' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {req.Priority}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-full text-[9px] font-black uppercase border border-amber-100">
                        {req.Status}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => {
                             const remark = prompt("Rejection remarks:");
                             fetch(`${API_URL}/api/stock-request/${req.RequestID}/status`, {
                               method: 'PATCH',
                               headers: { 'Content-Type': 'application/json' },
                               body: JSON.stringify({ status: 'Rejected', remarks: remark })
                             }).then(() => { toast.error("Request Rejected"); onRefresh(); });
                          }}
                          className="p-2 bg-white border border-red-100 text-red-500 rounded-xl hover:bg-red-50 transition-all shadow-sm"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => onApproveClick(req)}
                          className="p-2 bg-primary text-white rounded-xl hover:bg-teal-600 transition-all shadow-md shadow-primary/20"
                        >
                          <ShieldCheck className="w-4 h-4" />
                        </button>
                      </div>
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

// --- LOT SELECTION MODAL ------------------------------------------------------
function LotSelectionModal({ request, onClose, onApproved }: { request:StockRequest, onClose:()=>void, onApproved:()=>void }) {
  const [lots, setLots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [allocations, setAllocations] = useState<Record<string, string>>({}); // Use string for input flexibility
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/warehouse/medicine/${request.MedicineID}/lots`)
      .then(res => res.json())
      .then(data => { 
        setLots(data); 
        setLoading(false);
        // Auto-allocate (FIFO)
        let remaining = request.QuantityRequested;
        const initialAlloc: Record<string, string> = {};
        for (const lot of data) {
          if (remaining <= 0) break;
          const take = Math.min(remaining, lot.Quantity);
          initialAlloc[lot.LotNumber] = take.toString();
          remaining -= take;
        }
        setAllocations(initialAlloc);
      })
      .catch(() => setLoading(false));
  }, [request.MedicineID, request.QuantityRequested]);

  const totalAllocated = Object.values(allocations).reduce((sum, val) => sum + (parseInt(val) || 0), 0);
  const totalAvailable = lots.reduce((sum, lot) => sum + lot.Quantity, 0);
  const isComplete = totalAllocated === request.QuantityRequested;

  const handleUpdateAlloc = (lotNo: string, val: string, available: number) => {
    const numVal = parseInt(val) || 0;
    if (numVal > available) return toast.error("Cannot allocate more than available stock");
    setAllocations(prev => ({ ...prev, [lotNo]: val }));
  };

  const handleApprove = async () => {
    if (!isComplete) return;
    setProcessing(true);
    try {
      const formattedAllocations = Object.entries(allocations)
        .filter(([_, qty]) => parseInt(qty) > 0)
        .map(([lot, qty]) => ({ lotNumber: lot, quantity: parseInt(qty) }));

      const res = await fetch(`${API_URL}/api/warehouse/issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          releaseType: 'Pharmacy Request',
          name: request.RequesterName,
          userId: 1,
          items: [{
            medicineId: request.MedicineID,
            productName: request.ItemName,
            quantity: request.QuantityRequested,
            allocations: formattedAllocations
          }]
        })
      });
      
      const data = await res.json();
      if (data.success) {
        await fetch(`${API_URL}/api/stock-request/${request.RequestID}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'Approved' })
        });
        toast.success("Stock allocated and issued successfully");
        onApproved();
      } else {
        toast.error(data.message || "Approval failed");
      }
    } catch (e) {
      toast.error("An error occurred during approval");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <div className="p-8 w-[750px] max-w-full">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-[#1a1a5e]">Multi-Lot Allocation</h2>
              <p className="text-sm text-slate-400 font-medium">Releasing <span className="text-primary font-black">{request.QuantityRequested}</span> units of {request.ItemName}</p>
            </div>
          </div>
          <div className="text-right">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Fulfillment Status</p>
             <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${isComplete ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                {isComplete ? 'Ready to Issue' : `${request.QuantityRequested - totalAllocated} Units Remaining`}
             </span>
          </div>
        </div>

        {totalAvailable < request.QuantityRequested && !loading && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600">
             <AlertTriangle className="w-5 h-5" />
             <p className="text-xs font-black uppercase tracking-tight">Warning: Insufficient Total Warehouse Stock ({totalAvailable} units available)</p>
          </div>
        )}

        <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-hidden mb-8">
           <table className="w-full text-left text-sm">
              <thead className="bg-slate-50">
                 <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-6 py-4">Lot No.</th>
                    <th className="px-6 py-4">Expiry</th>
                    <th className="px-6 py-4 text-center">Available</th>
                    <th className="px-6 py-4 text-right">Unit Price</th>
                    <th className="px-6 py-4 text-center w-32">Allocated Qty</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                 {loading ? (
                    <tr><td colSpan={5} className="py-20 text-center text-slate-400 font-bold">Fetching Lots...</td></tr>
                 ) : lots.length === 0 ? (
                    <tr><td colSpan={5} className="py-20 text-center text-red-400 font-bold">No stocks found in warehouse.</td></tr>
                 ) : lots.map(lot => (
                    <tr key={lot.LotNumber} className={`transition-colors ${parseInt(allocations[lot.LotNumber]||'0') > 0 ? 'bg-indigo-50/30' : ''}`}>
                       <td className="px-6 py-4 font-black text-[#1a1a5e]">{lot.LotNumber}</td>
                       <td className="px-6 py-4 text-xs font-bold text-slate-500">{new Date(lot.ExpiryDate).toLocaleDateString()}</td>
                       <td className="px-6 py-4 text-center font-black text-slate-600">{lot.Quantity}</td>
                       <td className="px-6 py-4 text-right font-black text-emerald-600">₱{lot.Price.toFixed(2)}</td>
                       <td className="px-6 py-4">
                          <input 
                            type="number" 
                            min="0"
                            max={lot.Quantity}
                            value={allocations[lot.LotNumber] || '0'}
                            onChange={e => handleUpdateAlloc(lot.LotNumber, e.target.value, lot.Quantity)}
                            className="w-full bg-white border border-slate-200 rounded-lg py-2 px-2 text-center text-sm font-black focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" 
                          />
                       </td>
                    </tr>
                 ))}
              </tbody>
           </table>
        </div>

        <div className="flex items-center justify-between p-6 bg-slate-50 rounded-[24px]">
           <div className="flex gap-8">
              <div className="space-y-1"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Requested</p><p className="text-xl font-black text-[#1a1a5e]">{request.QuantityRequested}</p></div>
              <div className="space-y-1"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Allocated</p><p className={`text-xl font-black ${isComplete ? 'text-emerald-600' : 'text-amber-500'}`}>{totalAllocated}</p></div>
           </div>
           <div className="flex gap-3">
              <button onClick={onClose} className="px-8 py-4 bg-white text-slate-500 rounded-2xl font-black uppercase tracking-widest text-[10px] border border-slate-200">Cancel</button>
              <button 
                disabled={!isComplete || processing}
                onClick={handleApprove}
                className="px-10 py-4 bg-primary text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-primary/20 hover:bg-teal-600 disabled:opacity-50 disabled:grayscale transition-all flex items-center justify-center gap-2"
              >
                {processing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                Confirm Approval
              </button>
           </div>
        </div>
      </div>
    </Modal>
  );
}

// --- MAIN WAREHOUSE SCREEN -----------------------------------------------------
const NAV_ITEMS = [
  { id:'dashboard', label:'Dashboard', icon:LayoutDashboard },
  { id:'medicines', label:'Medicines', icon:Pill },
  { id:'requests', label:'Restock Requests', icon:FileText },
  { id:'receiving', label:'Delivery Receipt Entry', icon:Truck },
  { id:'issuance', label:'Stock Issuance', icon:ArrowUpRight },
  { id:'reports', label:'Reports', icon:BarChart3 },
  { id:'settings', label:'Settings', icon:Settings },
];

export function WarehouseScreen({ onLogout }: { onLogout?: () => void }) {
  const [page, setPage] = useState('dashboard');
  const [medicines, setMedicines] = useState<Medicine[]>(INIT_MEDS);
  const [drs, setDrs] = useState<DREntry[]>(INIT_DRS);
  const [issuances, setIssuances] = useState<Issuance[]>(INIT_ISS);
  const [stockRequests, setStockRequests] = useState<StockRequest[]>([]);
  const [collapsed, setCollapsed] = useState(window.innerWidth < 768);
  const [selectedReq, setSelectedReq] = useState<StockRequest | null>(null);

  const fetchStockRequests = async () => {
    try {
      // Using 127.0.0.1 to avoid localhost resolution issues
      const res = await fetch(`${API_URL}/api/warehouse/pending-requests`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      if (Array.isArray(data)) {
        setStockRequests(data);
        console.log('Stock requests updated:', data.length);
      }
    } catch (e) { 
      console.error('Error fetching stock requests:', e);
      // Fallback if 127.0.0.1 fails, try localhost
      try {
        const res = await fetch(`${API_URL}/api/warehouse/pending-requests`);
        const data = await res.json();
        if (Array.isArray(data)) setStockRequests(data);
      } catch(e2) {}
    }
  };
  
  useEffect(() => {
    fetchStockRequests();
    const handleResize = () => { if(window.innerWidth < 768) setCollapsed(true); else setCollapsed(false); };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden relative">
      {/* Mobile Overlay */}
      <div className={`md:hidden fixed inset-0 bg-black/50 z-40 transition-opacity ${collapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}`} onClick={() => setCollapsed(true)} />
      
      {/* Sidebar */}
      <div className={`${collapsed ? '-translate-x-full md:translate-x-0 md:w-20' : 'translate-x-0 w-72'} h-full bg-[#1a1a5e] flex flex-col transition-all duration-300 shrink-0 absolute md:relative z-50`}>
        <div className="p-5 flex items-center gap-3 border-b border-white/10">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shrink-0 overflow-hidden"><img src="/pharmaease_new_logo.png" alt="e-MEDICS Logo" className="w-8 h-8 object-contain" /></div>
          {!collapsed&&<div><p className="font-black text-white text-sm leading-tight">e-MEDICS</p><p className="text-[10px] font-bold text-primary/80 tracking-widest uppercase">Warehouse</p></div>}
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto mt-2">
          {NAV_ITEMS.map(item=>(
            <button key={item.id} onClick={()=>setPage(item.id)} title={collapsed?item.label:''} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all text-left ${page===item.id?'bg-primary text-white shadow-lg shadow-primary/30':'text-white/60 hover:bg-white/10 hover:text-white'}`}>
              <item.icon className={`w-5 h-5 shrink-0 ${page===item.id?'text-white':'text-white/60'}`} />
              {!collapsed&&<span className="text-sm font-bold">{item.label}</span>}
              {!collapsed&&page===item.id&&<ChevronRight className="w-4 h-4 ml-auto" />}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10">
          {!collapsed&&<div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-9 h-9 bg-primary/80/20 rounded-xl flex items-center justify-center text-primary/60 font-black text-sm shrink-0">WH</div>
            <div className="flex-1 min-w-0"><p className="text-sm font-bold text-white truncate">Warehouse Staff</p><p className="text-[10px] text-white/40 truncate">City Health Dept</p></div>
          </div>}
          <div className={`flex gap-2 ${collapsed ? 'flex-col' : 'items-center'}`}>
            <button onClick={() => onLogout ? onLogout() : (window.location.href = '/')} title="Logout" className={`flex-1 flex items-center justify-center p-2.5 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-xl transition-all ${!collapsed ? 'gap-2' : ''}`}>
              <LogOut className="w-5 h-5" />
              {!collapsed && <span className="text-xs font-bold uppercase tracking-widest">Logout</span>}
            </button>
            <button onClick={()=>setCollapsed(!collapsed)} title="Collapse Sidebar" className={`${collapsed ? 'w-full' : 'w-10'} shrink-0 flex items-center justify-center p-2.5 text-white/40 hover:text-white hover:bg-white/10 rounded-xl transition-all`}>
              <ChevronRight className={`w-5 h-5 transition-transform ${collapsed?'':'rotate-180'}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto w-full">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between bg-white p-4 border-b border-gray-100 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setCollapsed(false)} className="p-2 bg-slate-50 rounded-lg text-slate-600 hover:bg-slate-100">
              <Menu className="w-6 h-6" />
            </button>
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center overflow-hidden shrink-0">
              <img src="/pharmaease_new_logo.png" alt="e-MEDICS Logo" className="w-6 h-6 object-contain" />
            </div>
            <div>
              <p className="font-black text-[#1a1a5e] text-sm leading-tight">e-MEDICS</p>
              <p className="text-[10px] font-bold text-primary tracking-widest uppercase">Warehouse</p>
            </div>
          </div>
          <div className="w-8 h-8 bg-primary/80/20 rounded-lg flex items-center justify-center text-primary font-black text-xs shrink-0">WH</div>
        </div>
        {page==='dashboard'&&<DashboardView medicines={medicines} drs={drs} issuances={issuances} stockRequests={stockRequests} onNav={setPage} onRefreshRequests={fetchStockRequests} onApproveClick={setSelectedReq} />}
        {page==='requests'&&<RestockRequestsView stockRequests={stockRequests} onRefresh={fetchStockRequests} onApproveClick={setSelectedReq} />}
        {page==='medicines'&&<MedicinesView medicines={medicines} setMedicines={setMedicines} />}
        {page==='receiving'&&<ReceivingView medicines={medicines} setMedicines={setMedicines} drs={drs} setDrs={setDrs} />}
        {page==='issuance'&&<IssuanceView medicines={medicines} setMedicines={setMedicines} issuances={issuances} setIssuances={setIssuances} />}
        {page==='reports'&&<ReportsView medicines={medicines} drs={drs} issuances={issuances} />}
        {page==='settings'&&<SettingsView />}
      </div>

      {selectedReq && (
        <LotSelectionModal 
          request={selectedReq} 
          onClose={() => setSelectedReq(null)} 
          onApproved={() => {
            setSelectedReq(null);
            fetchStockRequests();
          }}
        />
      )}
    </div>
  );
}

