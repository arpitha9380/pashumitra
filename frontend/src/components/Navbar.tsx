import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { NotificationsDropdown } from './NotificationsDropdown';
import { Calendar, Search, Menu } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

interface NavbarProps {
  title?: string;
  subtitle?: string;
  onToggleMobileSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  title,
  subtitle,
  onToggleMobileSidebar,
}) => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [globalSearch, setGlobalSearch] = useState('');

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    navigate(q ? `/animals?search=${encodeURIComponent(q)}` : '/animals');
  };

  // Determine Title, Subtitle, and Browser Tab Title based on path
  let currentTitle = title || 'PashuMitra Dashboard';
  let currentSubtitle = subtitle || 'Welcome back to your farm control center';
  let tabTitle = 'PashuMitra | Dashboard';

  const path = location.pathname;
  if (path === '/') {
    currentTitle = 'PashuMitra Dashboard';
    currentSubtitle = 'Welcome back to your farm control center';
    tabTitle = 'PashuMitra | Dashboard';
  } else if (path === '/farms') {
    currentTitle = 'Farm Locations';
    currentSubtitle = 'Manage your registered dairy farm properties';
    tabTitle = 'PashuMitra | Farms';
  } else if (path.startsWith('/animals')) {
    currentTitle = 'Livestock Inventory';
    currentSubtitle = 'Manage tags, breeds, and animal records';
    tabTitle = 'PashuMitra | Animals';
  } else if (path === '/health') {
    currentTitle = 'Herd Health Logs';
    currentSubtitle = 'Track veterinary diagnoses, treatments, and conditions';
    tabTitle = 'PashuMitra | Health';
  } else if (path === '/vaccinations') {
    currentTitle = 'Vaccination Schedule';
    currentSubtitle = 'Preventative herd vaccine tracking';
    tabTitle = 'PashuMitra | Health';
  } else if (path === '/feed') {
    currentTitle = 'Feed & Rations';
    currentSubtitle = 'Track feed logs and optimize daily rations';
    tabTitle = 'PashuMitra | Feed';
  } else if (path === '/milk') {
    currentTitle = 'Milk Yield Logs';
    currentSubtitle = 'Record morning and evening milking production';
    tabTitle = 'PashuMitra | Milk Production';
  } else if (path === '/breeding') {
    currentTitle = 'Breeding Records';
    currentSubtitle = 'Track pregnancy status, delivery history, and insemination';
    tabTitle = 'PashuMitra | Breeding';
  } else if (path === '/expenses') {
    currentTitle = 'Farm Expenses';
    currentSubtitle = 'Track operational expenditures';
    tabTitle = 'PashuMitra | Dashboard';
  } else if (path === '/sales') {
    currentTitle = 'Livestock Sales';
    currentSubtitle = 'Record commercial animal sale transactions';
    tabTitle = 'PashuMitra | Dashboard';
  } else if (path === '/workforce') {
    currentTitle = 'Workforce Management';
    currentSubtitle = 'Manage farm staff records, positions, and responsibilities';
    tabTitle = 'PashuMitra | Workforce';
  } else if (path === '/monitoring') {
    currentTitle = 'Farm Monitoring';
    currentSubtitle = 'Timestamped and geo-tagged farm condition photographs';
    tabTitle = 'PashuMitra | Farm Monitoring';
  } else if (path === '/admin') {
    currentTitle = 'Super Admin Control';
    currentSubtitle = 'Platform users, roles, and farm-level permissions';
    tabTitle = 'PashuMitra | Super Admin';
  } else if (path === '/reports') {
    currentTitle = 'Reports & Exports';
    currentSubtitle = 'Generate CSV/PDF summaries';
    tabTitle = 'PashuMitra | Reports';
  } else if (path === '/ai-insights') {
    currentTitle = 'PashuMitra AI Insights';
    currentSubtitle = 'Intelligent watchlists, risk alerts, and profit projections';
    tabTitle = 'PashuMitra | AI Insights';
  } else if (path === '/settings') {
    currentTitle = 'Settings';
    currentSubtitle = 'System configurations';
    tabTitle = 'PashuMitra | Settings';
  }

  // Update browser tab title
  React.useEffect(() => {
    document.title = tabTitle;
  }, [tabTitle]);

  const todayStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="bg-white border-b border-[#DDE5DE] px-4 md:px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-xs">
      <div className="flex items-center gap-3">
        {onToggleMobileSidebar && (
          <button
            onClick={onToggleMobileSidebar}
            className="md:hidden p-2 rounded-xl bg-[#F6F8F5] text-[#17201A] hover:bg-[#EBEFEA] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div>
          <h1 className="text-lg md:text-xl font-bold text-[#17201A] tracking-tight leading-snug">
            {currentTitle}
          </h1>
          <p className="text-[11px] md:text-xs text-[#647067] hidden sm:block">{currentSubtitle}</p>
        </div>
      </div>

      {/* Center Search Bar */}
      <form onSubmit={handleGlobalSearch} className="hidden lg:flex items-center flex-1 max-w-xs relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
          placeholder="Search tag number or name (Enter)..."
          className="w-full pl-9 pr-3 py-1.5 bg-[#F6F8F5] border border-[#DDE5DE] rounded-xl text-xs text-[#17201A] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#15803D]/40"
        />
      </form>

      <div className="flex items-center gap-3">
        {/* Date Display */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F6F8F5] text-[#647067] text-xs font-semibold border border-[#DDE5DE]">
          <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
          <span>{todayStr}</span>
        </div>

        {/* Notifications Dropdown */}
        <NotificationsDropdown />

        {/* User Avatar */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-[#DDE5DE]">
          <div className="w-9 h-9 rounded-xl bg-[#15803D] text-white font-bold flex items-center justify-center text-sm shadow-xs">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="hidden xl:block text-left">
            <div className="text-xs font-bold text-[#17201A] leading-tight">{user?.name}</div>
            <div className="text-[10px] text-[#647067] font-medium">{user?.role}</div>
          </div>
        </div>
      </div>
    </header>
  );
};
