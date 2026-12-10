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
  X,
  Sparkles,
  Users,
  Camera,
  ShieldCheck,
} from 'lucide-react';

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const menuSections = [
  {
    title: 'MAIN',
    items: [
      { name: 'Dashboard', href: '/', icon: LayoutDashboard },
      { name: 'Farms', href: '/farms', icon: Building2 },
      { name: 'Animals', href: '/animals', icon: Beef },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { name: 'Health', href: '/health', icon: HeartPulse },
      { name: 'Vaccinations', href: '/vaccinations', icon: Syringe },
      { name: 'Feed Logs', href: '/feed', icon: Wheat },
      { name: 'Milk Production', href: '/milk', icon: Milk },
      { name: 'Breeding', href: '/breeding', icon: GitMerge },
      { name: 'Expenses', href: '/expenses', icon: Receipt },
      { name: 'Sales', href: '/sales', icon: ShoppingCart },
      { name: 'Workforce', href: '/workforce', icon: Users },
      { name: 'Farm Monitoring', href: '/monitoring', icon: Camera },
    ],
  },
  {
    title: 'INSIGHTS',
    items: [
      { name: 'AI Insights', href: '/ai-insights', icon: Sparkles },
      { name: 'Reports', href: '/reports', icon: FileBarChart },
    ],
  },
  {
    title: 'SYSTEM',
    items: [{ name: 'Settings', href: '/settings', icon: Settings }],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ isMobileOpen = false, onCloseMobile }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <aside className="w-64 bg-white border-r border-[#DDE5DE] text-[#17201A] flex flex-col h-full sticky top-0 shadow-sm z-20">
      {/* Brand Header */}
      <div className="p-5 border-b border-[#DDE5DE] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#15803D] flex items-center justify-center text-white shadow-md">
            <MilkIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-[#17201A] text-base tracking-tight">🐄 PashuMitra</h1>
            <p className="text-[11px] text-[#15803D] font-semibold">AI-Powered Dairy Intelligence</p>
          </div>
        </div>
        {onCloseMobile && (
          <button onClick={onCloseMobile} className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Grouped Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-5 custom-scrollbar">
        {menuSections.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#647067]">
              {section.title}
            </p>
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.href}
                  end={item.href === '/'}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
                      isActive
                        ? 'bg-[#F0FDF4] text-[#15803D] font-bold border border-[#DCFCE7] shadow-xs'
                        : 'text-[#647067] hover:text-[#17201A] hover:bg-[#F6F8F5]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </div>
        ))}
        {(user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN') && (
          <div className="space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#647067]">
              ADMINISTRATION
            </p>
            <NavLink
              to="/admin"
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-[#F0FDF4] text-[#15803D] font-bold border border-[#DCFCE7] shadow-xs'
                    : 'text-[#647067] hover:text-[#17201A] hover:bg-[#F6F8F5]'
                }`
              }
            >
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
              <span>Super Admin</span>
            </NavLink>
          </div>
        )}
      </nav>

      {/* User Footer & Logout */}
      <div className="p-4 border-t border-[#DDE5DE] space-y-3 bg-[#F9FBF8]">
        <div className="flex items-center justify-between">
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-[#17201A] truncate">{user?.name || 'Farmer User'}</p>
            <p className="text-[10px] text-[#15803D] font-semibold uppercase">{user?.role || 'FARMER'}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:block h-screen">{sidebarContent}</div>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative flex-1 max-w-xs w-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
