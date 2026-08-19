import React from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck } from 'lucide-react';

export const Settings: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#17201A]">Account Settings</h2>
        <p className="text-xs text-[#647067]">Manage user profile settings and system configurations</p>
      </div>

      {/* User Profile Card */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-6">
        <div className="flex items-center gap-4 pb-6 border-b border-[#DDE5DE]">
          <div className="w-16 h-16 rounded-2xl bg-[#15803D] text-white flex items-center justify-center font-black text-2xl shadow-sm">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#17201A]">{user?.name}</h3>
            <p className="text-xs text-[#647067]">{user?.email}</p>
            <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]">
              <ShieldCheck className="w-3.5 h-3.5" />
              {user?.role}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-[#F6F8F5] rounded-xl space-y-1 border border-[#DDE5DE]">
            <p className="text-[10px] text-[#647067] font-bold uppercase">Phone Number</p>
            <p className="text-sm font-semibold text-[#17201A]">{user?.phone || 'Not configured'}</p>
          </div>

          <div className="p-4 bg-[#F6F8F5] rounded-xl space-y-1 border border-[#DDE5DE]">
            <p className="text-[10px] text-[#647067] font-bold uppercase">User ID</p>
            <p className="text-sm font-semibold text-[#17201A]">#{user?.id}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
