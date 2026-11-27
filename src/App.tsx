import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { AppProvider, useApp } from './context/AppContext';
import { Dashboard } from './pages/Dashboard';
import { MeetingFinder } from './pages/MeetingFinder';
import { MeetingPlanner } from './pages/MeetingPlanner';
import { MeetingsManager } from './pages/MeetingsManager';
import { Settings } from './pages/Settings';
import { TimeConverter } from './pages/TimeConverter';
import { WorldClock } from './pages/WorldClock';

const MainShell: React.FC = () => {
  const { activeTab, toastMessage } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'world-clock':
        return <WorldClock />;
      case 'converter':
        return <TimeConverter />;
      case 'planner':
        return <MeetingPlanner />;
      case 'finder':
        return <MeetingFinder />;
      case 'meetings':
        return <MeetingsManager />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-cyan-500 selection:text-white">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {renderPage()}
        </main>
      </div>

      {/* Floating Modern SaaS Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 backdrop-blur-md text-white font-bold text-xs sm:text-sm shadow-2xl border border-cyan-500/40 animate-toast no-print max-w-[90vw]">
          <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}

export default App;
