import { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff, Shield } from 'lucide-react';
import { API_URL } from '../api-config';

interface LoginScreenProps {
  onLogin: (role: 'admin' | 'inventory' | 'pharmacy', userId: string) => void;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<'checking' | 'active' | 'error'>('checking');

  useEffect(() => {
    fetch(`${API_URL}/`, { headers: { 'Bypass-Tunnel-Reminder': 'true' } })
      .then(res => res.ok ? setStatus('active') : setStatus('error'))
      .catch(() => setStatus('error'));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Bypass-Tunnel-Reminder': 'true' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json(); 
      if (data.success) {
        onLogin(data.role, data.userId);
      } else {
        setError(data.message || 'Invalid credentials');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Connection error. Please ensure backend is running.');
    }
  };

  return (
    <div className="min-h-screen bg-[#fdfdfd] flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        <div className="bg-white rounded-[48px] shadow-2xl shadow-primary/10 border border-gray-100 p-12 text-center relative overflow-hidden">
          {/* Decorative Elements */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-[100px]" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-50/50 rounded-tr-[80px]" />

          <div className="relative z-10">
            <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-sm border border-gray-50 overflow-hidden">
              <img src="/pharmaease_new_logo.png" alt="e-MEDICS Logo" className="w-16 h-16 object-contain" />
            </div>

            <div className="flex justify-center mb-2"><span className={`px-3 py-1 ${status === 'active' ? 'bg-green-50 text-green-600' : status === 'checking' ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'} text-[10px] font-black rounded-full border border-green-100 flex items-center gap-1.5`}>{status === 'active' ? <><div className='w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse' /> BACKEND ACTIVE</> : status === 'checking' ? <><div className='w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse' /> CHECKING CONNECTION...</> : <><div className='w-1.5 h-1.5 bg-red-500 rounded-full' /> CONNECTION ERROR</>}</span></div><h1 className="text-3xl font-black text-[#1a1a5e] mb-2 tracking-tight">e-MEDICS</h1>
            <p className="text-gray-400 font-medium mb-12">Access the e-MEDICS Centralized System</p>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm font-bold flex items-center gap-2 justify-center">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6 text-left">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Username</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Your username"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all font-medium text-sm"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Secure Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-12 pr-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all font-medium text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-primary text-white rounded-2xl font-black text-sm shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all active:scale-[0.98] mt-4"
              >
                Access System
              </button>
            </form>

            <div className="mt-12 pt-10 border-t border-gray-100 flex items-center justify-center gap-6 px-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full" />
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">End-to-End Encryption</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-primary/40 rounded-full" />
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Authorized Access Only</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
























