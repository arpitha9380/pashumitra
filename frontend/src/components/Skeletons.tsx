import React from 'react';

export const SkeletonCard: React.FC = () => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 animate-pulse space-y-3">
    <div className="flex items-center justify-between">
      <div className="w-24 h-4 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      <div className="w-8 h-8 bg-slate-200 dark:bg-slate-800 rounded-xl" />
    </div>
    <div className="w-36 h-7 bg-slate-200 dark:bg-slate-800 rounded-lg" />
    <div className="w-20 h-3 bg-slate-200 dark:bg-slate-800 rounded-lg" />
  </div>
);

export const SkeletonTable: React.FC = () => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 animate-pulse space-y-4">
    <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
      <div className="w-40 h-6 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      <div className="w-24 h-8 bg-slate-200 dark:bg-slate-800 rounded-xl" />
    </div>
    {[1, 2, 3, 4, 5].map((i) => (
      <div key={i} className="flex gap-4 py-2 border-b border-slate-50 dark:border-slate-800/50">
        <div className="w-1/4 h-5 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="w-1/4 h-5 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="w-1/4 h-5 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="w-1/4 h-5 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      </div>
    ))}
  </div>
);

export const SkeletonChart: React.FC = () => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 animate-pulse space-y-4">
    <div className="w-48 h-6 bg-slate-200 dark:bg-slate-800 rounded-lg" />
    <div className="w-full h-64 bg-slate-100 dark:bg-slate-800/50 rounded-xl" />
  </div>
);
