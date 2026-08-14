import React from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Phone, ShieldCheck, Database, KeyRound, Building } from 'lucide-react';

export const Settings: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Account & System Settings</h2>
        <p className="text-xs text-slate-500">Manage user credentials, profile settings & application configurations</p>
      </div>

      {/* User Profile Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-green-400 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-emerald-900/30">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">{user?.name}</h3>
            <p className="text-xs text-slate-500">{user?.email}</p>
            <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              {user?.role}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl space-y-1">
            <p className="text-xs text-slate-400 font-bold uppercase">Phone Number</p>
            <p className="text-sm font-semibold text-slate-800">{user?.phone || 'Not configured'}</p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl space-y-1">
            <p className="text-xs text-slate-400 font-bold uppercase">User ID</p>
            <p className="text-sm font-semibold text-slate-800">#{user?.id}</p>
          </div>
        </div>
      </div>

      {/* Demo Credentials Box */}
      <div className="bg-slate-900 rounded-2xl p-6 text-white border border-slate-800 shadow-xl space-y-3">
        <div className="flex items-center gap-3 text-emerald-400 font-bold text-sm">
          <KeyRound className="w-5 h-5" />
          <span>System Demo Credentials Reference</span>
        </div>
        <p className="text-xs text-slate-400">
          The application comes seeded with standard farmer and administrator test accounts.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-xs font-bold text-emerald-400">Farmer Demo Account</p>
            <p className="text-xs text-slate-300 mt-1">Email: farmer@example.com</p>
            <p className="text-xs text-slate-300">Password: Farmer@123</p>
          </div>

          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-xs font-bold text-purple-400">Admin Demo Account</p>
            <p className="text-xs text-slate-300 mt-1">Email: admin@example.com</p>
            <p className="text-xs text-slate-300">Password: Admin@123</p>
          </div>
        </div>
      </div>
    </div>
  );
};
