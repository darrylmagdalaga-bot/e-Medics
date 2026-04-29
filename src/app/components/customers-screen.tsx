import { useState, useEffect } from 'react';
import {
  Search, Plus, Edit, Mail, Phone, User, Activity, Clipboard,
  ShieldAlert, ShieldCheck, X, CheckCircle2, MapPin, Calendar, Hash
} from 'lucide-react';
import { toast } from 'sonner';

import { API_URL } from '../api-config';

interface PatientRecord {
  id: string;
  patientId: string;
  firstName: string;
  middleName: string;
  surname: string;
  birthDate: string;
  brgy: string;
  detailedAddress: string;
  contactNo: string;
  email: string;
  status: 'Active' | 'Regular' | 'New';
  visits: number;
  lastVisit: string;
}

const CATBALOGAN_BRGYS = [
  'Bagacay', 'Balogo', 'Bangon', 'Basiao', 'Batiawan', 'Biasong',
  'Buenavista', 'Buluan', 'Burgos', 'Cabilihan', 'Cagmanaba', 'Cag-olango',
  'Canlapwas', 'Canta-us', 'Cantariwis', 'Canticum', 'Casandig', 'Cave',
  'Concepcion', 'Deit-na-tawid', 'Deit-na-kubay', 'Dinabadiawan', 'Dinabawan',
  'Gandara', 'Guindaponan', 'Guinsorongan', 'Hilabago', 'Hinabay', 'Hinapolan',
  'Kalipayan', 'Lagundi', 'Laygayon', 'Looc', 'Mabini', 'Magdalena', 'Malabog',
  'Mambajao', 'Manguehay', 'Mercedes', 'Mombon', 'Munoz', 'New Mahayag',
  'Palanyogon', 'Panlayangan', 'Paraiso', 'Payao', 'Poblacion 1 (Barangay 1)',
  'Poblacion 2 (Barangay 2)', 'Poblacion 3 (Barangay 3)', 'Poblacion 4 (Barangay 4)',
  'Poblacion 5 (Barangay 5)', 'Poblacion 6 (Barangay 6)', 'Poblacion 7 (Barangay 7)',
  'Poblacion 8 (Barangay 8)', 'Poblacion 9 (Barangay 9)', 'Poblacion 10 (Barangay 10)',
  'Rawis', 'Rizal', 'Sacol', 'San Andres', 'San Isidro', 'San Roque', 'San Vicente',
  'Santa Cruz', 'Santa Lucia', 'Santo Niño', 'Sinugbuhanon', 'Solano', 'Tinaplacan',
  'Tinawagan', 'Tulay', 'Uban', 'Urdaneta', 'Villahermosa',
];

const BLANK_FORM = {
  firstName: '', middleName: '', surname: '',
  birthDate: '', brgy: '', detailedAddress: '',
  contactNo: '', email: '',
};

