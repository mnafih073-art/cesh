import React from 'react';

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="animate-pulse space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card h-28 p-5">
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-navy-800" />
            <div className="mt-4 h-7 w-36 rounded bg-slate-200 dark:bg-navy-800" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card h-72 p-5">
          <div className="h-4 w-40 rounded bg-slate-200 dark:bg-navy-800" />
          <div className="mt-6 h-48 rounded bg-slate-100 dark:bg-navy-800/60" />
        </div>
        <div className="card h-72 p-5">
          <div className="h-4 w-40 rounded bg-slate-200 dark:bg-navy-800" />
          <div className="mt-6 h-48 rounded bg-slate-100 dark:bg-navy-800/60" />
        </div>
      </div>
    </div>
  );
};
