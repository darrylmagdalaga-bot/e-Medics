import { useState, useEffect } from 'react';
import { 
  Search, Filter, Trash2, Plus, Minus, X, User, ShieldCheck, Clock, CreditCard, Pill, Star, CheckCircle2, AlertTriangle, Package
} from 'lucide-react';
import { toast } from 'sonner';

import { API_URL } from '../api-config';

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
  Price: number;
  Stock?: number;
}

interface Patient {
  PatientID: number;
  FullName: string;
}

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  unitId: number;
  image: string;
  allocations?: { lotNumber: string; quantity: number }[];
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-[#1a1a5e]/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={onClose}></div>
      <div className="bg-white rounded-[32px] shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 duration-300 max-h-[90vh] overflow-y-auto w-full max-w-3xl">
        {children}
      </div>
    </div>
  );
}

function PharmacyLotSelectionModal({ medicine, onClose, onAdd }: { medicine: Medicine, onClose: ()=>void, onAdd: (allocs: any[], qty: number)=>void }) {
  const [lots, setLots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [allocations, setAllocations] = useState<Record<string, string>>({});
  const [reqQty, setReqQty] = useState('1');

  const autoAllocate = (dataLots: any[], target: number) => {
    let remaining = target;
    const initialAlloc: Record<string, string> = {};
    for (const lot of dataLots) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, lot.Quantity);
      initialAlloc[lot.LotNumber] = take.toString();
      remaining -= take;
    }
    setAllocations(initialAlloc);
  };

  useEffect(() => {
    fetch(`${API_URL}/api/pharmacy/medicine/${medicine.MedicineID}/lots`)
      .then(res => res.json())
      .then(data => { 
        setLots(data); 
        setLoading(false);
        autoAllocate(data, 1);
      })
      .catch(() => setLoading(false));
  }, [medicine.MedicineID]);

  const handleQtyChange = (val: string) => {
     setReqQty(val);
     autoAllocate(lots, parseInt(val) || 0);
  };

  const totalAllocated = Object.values(allocations).reduce((sum, val) => sum + (parseInt(val) || 0), 0);
  const totalAvailable = lots.reduce((sum, lot) => sum + lot.Quantity, 0);
  const targetQty = parseInt(reqQty) || 0;
  const isComplete = totalAllocated === targetQty && targetQty > 0;

  const handleUpdateAlloc = (lotNo: string, val: string, available: number) => {
    const numVal = parseInt(val) || 0;
    if (numVal > available) return toast.error("Cannot allocate more than available stock");
    setAllocations(prev => ({ ...prev, [lotNo]: val }));
  };

  const handleConfirm = () => {
    if (!isComplete) return;
    const formattedAllocations = Object.entries(allocations)
      .filter(([_, qty]) => parseInt(qty) > 0)
      .map(([lotNo, qty]) => {
        const lot = lots.find(l => l.LotNumber === lotNo);
        return { 
          lotNumber: lotNo, 
          quantity: parseInt(qty), 
          price: lot?.Price || 0 
        };
      });
    onAdd(formattedAllocations, targetQty);
  };

  const totalCost = Object.entries(allocations).reduce((sum, [lotNo, qty]) => {
    const lot = lots.find(l => l.LotNumber === lotNo);
    return sum + ((parseInt(qty) || 0) * (lot?.Price || 0));
  }, 0);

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
              <p className="text-sm text-slate-400 font-medium">Dispensing {medicine.ProductName}</p>
            </div>
          </div>
          <div className="text-right">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Fulfillment Status</p>
             <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${isComplete ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                {isComplete ? 'Ready to Add' : 'Pending Allocation'}
             </span>
          </div>
        </div>

        <div className="mb-6 flex items-center gap-4">
           <label className="text-sm font-black text-[#1a1a5e]">Requested Quantity:</label>
           <input type="number" min="1" max={totalAvailable} value={reqQty} onChange={e => handleQtyChange(e.target.value)} className="w-32 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-center font-black text-lg focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>

        {totalAvailable < targetQty && !loading && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600">
             <AlertTriangle className="w-5 h-5" />
             <p className="text-xs font-black uppercase tracking-tight">Warning: Insufficient Total Stock ({totalAvailable} units available)</p>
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
                    <tr><td colSpan={5} className="py-20 text-center text-red-400 font-bold">No stocks found.</td></tr>
                 ) : lots.map(lot => (
                    <tr key={lot.LotNumber} className={`transition-colors ${parseInt(allocations[lot.LotNumber]||'0') > 0 ? 'bg-indigo-50/30' : ''}`}>
                       <td className="px-6 py-4 font-black text-[#1a1a5e]">{lot.LotNumber}</td>
                       <td className="px-6 py-4 text-xs font-bold text-slate-500">{new Date(lot.ExpiryDate).toLocaleDateString()}</td>
                       <td className="px-6 py-4 text-center font-black text-slate-600">{lot.Quantity}</td>
                       <td className="px-6 py-4 text-right font-black text-emerald-600">₱{(lot.Price || 0).toFixed(2)}</td>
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
              <div className="space-y-1"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Requested</p><p className="text-xl font-black text-[#1a1a5e]">{targetQty}</p></div>
              <div className="space-y-1"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Allocated</p><p className={`text-xl font-black ${isComplete ? 'text-emerald-600' : 'text-amber-500'}`}>{totalAllocated}</p></div>
              <div className="space-y-1"><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Price</p><p className="text-xl font-black text-emerald-600">₱{totalCost.toFixed(2)}</p></div>
           </div>
           <div className="flex gap-3">
              <button onClick={onClose} className="px-8 py-4 bg-white text-slate-500 rounded-2xl font-black uppercase tracking-widest text-[10px] border border-slate-200">Cancel</button>
              <button 
                disabled={!isComplete}
                onClick={handleConfirm}
                className="px-10 py-4 bg-primary text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-primary/20 hover:bg-teal-600 disabled:opacity-50 disabled:grayscale transition-all flex items-center justify-center gap-2"
              >
                Confirm Add
              </button>
           </div>
        </div>
      </div>
    </Modal>
  );
}

export function POSTerminalScreen({ userId }: { userId?: number | null }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<string[]>(['All Items']);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);

  const fetchData = async () => {
    try {
      const [medRes, catRes, patRes, stockRes] = await Promise.all([
        fetch(`${API_URL}/api/medicines`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } }),
        fetch(`${API_URL}/api/medicine-categories`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } }),
        fetch(`${API_URL}/api/patients`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } }),
        fetch(`${API_URL}/api/pharmacy/inventory-full`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } })
      ]);

      const meds = await medRes.json();
      const cats = await catRes.json();
      const pats = await patRes.json();
      const stocks = await stockRes.json();

      // Aggregate stock by MedicineID
      const stockMap: Record<number, number> = {};
      stocks.forEach((s: any) => {
        const mid = meds.find((m: any) => m.ProductName === s.productName)?.MedicineID;
        if (mid) stockMap[mid] = (stockMap[mid] || 0) + s.quantity;
      });

      const enrichedMeds = meds.map((m: any) => ({
        ...m,
        Stock: stockMap[m.MedicineID] || 0
      }));

      setMedicines(enrichedMeds);
      setCategories(['All Items', ...cats.map((c: any) => c.CategoryName)]);
      setPatients(pats);
    } catch (err) {
      console.error("Failed to fetch POS data", err);
      toast.error("Connection error. Please check server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredProducts = medicines.filter(p => 
    (selectedCategory === 'All Items' || p.CategoryName === selectedCategory) &&
    (p.ProductName.toLowerCase().includes(searchQuery.toLowerCase()) || 
     p.GenericName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleProductClick = (product: Medicine) => {
    if (product.Stock === 0) {
      toast.error("Item out of stock in pharmacy.");
      return;
    }
    setSelectedMedicine(product);
  };

  const confirmAddToCart = (allocs: any[], totalQty: number) => {
    if (!selectedMedicine) return;
    
    // Calculate total cost from allocations to determine effective price
    const totalCost = allocs.reduce((sum, a) => sum + (a.price * a.quantity), 0);
    const effectivePrice = totalQty > 0 ? totalCost / totalQty : 0;

    setCart(prev => {
      const existing = prev.find(item => item.id === selectedMedicine.MedicineID);
      if (existing) {
        return prev.map(item => 
          item.id === selectedMedicine.MedicineID 
            ? { ...item, price: effectivePrice, quantity: totalQty, allocations: allocs } 
            : item
        );
      }
      return [...prev, { 
        id: selectedMedicine.MedicineID, 
        name: selectedMedicine.ProductName, 
        price: effectivePrice, 
        quantity: totalQty, 
        unitId: selectedMedicine.UnitID,
        image: '💊',
        allocations: allocs
      }];
    });
    setSelectedMedicine(null);
  };

  const removeFromCart = (id: number) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const handleFinalize = async () => {
    if (!userId) {
      toast.error("User not identified. Please login again.");
      return;
    }
    if (cart.length === 0) return;
    if (!selectedPatientId) {
      toast.error("Please select a patient.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/pharmacy/sales`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Bypass-Tunnel-Reminder': 'true' },
        body: JSON.stringify({
          userId,
          patientId: parseInt(selectedPatientId),
            items: cart.map(item => ({
            medicineId: item.id,
            quantity: item.quantity,
            price: item.price,
            unitId: item.unitId,
            allocations: item.allocations
          }))
        })
      });

      const data = await res.json();
      if (data.success) {
        toast.success("Transaction successful!");
        setCart([]);
        setSelectedPatientId('');
        setShowSuccess(true);
        fetchData(); // Refresh stock levels
        setTimeout(() => setShowSuccess(false), 3000);
      } else {
        toast.error(data.message || "Transaction failed.");
      }
    } catch (err) {
      toast.error("Connection error.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const total = subtotal;

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#fdfdfd]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm font-black text-[#1a1a5e] uppercase tracking-widest">Loading Terminal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row h-full bg-[#fdfdfd] overflow-hidden">
      {/* Left side: Product Catalog */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#fdfdfd] border-r border-gray-100 overflow-hidden">
        {/* Search and Categories Header */}
        <div className="p-4 md:p-6 border-b border-gray-50 flex flex-col gap-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <h2 className="text-xl md:text-2xl font-black text-[#1a1a5e] tracking-tight">Dispensing Terminal</h2>
            <div className="hidden sm:flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-gray-100 shadow-sm self-start">
               <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
               <span className="text-[10px] font-black text-[#1a1a5e] uppercase tracking-widest">System Online</span>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Scan prescription or search medicine..."
                className="w-full h-12 pl-12 pr-4 bg-gray-50 border border-transparent rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all font-medium text-sm"
              />
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  selectedCategory === cat
                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                    : 'bg-white border border-gray-100 text-gray-400 hover:border-primary/20 hover:text-primary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
            {filteredProducts.map((p) => (
              <div
                key={p.MedicineID}
                onClick={() => handleProductClick(p)}
                className={`bg-white p-4 rounded-[28px] border border-gray-100 shadow-sm hover:shadow-2xl hover:shadow-primary/10 transition-all cursor-pointer group relative overflow-hidden ${p.Stock === 0 ? 'grayscale opacity-60' : ''}`}
              >
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <Plus className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="w-full aspect-square bg-gray-50 rounded-2xl flex items-center justify-center text-4xl mb-4 group-hover:scale-110 transition-transform duration-300">
                  💊
                </div>
                <div>
                  <p className="text-[10px] font-black text-gray-400 mb-1 uppercase tracking-widest">{p.CategoryName || 'General'}</p>
                  <h3 className="text-sm font-black text-[#1a1a5e] leading-tight mb-2 group-hover:text-primary transition-colors">{p.ProductName}</h3>
                  <div className="flex items-center justify-between mt-auto">
                    <p className="text-sm font-black text-primary">{p.Stock || 0} {p.UnitName || 'Units'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right side: Checkout Panel */}
      <div className="w-full lg:w-[450px] bg-white border-l border-gray-100 flex flex-col shadow-xl z-20 relative lg:h-full">
        {/* Checkout Header */}
        <div className="p-6 md:p-8 border-b border-gray-50">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-black text-[#1a1a5e]">Current Dispensing</h3>
            <button
              onClick={() => setCart([])}
              className="px-3 py-1 bg-destructive/10 text-destructive rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-destructive hover:text-white transition-all"
            >
              Clear All
            </button>
          </div>
          
          <div className="space-y-4">
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary transition-colors" />
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all font-bold text-xs appearance-none cursor-pointer"
              >
                <option value="">Select Patient...</option>
                {patients.map(pat => (
                  <option key={pat.PatientID} value={pat.PatientID}>{pat.FullName}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 flex flex-col no-scrollbar">
          {showSuccess ? (
             <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 animate-in zoom-in duration-300">
               <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center border-2 border-dashed border-green-200">
                 <CheckCircle2 className="w-10 h-10 text-green-500" />
               </div>
               <h3 className="text-xl font-black text-[#1a1a5e]">Dispensed!</h3>
               <p className="text-xs font-bold text-gray-400">Transaction recorded and stock updated.</p>
             </div>
          ) : cart.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40 py-12">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                <Pill className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-sm font-black text-[#1a1a5e] mb-1 uppercase tracking-widest">Dispensing Queue Empty</p>
              <p className="text-xs font-bold text-gray-400">Select medications from the catalog</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="flex items-center gap-4 group">
                <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center text-2xl shrink-0 group-hover:scale-110 transition-transform">
                  {item.image}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-black text-[#1a1a5e] truncate mb-0.5">{item.name}</p>
                  <p className="text-xs font-bold text-primary">₱{item.price.toFixed(2)}</p>
                </div>
                <div className="flex items-center gap-3 bg-gray-50 px-3 py-2 rounded-xl">
                  <div className="flex flex-col items-end mr-2">
                     <span className="text-sm font-black text-[#1a1a5e]">{item.quantity} Qty</span>
                     <span className="text-[9px] font-bold text-gray-400">{item.allocations?.length || 1} Lot(s)</span>
                  </div>
                  <button onClick={() => removeFromCart(item.id)} className="p-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all">
                     <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {selectedMedicine && (
          <PharmacyLotSelectionModal 
            medicine={selectedMedicine} 
            onClose={() => setSelectedMedicine(null)} 
            onAdd={confirmAddToCart} 
          />
        )}

        {/* Totals and Checkout */}
        <div className="p-6 md:p-8 bg-gray-50/50 border-t border-gray-100 space-y-6">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-lg font-black text-[#1a1a5e]">Grand Total</span>
              <span className="text-3xl font-black text-primary">₱{total.toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={handleFinalize}
            disabled={cart.length === 0 || isSubmitting || !selectedPatientId}
            className="w-full py-5 bg-primary text-white rounded-[24px] font-black text-lg hover:shadow-2xl hover:shadow-primary/30 transition-all shadow-xl shadow-primary/10 disabled:opacity-50 disabled:grayscale relative overflow-hidden group active:scale-[0.98]"
          >
            {isSubmitting ? "Processing Transaction..." : "Finalize Dispensing"}
          </button>
        </div>
      </div>
    </div>
  );
}