export function CustomersScreen({ role = 'pharmacy' }: { role?: string }) {
  const isPharmacyRole = role === 'pharmacy';
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [form, setForm] = useState(BLANK_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchPatients = async () => {
    try {
      const res = await fetch(`${API_URL}/api/patients`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } });
      const data = await res.json();
      
      const mapped = data.map((p: any) => ({
        id: p.PatientID.toString(),
        patientId: `PX-${p.PatientID.toString().padStart(4, '0')}`,
        firstName: p.FirstName || '',
        middleName: p.MiddleName || '',
        surname: p.Surname || '',
        birthDate: p.BirthDate ? new Date(p.BirthDate).toISOString().split('T')[0] : '',
        brgy: p.Barangay || 'N/A',
        detailedAddress: p.DetailedAddress || '',
        contactNo: p.ContactNumber || '',
        email: p.Email || '',
        visits: p.Visits || 0,
        lastVisit: p.LastVisit ? new Date(p.LastVisit).toLocaleDateString() : 'Never',
        status: (p.Visits || 0) > 10 ? 'Regular' : (p.Visits || 0) > 0 ? 'Active' : 'New'
      }));
      
      setPatients(mapped);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load patient records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const filtered = patients.filter(p => {
    const fullName = `${p.firstName} ${p.middleName} ${p.surname}`.toLowerCase();
    const matchSearch = fullName.includes(searchQuery.toLowerCase()) ||
      p.patientId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.contactNo.includes(searchQuery);
    const matchStatus = statusFilter === 'All Status' || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const setField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const resetModal = () => {
    setForm(BLANK_FORM);
    setErrors({});
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.firstName.trim()) e.firstName = 'First name is required.';
    if (!form.surname.trim()) e.surname = 'Surname is required.';
    if (!form.brgy) e.brgy = 'Barangay is required.';
    if (!form.contactNo.trim()) {
      e.contactNo = 'Contact number is required.';
    } else if (!/^\d{7,15}$/.test(form.contactNo.trim())) {
      e.contactNo = 'Contact number must be numeric (7–15 digits).';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegisterPatient = async () => {
    if (!isPharmacyRole) {
      toast.error('Access Denied — This module is for Pharmacy use only.');
      return;
    }
    if (!validate()) {
      toast.error('Please complete all required fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/patients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Bypass-Tunnel-Reminder': 'true' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Patient successfully registered.');
        setShowRegisterModal(false);
        resetModal();
        fetchPatients();
      } else {
        toast.error(data.message || "Failed to register patient.");
      }
    } catch (err) {
      toast.error("Connection error.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#fdfdfd]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm font-black text-[#1a1a5e] uppercase tracking-widest">Loading Patient Registry...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 bg-[#fdfdfd] min-h-full">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#1a1a5e] tracking-tight">Patient Records</h1>
          <p className="text-sm text-gray-400 font-medium mt-1">
            Pharmacy patient registry · <span className="text-primary font-bold">Pharmacy Module</span>
          </p>
        </div>

        <button
          onClick={() => setShowRegisterModal(true)}
          className="px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all active:scale-95 bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          Register Patient
        </button>
      </div>

      <div className="bg-primary/5 border border-primary/10 p-4 rounded-2xl flex items-start gap-4">
        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shrink-0 shadow-sm border border-primary/10">
          <ShieldCheck className="w-6 h-6 text-primary" />
        </div>
        <div>
          <p className="text-sm font-black text-primary/80 uppercase tracking-wider">Pharmacy Patient Registry</p>
          <p className="text-xs text-primary/70 mt-0.5">
            Patient data is stored exclusively in the Pharmacy module. Inventory users have no access to these records.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {[
          { label: 'Total Patients', value: patients.length, icon: User, color: 'text-primary', bg: 'bg-primary/5' },
          { label: 'Active This Week', value: patients.filter(p => p.status === 'Active').length, icon: Activity, color: 'text-secondary', bg: 'bg-secondary/5' },
          { label: 'New Registrations', value: patients.filter(p => p.status === 'New').length, icon: Plus, color: 'text-green-500', bg: 'bg-green-50' },
          { label: 'Regular Patients', value: patients.filter(p => p.status === 'Regular').length, icon: Clipboard, color: 'text-orange-500', bg: 'bg-orange-50' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className={`w-11 h-11 ${stat.bg} rounded-xl flex items-center justify-center`}>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <div>
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">{stat.label}</p>
              <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex gap-4">
          <div className="flex-1 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by name, Patient ID, or contact number…"
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all font-medium text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-5 py-3 bg-gray-50 border border-transparent rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm font-bold text-[#1a1a5e]"
          >
            <option>All Status</option>
            <option>Active</option>
            <option>Regular</option>
            <option>New</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50/50 border-b border-gray-50">
              <tr>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Patient</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Contact Info</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Barangay</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Patient ID</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Visits</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Last Visit</th>
                <th className="px-8 py-4 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-8 py-16 text-center text-gray-400 font-medium">No patients found.</td>
                </tr>
              ) : (
                filtered.map(patient => (
                  <tr key={patient.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary font-black text-sm uppercase">
                          {patient.firstName[0]}{patient.surname[0]}
                        </div>
                        <div>
                          <p className="text-sm font-black text-[#1a1a5e] group-hover:text-primary transition-colors">
                            {patient.surname}, {patient.firstName} {patient.middleName}
                          </p>
                          <p className="text-[10px] text-gray-400 font-medium">{patient.birthDate || 'No birth date'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                          <Phone className="w-3 h-3 text-primary/40" /> {patient.contactNo}
                        </div>
                        {patient.email && (
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                            <Mail className="w-3 h-3 text-primary/40" /> {patient.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6 text-xs font-bold text-gray-500">{patient.brgy}</td>
                    <td className="px-8 py-6 text-xs font-black text-gray-400">{patient.patientId}</td>
                    <td className="px-8 py-6 text-sm font-black text-[#1a1a5e]">{patient.visits}</td>
                    <td className="px-8 py-6 text-xs font-bold text-gray-500">{patient.lastVisit}</td>
                    <td className="px-8 py-6">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        patient.status === 'Active' ? 'bg-primary/10 text-primary' :
                        patient.status === 'New' ? 'bg-green-500/10 text-green-600' :
                        'bg-gray-100 text-gray-500'
                      }`}>
                        {patient.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-2xl rounded-[32px] shadow-2xl border border-gray-100 flex flex-col max-h-[94vh] overflow-hidden">
            <div className="p-7 border-b border-gray-50 shrink-0 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-primary/10 rounded-xl"><User className="w-5 h-5 text-primary" /></div>
                <div>
                  <h2 className="text-xl font-black text-[#1a1a5e] tracking-tight">Patient Registration</h2>
                  <p className="text-xs text-gray-400 font-medium">Pharmacy module only · Data isolated from Inventory</p>
                </div>
              </div>
              <button onClick={() => { setShowRegisterModal(false); resetModal(); }} className="p-2 hover:bg-gray-100 rounded-xl transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-7 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">First Name *</label>
                  <input type="text" value={form.firstName} onChange={e => setField('firstName', e.target.value)} placeholder="e.g. Juan" className={`w-full px-4 py-3 bg-gray-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-sm font-medium ${errors.firstName ? 'border-red-300 bg-red-50' : 'border-gray-200'}`} />
                  {errors.firstName && <p className="text-xs text-red-500 font-bold">{errors.firstName}</p>}
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Middle Name</label>
                  <input type="text" value={form.middleName} onChange={e => setField('middleName', e.target.value)} placeholder="e.g. Santos" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-sm font-medium" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Surname *</label>
                  <input type="text" value={form.surname} onChange={e => setField('surname', e.target.value)} placeholder="e.g. Dela Cruz" className={`w-full px-4 py-3 bg-gray-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-sm font-medium ${errors.surname ? 'border-red-300 bg-red-50' : 'border-gray-200'}`} />
                  {errors.surname && <p className="text-xs text-red-500 font-bold">{errors.surname}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Birth Date</label>
                  <input type="date" value={form.birthDate} onChange={e => setField('birthDate', e.target.value)} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-sm font-medium" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Contact No. *</label>
                  <input type="tel" value={form.contactNo} onChange={e => setField('contactNo', e.target.value.replace(/\D/g, ''))} placeholder="e.g. 09171234567" maxLength={15} className={`w-full px-4 py-3 bg-gray-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-sm font-medium ${errors.contactNo ? 'border-red-300 bg-red-50' : 'border-gray-200'}`} />
                  {errors.contactNo && <p className="text-xs text-red-500 font-bold">{errors.contactNo}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Barangay *</label>
                <div className="relative">
                  <select value={form.brgy} onChange={e => setField('brgy', e.target.value)} className={`w-full px-4 py-3 bg-gray-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-sm font-medium appearance-none cursor-pointer ${errors.brgy ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
                    <option value="">Select barangay…</option>
                    {CATBALOGAN_BRGYS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                {errors.brgy && <p className="text-xs text-red-500 font-bold">{errors.brgy}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5"><Hash className="w-3.5 h-3.5" /> Detailed Address</label>
                <input type="text" value={form.detailedAddress} onChange={e => setField('detailedAddress', e.target.value)} placeholder="e.g. House No. 5, Maharlika St., Zone 2" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-sm font-medium" />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> Email Address</label>
                <input type="email" value={form.email} onChange={e => setField('email', e.target.value)} placeholder="e.g. patient@example.com" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all text-sm font-medium" />
              </div>
            </div>

            <div className="p-7 border-t border-gray-50 bg-gray-50/50 flex items-center justify-end gap-3 shrink-0">
              <button onClick={() => { setShowRegisterModal(false); resetModal(); }} className="px-7 py-3 bg-white border border-gray-200 text-sm font-black text-[#1a1a5e] rounded-xl hover:bg-gray-50 transition-all active:scale-95 shadow-sm">Cancel</button>
              <button onClick={handleRegisterPatient} disabled={isSubmitting} className="px-10 py-3 bg-primary text-white text-sm font-black rounded-xl hover:bg-primary/90 transition-all active:scale-95 shadow-lg shadow-primary/20 flex items-center gap-2 disabled:opacity-50">
                {isSubmitting ? "Registering..." : <><CheckCircle2 className="w-4 h-4" /> Register Patient</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}