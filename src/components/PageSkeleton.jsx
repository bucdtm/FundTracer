import React from 'react';

export default function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse max-w-7xl mx-auto">
      {/* Top Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-4 w-64 bg-slate-200/70 dark:bg-slate-800/60 rounded-lg" />
        </div>
        <div className="h-10 w-32 bg-slate-200 dark:bg-slate-800 rounded-xl self-start sm:self-auto" />
      </div>

      {/* Top Metrics Cards Row Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 space-y-3 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-700" />
              <div className="w-12 h-3 bg-slate-200/60 dark:bg-slate-700/60 rounded" />
            </div>
            <div className="space-y-1.5">
              <div className="h-3 w-16 bg-slate-200/70 dark:bg-slate-700/70 rounded" />
              <div className="h-6 w-24 bg-slate-200 dark:bg-slate-700 rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      {/* Main Chart Card Skeleton */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-5 w-40 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          <div className="h-8 w-28 bg-slate-200/60 dark:bg-slate-700/60 rounded-xl" />
        </div>
        <div className="h-64 sm:h-72 w-full bg-slate-100 dark:bg-slate-900/60 rounded-xl flex items-end justify-between p-4 gap-2">
          {[40, 65, 30, 85, 55, 90, 45, 70, 60, 95, 80, 50].map((h, i) => (
            <div
              key={i}
              style={{ height: `${h}%` }}
              className="flex-1 bg-slate-200 dark:bg-slate-800 rounded-t-md"
            />
          ))}
        </div>
      </div>

      {/* Bottom Grid Skeleton (2 cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[...Array(2)].map((_, idx) => (
          <div
            key={idx}
            className="p-5 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 shadow-sm space-y-4"
          >
            <div className="h-5 w-36 bg-slate-200 dark:bg-slate-700 rounded-lg" />
            <div className="space-y-3">
              {[...Array(3)].map((_, row) => (
                <div
                  key={row}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700" />
                    <div className="space-y-1">
                      <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
                      <div className="h-2.5 w-16 bg-slate-200/60 dark:bg-slate-700/60 rounded" />
                    </div>
                  </div>
                  <div className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
