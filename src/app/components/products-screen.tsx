import { useState, useEffect } from 'react';
import {
  Search, Plus, Trash2, Download, Pill, AlertCircle, ChevronDown,
  Package, Calendar, FlaskConical, Truck, Hash, ShieldCheck, X, CheckCircle2,
  Printer, FileText, User, PlusCircle, MinusCircle, Info
} from 'lucide-react';
import { toast } from 'sonner';

interface PharmacyStockItem {
  id: string;
  productName: string;
  genericName: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  unit: string;
  dateReceived: string;
  supplier: string;
  status: 'In Stock' | 'Low Stock' | 'Critical' | 'Expired';
}

const PHARMACY_INITIAL_STOCKS: PharmacyStockItem[] = [
  {
    id: 'PH-001', productName: 'Amoxicillin 500mg Cap', genericName: 'Amoxicillin',
    batchNumber: 'BTH-2024-001', expiryDate: '2026-12-31', quantity: 450,
    unit: 'Capsule', dateReceived: '2026-01-10', supplier: 'PharmaCo Supply',
    status: 'In Stock',
  },
  {
    id: 'PH-002', productName: 'Paracetamol 500mg Tab', genericName: 'Paracetamol',
    batchNumber: 'BTH-2024-002', expiryDate: '2027-06-30', quantity: 1200,
    unit: 'Tablet', dateReceived: '2026-02-14', supplier: 'MedSource Inc.',
    status: 'In Stock',
  },
  {
    id: 'PH-003', productName: 'Ascorbic Acid Drops', genericName: 'Vitamin C',
    batchNumber: 'BTH-2024-003', expiryDate: '2026-09-15', quantity: 28,
    unit: 'Bottle', dateReceived: '2026-03-01', supplier: 'Health Depot',
    status: 'Low Stock',
  },
  {
    id: 'PH-004', productName: 'Insulin Glargine', genericName: 'Insulin Glargine',
    batchNumber: 'BTH-2024-004', expiryDate: '2026-05-20', quantity: 4,
    unit: 'Vial', dateReceived: '2026-03-15', supplier: 'BioMed Distributors',
    status: 'Critical',
  },
];

interface Medicine {
  MedicineID: number;
  ProductName: string;
  GenericName: string;
  BrandName: string;
  Dosage: string;
  Form: string;
  Description: string;
  UnitID: number;
  UnitName: string;
  CategoryID: number;
  CategoryName: string;
}

interface StockRequestItem {
  id: string;
  medicineId: string;
  quantity: number;
  unitId: string;
}

import { API_URL } from '../api-config';

