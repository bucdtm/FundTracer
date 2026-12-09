import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import PageSkeleton from './components/PageSkeleton';
import SettingsModal from './components/SettingsModal';
import ErrorBoundary from './components/ErrorBoundary';
import SplashScreen from './components/SplashScreen';
import { useData } from './context/DataContext';

// Lazy-loaded pages for optimal performance and smooth skeleton transitions
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AccountsPage = lazy(() => import('./pages/AccountsPage'));
const ActivityPage = lazy(() => import('./pages/ActivityPage'));
const MonthlyPnlPage = lazy(() => import('./pages/MonthlyPnlPage'));
const RankingPage = lazy(() => import('./pages/RankingPage'));
const TaxationPage = lazy(() => import('./pages/TaxationPage'));
const ExportPage = lazy(() => import('./pages/ExportPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export default function App() {
  const { isSettingsOpen, setIsSettingsOpen, isBootstrapped } = useData();

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Preload the main dashboard chunk behind the startup splash screen
  useEffect(() => {
    import('./pages/DashboardPage').catch(() => {});
  }, []);

  const handleCloseSettings = React.useCallback(() => {
    setIsSettingsOpen(false);
  }, [setIsSettingsOpen]);

  const handleCloseSidebar = React.useCallback(() => {
    setIsMobileSidebarOpen(false);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex">
      {/* Startup Animated Splash Screen */}
      <SplashScreen isReady={isBootstrapped} />

      {/* Sidebar Navigation */}
      <Sidebar
        isOpen={isMobileSidebarOpen}
        onClose={handleCloseSidebar}
      />

      {/* Main Layout Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Sticky Header */}
        <Header
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
        />

        {/* Page Content View with Skeleton Fallback */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <ErrorBoundary>
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/dashboard/accounts" element={<AccountsPage />} />
                <Route path="/dashboard/activity" element={<ActivityPage />} />
                <Route path="/dashboard/pnl-mensual" element={<MonthlyPnlPage />} />
                <Route path="/dashboard/ranking" element={<RankingPage />} />
                <Route path="/dashboard/fiscalidad" element={<TaxationPage />} />
                <Route path="/dashboard/exportar" element={<ExportPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Global Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={handleCloseSettings}
      />
    </div>
  );
}
