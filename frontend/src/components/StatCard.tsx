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
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-600 text-white',
  },
  emerald: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-600 text-white',
  },
  blue: {
    bg: 'bg-blue-50 text-blue-700 border-blue-200',
    iconBg: 'bg-blue-600 text-white',
  },
  amber: {
    bg: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-600 text-white',
  },
  rose: {
    bg: 'bg-rose-50 text-rose-700 border-rose-200',
    iconBg: 'bg-rose-600 text-white',
  },
  purple: {
    bg: 'bg-purple-50 text-purple-700 border-purple-200',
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
    <div className={`p-5 rounded-2xl border bg-white shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-1 tracking-tight">{value}</h3>
        </div>
        <div className={`p-3 rounded-xl shadow-sm ${styles.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {subtitle && (
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>{subtitle}</span>
          {badge && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${styles.bg}`}>
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