export function ProductsScreen({ role = 'pharmacy', userId }: { role?: string, userId?: number | null }) {
  
  const isPharmacyRole = role === 'pharmacy';
  const [pharmacyStocks, setPharmacyStocks] = useState<PharmacyStockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const fetchPharmacyStocks = async () => {
    try {
      const res = await fetch(`${API_URL}/api/pharmacy/inventory-full`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } });
      const data = await res.json();
      
      const today = new Date();
      const enriched = data.map((item: any) => {
        const expDate = new Date(item.expiryDate);
        let status: 'In Stock' | 'Low Stock' | 'Critical' | 'Expired' = 'In Stock';
        
        if (expDate < today) status = 'Expired';
        else if (item.quantity <= 5) status = 'Critical';
        else if (item.quantity <= 20) status = 'Low Stock';
        
        return {
          ...item,
          expiryDate: new Date(item.expiryDate).toISOString().split('T')[0],
          status
        };
      });
      
      setPharmacyStocks(enriched);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacyStocks();
  }, []);
  
  // Restock Request State
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [requestItems, setRequestItems] = useState<StockRequestItem[]>([{ id: '1', medicineId: '', quantity: 0, unitId: '' }]);
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastRequestId, setLastRequestId] = useState<number | null>(null);

  useEffect(() => {
    if (showRestockModal) {
      fetch(`${API_URL}/api/medicines`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } })
        .then(res => res.json())
        .then(setMedicines)
        .catch(e => console.error(e));
    }
  }, [showRestockModal]);

  const addRequestRow = () => setRequestItems([...requestItems, { id: Math.random().toString(), medicineId: '', quantity: 0, unitId: '' }]);
  const removeRequestRow = (id: string) => setRequestItems(requestItems.filter(i => i.id !== id));
  const updateRequestItem = (id: string, field: string, value: any) => {
    setRequestItems(requestItems.map(i => {
      if (i.id === id) {
        const newItem = { ...i, [field]: value };
        if (field === 'medicineId') {
          const med = medicines.find(m => m.MedicineID.toString() === value);
          if (med) newItem.unitId = med.UnitID.toString();
          else newItem.unitId = '';
        }
        return newItem;
      }
      return i;
    }));
  };

  const handleSaveRequest = async () => {
    if (!userId) { toast.error("User ID not found. Please re-login."); return; }
    if (requestItems.some(i => !i.medicineId || i.quantity <= 0)) { toast.error("Please fill all items and quantities."); return; }
    
    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/stock-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Bypass-Tunnel-Reminder': 'true' },
        body: JSON.stringify({
          userId,
          remarks,
          items: requestItems.map(i => ({ medicineId: parseInt(i.medicineId), quantity: i.quantity, unitId: parseInt(i.unitId) }))
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Restock request submitted successfully!");
        setLastRequestId(data.requestId);
      } else {
        toast.error(data.message || "Failed to submit request.");
      }
    } catch (err) {
      toast.error("Connection error.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = async (requestId?: number | null) => {
    let data;
    try {
      if (requestId) {
        const res = await fetch(`${API_URL}/api/stock-request/${requestId}`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } });
        data = await res.json();
      } else {
        data = {
          RequestID: 0,
          RequestDate: new Date().toISOString(),
          RequesterName: "Pharmacy Staff",
          Status: "DRAFT",
          Remarks: remarks,
          details: requestItems.filter(i => i.medicineId && i.quantity > 0).map(item => {
            const med = medicines.find(m => m.MedicineID.toString() === item.medicineId);
            return {
              ProductName: med?.ProductName || 'Unknown Medicine',
              GenericName: med?.GenericName || '',
              CategoryName: med?.CategoryName || 'General',
              UnitName: med?.UnitName || 'Units',
              QuantityRequested: item.quantity
            };
          })
        };
        
        if (data.details.length === 0) {
          toast.error("Please add at least one item to print a draft.");
          return;
        }
      }
    } catch (err) {
      toast.error("Failed to load request data for printing.");
      return;
    }

    if (!data) return;
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    // Fill table to 25 rows to match the physical form look
    const MAX_ROWS = 25;
    const itemsCount = data.details.length;
    const emptyRowsCount = Math.max(0, MAX_ROWS - itemsCount);
    const emptyRows = Array(emptyRowsCount).fill(null);

    printWindow.document.write(`
      <html>
        <head>
          <title>Requisition and Issue Slip</title>
          <style>
            @page { size: A4; margin: 10mm; }
            body { font-family: 'Helvetica', 'Arial', sans-serif; color: #000; line-height: 1.1; padding: 0; margin: 0; font-size: 9pt; }
            .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 5px; padding: 0 10px; }
            .logo { width: 65px; height: 65px; object-fit: contain; }
            .header-text { text-align: center; flex: 1; }
            .header-text h1 { font-size: 14pt; margin: 0; font-weight: bold; }
            .header-text h2 { font-size: 11pt; margin: 2px 0 0 0; font-weight: bold; text-transform: uppercase; }
            
            .meta-table { width: 100%; border-collapse: collapse; margin-top: 5px; }
            .meta-table td { border: 1px solid black; padding: 4px 8px; font-size: 9pt; }
            
            .main-table { width: 100%; border-collapse: collapse; margin-top: -1px; }
            .main-table th { border: 1px solid black; padding: 4px; text-align: center; font-weight: bold; font-size: 8pt; text-transform: uppercase; }
            .main-table td { border: 1px solid black; padding: 4px; height: 18px; vertical-align: middle; }
            
            .footer-table { width: 100%; border-collapse: collapse; margin-top: -1px; }
            .footer-table td { border: 1px solid black; padding: 4px 8px; font-size: 8pt; }
            .footer-table .label-col { width: 12%; font-weight: bold; }
            .footer-table .sign-col { width: 22%; text-align: center; }
            .footer-table .empty-sign { height: 35px; }
            
            .text-center { text-align: center; }
            .font-bold { font-weight: bold; }
            .uppercase { text-transform: uppercase; }
            
            @media print {
              body { -webkit-print-color-adjust: exact; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <img src="/catbalogan_logo.png" class="logo" />
            <div class="header-text">
              <h1>CITY HEALTH DEPARTMENT</h1>
              <h2>REQUISITION AND ISSUE SLIP</h2>
            </div>
            <img src="/city_health_logo.png" class="logo" />
          </div>

          <table class="meta-table">
            <tr>
              <td style="width: 15%;"><b>RIS NO:</b></td>
              <td style="width: 35%;">${data.RequestID ? `SR-${String(data.RequestID).padStart(5, '0')}` : ''}</td>
              <td style="width: 50%;" colspan="2"></td>
            </tr>
            <tr>
              <td><b>Office:</b></td>
              <td>CITY HEALTH DEPARTMENT (PHARMACY)</td>
              <td colspan="2"></td>
            </tr>
          </table>

          <table class="main-table">
            <thead>
              <tr>
                <th rowspan="2" style="width: 10%;">DATE</th>
                <th rowspan="2" style="width: 10%;">Unit</th>
                <th colspan="2" style="width: 40%;">Requisition</th>
                <th colspan="2" style="width: 15%;">Stock Available</th>
                <th colspan="2" style="width: 25%;">Issue</th>
              </tr>
              <tr>
                <th>Description</th>
                <th>Quantity</th>
                <th>Yes</th>
                <th>No</th>
                <th>Quantity</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              ${data.details.map((item: any) => `
                <tr>
                  <td class="text-center">${new Date(data.RequestDate).toLocaleDateString()}</td>
                  <td class="text-center uppercase">${item.UnitName}</td>
                  <td><b>${item.ProductName}</b>${item.GenericName ? ` - <small>${item.GenericName}</small>` : ''}</td>
                  <td class="text-center font-bold">${item.QuantityRequested}</td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                </tr>
              `).join('')}
              ${emptyRows.map(() => `
                <tr>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <table class="footer-table">
            <tr>
              <td class="label-col">Purpose:</td>
              <td colspan="4" class="font-bold">${data.Remarks || 'MULTIPURPOSE CLINIC'}</td>
            </tr>
            <tr class="text-center font-bold uppercase" style="font-size: 7pt;">
              <td></td>
              <td class="sign-col">Requested by:</td>
              <td class="sign-col">Approved by:</td>
              <td class="sign-col">Issued By:</td>
              <td class="sign-col">Received by:</td>
            </tr>
            <tr>
              <td class="label-col">Signature</td>
              <td class="sign-col empty-sign"></td>
              <td class="sign-col empty-sign"></td>
              <td class="sign-col empty-sign"></td>
              <td class="sign-col empty-sign"></td>
            </tr>
            <tr>
              <td class="label-col">Printed Name</td>
              <td class="sign-col"><b>${data.RequesterName.toUpperCase()}</b></td>
              <td class="sign-col"></td>
              <td class="sign-col"></td>
              <td class="sign-col"></td>
            </tr>
            <tr>
              <td class="label-col">Designation</td>
              <td class="sign-col">Pharmacy Staff</td>
              <td class="sign-col">CHO / MHO</td>
              <td class="sign-col">Warehouse Custodian</td>
              <td class="sign-col">Pharmacy Receiver</td>
            </tr>
            <tr>
              <td class="label-col">Date</td>
              <td class="sign-col">${new Date(data.RequestDate).toLocaleDateString()}</td>
              <td class="sign-col"></td>
              <td class="sign-col"></td>
              <td class="sign-col"></td>
            </tr>
          </table>

          <script>
            window.onload = () => {
              window.print();
              // window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const filtered = pharmacyStocks.filter(item =>
    item.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.genericName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.batchNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const lowStockCount = pharmacyStocks.filter(i => i.status === 'Low Stock' || i.status === 'Critical').length;
  const expiredCount = pharmacyStocks.filter(i => i.status === 'Expired').length;

  return (
    <div className="p-8 space-y-8 bg-[#fdfdfd] min-h-full">
      {/* HEADER */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2 bg-primary/10 rounded-xl">
              <Pill className="w-5 h-5 text-primary" />
            </div>
            <h1 className="text-3xl font-black text-[#1a1a5e] tracking-tight">Pharmacy Stock</h1>
          </div>
          <p className="text-sm text-gray-400 font-medium ml-1">
            Exclusive patient-dispensing stock · <span className="text-primary font-bold">Isolated from Warehouse/Inventory</span>
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <button className="px-5 py-2.5 bg-white border border-gray-100 rounded-xl text-sm font-bold text-[#1a1a5e] hover:bg-gray-50 transition-all shadow-sm flex items-center gap-2 active:scale-95">
            <Download className="w-4 h-4" /> Export
          </button>
          <button
            onClick={() => setShowRestockModal(true)}
            className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center gap-2 active:scale-95"
          >
            <Truck className="w-4 h-4" /> Request Restock
          </button>
        </div>
      </div>



      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'Total Pharmacy SKUs', value: pharmacyStocks.length, icon: Package, color: 'text-primary', bg: 'bg-primary/5' },
            { label: 'Low / Critical Stock', value: lowStockCount, icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-50' },
            { label: 'Expired Items', value: expiredCount, icon: Calendar, color: 'text-red-500', bg: 'bg-red-50' },
          ].map((stat, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
              <div className={`w-12 h-12 ${stat.bg} rounded-xl flex items-center justify-center`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">{stat.label}</p>
                <p className="text-2xl font-black text-[#1a1a5e]">{stat.value}</p>
              </div>
            </div>
          ))}
      </div>

      {/* MAIN TABLE */}
      <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-50 flex items-center gap-4">
              <div className="flex-1 relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search pharmacy medicines…"
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all font-medium text-sm"
                />
              </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50/50 border-b border-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Product / Generic</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Batch No.</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Expiry Date</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Qty / Unit</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50/40 transition-colors group">
                      <td className="px-6 py-5">
                        <p className="text-sm font-black text-[#1a1a5e] group-hover:text-primary transition-colors">{item.productName}</p>
                        <p className="text-[11px] text-gray-400 font-medium mt-0.5">{item.genericName || '—'}</p>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-xs font-bold text-gray-600 bg-gray-100 px-2 py-1 rounded-lg">{item.batchNumber}</span>
                      </td>
                      <td className="px-6 py-5 text-sm font-bold text-gray-600">{item.expiryDate}</td>
                      <td className="px-6 py-5">
                        <p className={`text-sm font-black ${item.quantity <= 5 ? 'text-red-600' : 'text-[#1a1a5e]'}`}>{item.quantity}</p>
                        <p className="text-[11px] text-gray-400 font-medium">{item.unit}</p>
                      </td>
                      <td className="px-6 py-5">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          item.status === 'In Stock' ? 'bg-green-50 text-green-600' : 
                          item.status === 'Low Stock' ? 'bg-orange-50 text-orange-500' : 
                          'bg-red-50 text-red-600'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>
          </div>
      </div>

      {/* RESTOCK REQUEST MODAL */}
      {showRestockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a1a5e]/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-4xl rounded-[32px] shadow-2xl border border-gray-100 flex flex-col max-h-[95vh] overflow-hidden">
            <div className="p-7 border-b border-gray-50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-xl"><Truck className="w-5 h-5 text-primary" /></div>
                <div>
                  <h2 className="text-xl font-black text-[#1a1a5e] tracking-tight">Request Restock from Warehouse</h2>
                  <p className="text-xs text-gray-400 font-medium">Pharmacy staff initiative · Multi-item inventory request</p>
                </div>
              </div>
              <button onClick={() => { setShowRestockModal(false); setLastRequestId(null); setRequestItems([{ id: '1', medicineId: '', quantity: 0, unitId: '' }]); }} className="p-2 hover:bg-gray-100 rounded-xl transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-7 space-y-6">
              <div className="flex items-center justify-between sticky top-0 bg-white z-10 pb-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Request Details</label>
                {!lastRequestId && (
                  <button onClick={addRequestRow} className="px-4 py-2 bg-primary/5 text-primary rounded-xl text-xs font-black flex items-center gap-1.5 hover:bg-primary/10 transition-all active:scale-95 shadow-sm border border-primary/10">
                    <PlusCircle className="w-4 h-4" /> Add Another Item
                  </button>
                )}
              </div>

              <div className="space-y-6">
                {requestItems.map((item, idx) => {
                  const selectedMed = medicines.find(m => m.MedicineID.toString() === item.medicineId);
                  
                  return (
                    <div key={item.id} className="space-y-4 bg-gray-50/50 p-6 rounded-[24px] border border-gray-100 relative group/row animate-in slide-in-from-top-2 duration-300">
                      <div className="flex gap-4 items-end">
                        <div className="flex-1 space-y-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Select Medicine</label>
                          <div className="relative">
                            <select 
                              disabled={!!lastRequestId}
                              value={item.medicineId} 
                              onChange={e => updateRequestItem(item.id, 'medicineId', e.target.value)}
                              className="w-full h-12 bg-white border border-gray-200 rounded-xl px-4 text-sm font-bold focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer transition-all hover:border-primary/30"
                            >
                              <option value="">Choose medicine...</option>
                              {medicines.map(m => <option key={m.MedicineID} value={m.MedicineID}>{m.ProductName}</option>)}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                          </div>
                        </div>
                        <div className="w-32 space-y-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Quantity</label>
                          <input 
                            disabled={!!lastRequestId}
                            type="number" 
                            min="1"
                            value={item.quantity || ''} 
                            onChange={e => updateRequestItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                            placeholder="0"
                            className="w-full h-12 bg-white border border-gray-200 rounded-xl px-4 text-sm font-black focus:ring-2 focus:ring-primary/20 transition-all text-center"
                          />
                        </div>
                        {!lastRequestId && requestItems.length > 1 && (
                          <button onClick={() => removeRequestRow(item.id)} className="p-3 text-red-400 hover:bg-red-50 rounded-xl transition-all active:scale-90"><Trash2 className="w-5 h-5" /></button>
                        )}
                      </div>

                      {/* Medicine Info Panel */}
                      {selectedMed && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm animate-in fade-in zoom-in duration-300">
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Generic + Brand</p>
                            <p className="text-xs font-black text-[#1a1a5e] leading-tight">{selectedMed.GenericName}<br/><span className="text-[10px] text-primary">{selectedMed.BrandName || 'No Brand'}</span></p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Dosage & Form</p>
                            <p className="text-xs font-bold text-gray-600">{selectedMed.Dosage} · {selectedMed.Form}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Category</p>
                            <p className="text-xs font-bold text-gray-600">{selectedMed.CategoryName || 'General'}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Fixed Unit</p>
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 bg-primary/5 text-primary text-[10px] font-black rounded-md border border-primary/10 uppercase tracking-wider">{selectedMed.UnitName}</span>
                              <Info className="w-3 h-3 text-gray-300" />
                            </div>
                          </div>
                          {selectedMed.Description && (
                            <div className="col-span-full pt-2 border-t border-gray-50 mt-1">
                              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Description</p>
                              <p className="text-[11px] text-gray-500 italic mt-0.5">{selectedMed.Description}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Request Remarks (Optional)</label>
                <textarea 
                  disabled={!!lastRequestId}
                  value={remarks} 
                  onChange={e => setRemarks(e.target.value)}
                  placeholder="E.g., High demand for this season, for replacement of expired stocks, etc..."
                  className="w-full p-5 bg-gray-50/50 border border-gray-200 rounded-[24px] text-sm font-medium focus:ring-4 focus:ring-primary/5 focus:bg-white transition-all min-h-[120px] resize-none"
                />
              </div>

              {lastRequestId && (
                <div className="bg-primary/5 border-2 border-dashed border-primary/20 p-8 rounded-[32px] flex flex-col items-center text-center space-y-4 animate-in zoom-in duration-300">
                    <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center shadow-lg border border-primary/10">
                      <CheckCircle2 className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-[#1a1a5e]">Request ID: #SR-{String(lastRequestId).padStart(5, '0')}</h3>
                      <p className="text-sm font-medium text-gray-500 mt-1">Stock request has been transmitted to the Warehouse queue.</p>
                    </div>
                    <button 
                      onClick={() => handlePrint(lastRequestId)} 
                      className="px-10 py-4 bg-primary text-white rounded-2xl text-sm font-black shadow-xl shadow-primary/20 flex items-center gap-3 active:scale-95 transition-all hover:bg-primary/90 group"
                    >
                      <Printer className="w-5 h-5 group-hover:animate-bounce" /> Print Official Request Form
                    </button>
                </div>
              )}
            </div>

              <div className="p-7 border-t border-gray-50 bg-gray-50/30 flex items-center justify-end gap-4 shrink-0">
              <button 
                onClick={() => handlePrint(lastRequestId)}
                className="px-6 py-3.5 bg-white border border-gray-200 text-sm font-black text-[#1a1a5e] rounded-2xl hover:bg-gray-100 transition-all active:scale-95 shadow-sm flex items-center gap-2"
              >
                <Printer className="w-4 h-4 text-primary" /> {lastRequestId ? "Print Copy" : "Print Draft"}
              </button>
              <button 
                onClick={() => { setShowRestockModal(false); setLastRequestId(null); setRequestItems([{ id: '1', medicineId: '', quantity: 0, unitId: '' }]); }} 
                className="px-8 py-3.5 bg-white border border-gray-200 text-sm font-black text-[#1a1a5e] rounded-2xl hover:bg-gray-100 transition-all active:scale-95 shadow-sm"
              >
                {lastRequestId ? "Finish & Close" : "Discard"}
              </button>
              {!lastRequestId && (
                <button 
                  onClick={async () => {
                    await handleSaveRequest();
                    fetchPharmacyStocks(); // Refresh background stocks if needed
                  }} 
                  disabled={isSubmitting} 
                  className="px-12 py-3.5 bg-primary text-white text-sm font-black rounded-2xl shadow-xl shadow-primary/20 flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50 hover:bg-primary/90"
                >
                  {isSubmitting ? "Processing..." : <><FileText className="w-4 h-4" /> Submit Request</>}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
