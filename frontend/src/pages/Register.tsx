import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { MilkIcon, Lock, Mail, User, Phone, ArrowRight } from 'lucide-react';

export const Register: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'FARMER' | 'ADMIN'>('FARMER');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await authService.register({ name, email, password, phone, role });
      if (res.success) {
        login(res.data.token, res.data.user);
        navigate('/');
      } else {
        setError(res.message || 'Registration failed');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8F5] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white border border-[#DDE5DE] rounded-3xl shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Visual Section */}
        <div className="bg-[#15803D] p-8 md:p-12 text-white flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md mb-6">
              <MilkIcon className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">DairyFarm Pro</h1>
            <p className="text-xs text-emerald-100 font-semibold mt-1">Agricultural Management Platform</p>
          </div>

          <div className="space-y-3 my-8">
            <p className="text-sm text-emerald-100/90 leading-relaxed">
              Register your farm to start managing livestock inventories, health logs, breeding schedules, and financial operations.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-200 font-semibold pt-2">
              <span className="w-2 h-2 rounded-full bg-emerald-300" />
              <span>Multi-Tenant • Secure • Production Ready</span>
            </div>
          </div>

          <div className="text-[11px] text-emerald-200/80">
            © 2026 DairyFarm Pro Inc. All rights reserved.
          </div>
        </div>

        {/* Right Form Section */}
        <div className="p-8 md:p-12 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-[#17201A]">Create Account</h2>
            <p className="text-xs text-[#647067] mt-1">Register a farmer or admin account</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Suresh Gowda"
                  className="w-full pl-10 pr-4 py-2 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="suresh@example.com"
                  className="w-full pl-10 pr-4 py-2 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#17201A] mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17201A] mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'FARMER' | 'ADMIN')}
                  className="w-full px-3 py-2 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D]"
                >
                  <option value="FARMER">FARMER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-4 py-2 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-sm shadow-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50 mt-2"
            >
              {loading ? 'Creating Account...' : 'Register Farm Account'}
            </button>
          </form>

          <p className="text-center text-xs text-[#647067] mt-5">
            Already registered?{' '}
            <Link to="/login" className="text-[#15803D] font-bold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
