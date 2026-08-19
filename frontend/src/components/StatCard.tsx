import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: 'green' | 'blue' | 'amber' | 'rose' | 'purple' | 'emerald';
  badge?: string;
}

const colorMap = {
  green: {
    badge: 'bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]',
    iconBg: 'bg-[#15803D] text-white',
  },
  emerald: {
    badge: 'bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]',
    iconBg: 'bg-[#15803D] text-white',
  },
  blue: {
    badge: 'bg-blue-50 text-blue-700 border border-blue-200',
    iconBg: 'bg-blue-600 text-white',
  },
  amber: {
    badge: 'bg-amber-50 text-amber-700 border border-amber-200',
    iconBg: 'bg-amber-600 text-white',
  },
  rose: {
    badge: 'bg-rose-50 text-rose-700 border border-rose-200',
    iconBg: 'bg-rose-600 text-white',
  },
  purple: {
    badge: 'bg-purple-50 text-purple-700 border border-purple-200',
    iconBg: 'bg-purple-600 text-white',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'green',
  badge,
}) => {
  const styles = colorMap[color] || colorMap.green;

  return (
    <div className="p-5 rounded-2xl border border-[#DDE5DE] bg-white shadow-xs hover:shadow-sm transition-all duration-200 flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-bold text-[#647067] uppercase tracking-wider">{title}</p>
          <h3 className="text-2xl font-extrabold text-[#17201A] mt-1 tracking-tight">{value}</h3>
        </div>
        <div className={`p-3 rounded-xl shadow-xs ${styles.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {subtitle && (
        <div className="mt-3 flex items-center justify-between text-xs text-[#647067]">
          <span>{subtitle}</span>
          {badge && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${styles.badge}`}>
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
