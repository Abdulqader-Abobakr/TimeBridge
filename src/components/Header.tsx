import React from 'react';
import {
  CalendarPlus,
  Globe,
  Languages,
  Menu,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const {
    settings,
    setLanguage,
    setTheme,
    updateSettings,
    t,
    activeTab,
    setActiveTab,
    setEditingMeeting,
  } = useApp();

  const toggleLanguage = () => {
    setLanguage(settings.language === 'ar' ? 'en' : 'ar');
  };

  const toggleTheme = () => {
    setTheme(settings.theme === 'dark' ? 'light' : 'dark');
  };

  const toggleTimeFormat = () => {
    updateSettings({
      timeFormat: settings.timeFormat === '12h' ? '24h' : '12h',
    });
  };

  const activePageLabel = t.nav[activeTab] || t.nav.dashboard;

  return (
    <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 no-print">
      {/* Start: Mobile Hamburger + Current Route Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 truncate">
          <span className="text-xs font-bold text-slate-400 hidden sm:inline">
            TimeBridge
          </span>
          <span className="text-xs text-slate-300 dark:text-slate-600 hidden sm:inline">
            /
          </span>
          <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
            {activePageLabel}
          </h1>
        </div>

        <div className="hidden xl:flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20">
          <Globe className="w-3.5 h-3.5 text-cyan-500" />
          <span>IANA Time Zone Database</span>
        </div>
      </div>

      {/* End Actions: Quick Add City, Create Meeting, 12/24h toggle, Language, Theme */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          onClick={() => setActiveTab('world-clock')}
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-cyan-500" />
          <span>{t.common.addCity}</span>
        </button>

        <button
          onClick={() => {
            setEditingMeeting(null);
            setActiveTab('planner');
          }}
          className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-xs shadow-cyan-500/25 transition cursor-pointer"
        >
          <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{t.common.createMeeting}</span>
          <span className="sm:hidden">{t.common.createMeeting.split(' ')[0]}</span>
        </button>

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block" />

        {/* 12h / 24h Toggle */}
        <button
          onClick={toggleTimeFormat}
          className="px-2.5 py-1.5 rounded-xl text-xs font-extrabold font-mono border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-cyan-300 hover:border-cyan-500/50 transition cursor-pointer"
          title={
            settings.language === 'ar'
              ? 'تبديل تنسيق 12 / 24 ساعة'
              : 'Toggle 12h / 24h format'
          }
        >
          {settings.timeFormat.toUpperCase()}
        </button>

        {/* Language Switcher */}
        <button
          onClick={toggleLanguage}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 transition cursor-pointer"
          title="Switch Language / تغيير اللغة"
        >
          <Languages className="w-3.5 h-3.5 text-cyan-500" />
          <span>{settings.language === 'ar' ? 'EN' : 'عربي'}</span>
        </button>

        {/* Dark / Light Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 transition cursor-pointer"
          aria-label="Toggle theme"
          title={
            settings.theme === 'dark'
              ? t.settings.lightMode
              : t.settings.darkMode
          }
        >
          {settings.theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-700" />
          )}
        </button>
      </div>
    </header>
  );
};
