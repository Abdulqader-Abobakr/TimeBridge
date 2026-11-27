import React from 'react';
import {
  Briefcase,
  CalendarClock,
  Clock,
  Globe,
  LayoutDashboard,
  Moon,
  RefreshCw,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCityTimeSnapshot } from '../services/timezoneService';
import { ActiveTab } from '../types';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  setMobileOpen,
}) => {
  const { activeTab, setActiveTab, t, now, referenceCity, settings, isRtl } =
    useApp();

  const refSnapshot = getCityTimeSnapshot(referenceCity, now, referenceCity, {
    timeFormat: settings.timeFormat,
    dateFormat: settings.dateFormat,
    language: settings.language,
    workingHours: settings.workingHours,
    includeSeconds: true,
  });

  const navSections: Array<{
    groupLabel?: string;
    items: Array<{
      id: ActiveTab;
      label: string;
      icon: React.FC<{ className?: string }>;
      badge?: string;
    }>;
  }> = [
    {
      groupLabel: t.navGroups?.overview || 'Overview',
      items: [
        { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
      ],
    },
    {
      groupLabel: t.navGroups?.timeTools || 'Global Time Tools',
      items: [
        { id: 'world-clock', label: t.nav.worldClock, icon: Globe },
        { id: 'converter', label: t.nav.converter, icon: RefreshCw },
      ],
    },
    {
      groupLabel: t.navGroups?.meetings || 'Meetings & Planning',
      items: [
        {
          id: 'finder',
          label: t.nav.finder,
          icon: Sparkles,
          badge: settings.language === 'ar' ? 'ذكي' : 'Smart',
        },
        { id: 'planner', label: t.nav.planner, icon: CalendarClock },
        { id: 'meetings', label: t.nav.meetings, icon: Briefcase },
      ],
    },
    {
      groupLabel: t.navGroups?.system || 'Preferences',
      items: [{ id: 'settings', label: t.nav.settings, icon: Settings }],
    },
  ];

  const handleSelect = (id: ActiveTab) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-xs lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 h-screen z-50 w-72 flex flex-col bg-slate-900 text-slate-100 border-slate-800 transition-transform duration-250 ease-out no-print shrink-0 ${
          isRtl ? 'right-0 border-l' : 'left-0 border-r'
        } ${
          mobileOpen
            ? 'translate-x-0'
            : isRtl
            ? 'translate-x-full lg:translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 flex items-center justify-between border-b border-slate-800/90">
          <button
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-3 text-start cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5 text-slate-950 stroke-[2.4]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight text-white">
                  Time<span className="text-cyan-400">Bridge</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate max-w-[170px]">
                {t.appTagline}
              </p>
            </div>
          </button>

          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close Navigation Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grouped Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {navSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              {section.groupLabel && (
                <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {section.groupLabel}
                </div>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-xs'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-cyan-400' : 'text-slate-400'
                        }`}
                      />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Live Reference Clock Widget in Sidebar Footer */}
        <div className="p-4 m-3 rounded-2xl bg-slate-950/90 border border-slate-800 shadow-inner">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span className="font-medium flex items-center gap-1.5 truncate">
              <span className="text-sm">{referenceCity.flag}</span>
              <span className="text-slate-200 font-bold truncate">
                {settings.language === 'ar'
                  ? referenceCity.nameAr
                  : referenceCity.nameEn}
              </span>
            </span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-400 font-mono text-[10px] font-bold shrink-0">
              {refSnapshot.utcOffsetFormatted}
            </span>
          </div>

          <div
            className="text-2xl font-extrabold font-mono tracking-wider text-white my-1 tabular-nums"
            dir="ltr"
          >
            {refSnapshot.localTimeFormatted}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 pt-1.5 border-t border-slate-800/80">
            <span>{refSnapshot.localDateFormatted}</span>
            <span
              className={`inline-flex items-center gap-1 font-bold ${
                refSnapshot.isWorkingHour
                  ? 'text-emerald-400'
                  : refSnapshot.isDaylight
                  ? 'text-amber-400'
                  : 'text-indigo-400'
              }`}
            >
              {refSnapshot.isDaylight ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              <span>
                {refSnapshot.isWorkingHour
                  ? t.common.workHours
                  : refSnapshot.isDaylight
                  ? t.common.day
                  : t.common.night}
              </span>
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
