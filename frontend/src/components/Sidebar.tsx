import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Building2,
  Beef,
  HeartPulse,
  Syringe,
  Wheat,
  Milk,
  GitMerge,
  Receipt,
  ShoppingCart,
  FileBarChart,
  Settings,
  LogOut,
  MilkIcon,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Farms', href: '/farms', icon: Building2 },
  { name: 'Animals', href: '/animals', icon: Beef },
  { name: 'Health', href: '/health', icon: HeartPulse },
  { name: 'Vaccinations', href: '/vaccinations', icon: Syringe },
  { name: 'Feed', href: '/feed', icon: Wheat },
  { name: 'Milk Production', href: '/milk', icon: Milk },
  { name: 'Breeding', href: '/breeding', icon: GitMerge },
  { name: 'Expenses', href: '/expenses', icon: Receipt },
  { name: 'Sales', href: '/sales', icon: ShoppingCart },
  { name: 'Reports', href: '/reports', icon: FileBarChart },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen sticky top-0 border-r border-slate-800 shadow-xl z-20">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-green-400 flex items-center justify-center text-white shadow-lg shadow-emerald-900/40">
          <MilkIcon className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-white text-base tracking-wide">DairyFarm Pro</h1>
          <p className="text-xs text-emerald-400 font-medium">Management Platform</p>
        </div>
      </div>

      {/* User Profile Badge */}
      <div className="mx-3 my-3 p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-between">
        <div className="overflow-hidden">
          <p className="text-sm font-semibold text-white truncate">{user?.name || 'Farmer User'}</p>
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            {user?.role || 'FARMER'}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1 custom-scrollbar">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.href}
              end={item.href === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/50 font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`
              }
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Logout Footer */}
      <div className="p-3 border-t border-slate-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
