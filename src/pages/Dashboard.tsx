import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Calendar,
  CalendarPlus,
  Clock,
  Globe,
  Moon,
  Plus,
  RefreshCw,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCityById } from '../data/cities';
import { buildMeetingScheduleRows } from '../services/exportService';
import { getCityTimeSnapshot } from '../services/timezoneService';

export const Dashboard: React.FC = () => {
  const {
    now,
    settings,
    t,
    referenceCity,
    worldClockCityIds,
    meetings,
    setActiveTab,
    setEditingMeeting,
  } = useApp();

  const isAr = settings.language === 'ar';

  const refSnap = getCityTimeSnapshot(referenceCity, now, referenceCity, {
    timeFormat: settings.timeFormat,
    dateFormat: settings.dateFormat,
    language: settings.language,
    workingHours: settings.workingHours,
    includeSeconds: true,
  });

  const trackedSnapshots = worldClockCityIds.map((id) => {
    const city = getCityById(id);
    return getCityTimeSnapshot(city, now, referenceCity, {
      timeFormat: settings.timeFormat,
      dateFormat: settings.dateFormat,
      language: settings.language,
      workingHours: settings.workingHours,
      includeSeconds: false,
    });
  });

  const upcomingMeetings = meetings.filter((m) => m.status === 'upcoming');
  const activeWorkCount = trackedSnapshots.filter(
    (s) => s.isWorkingHour
  ).length;

  return (
    <div className="space-y-7">
      {/* Top Hero Command Center Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950 text-white p-6 sm:p-8 border border-slate-800 shadow-xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-bold">
              <Clock className="w-3.5 h-3.5" />
              <span>{t.dashboard.localClockTitle}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t.dashboard.welcomeTitle}
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              {t.dashboard.welcomeSub}
            </p>

            {/* Quick Action Navigation Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  setEditingMeeting(null);
                  setActiveTab('planner');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-cyan-500/25 transition cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>{t.common.createMeeting}</span>
              </button>

              <button
                onClick={() => setActiveTab('finder')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs sm:text-sm font-bold border border-cyan-400/30 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{t.nav.finder}</span>
              </button>

              <button
                onClick={() => setActiveTab('world-clock')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-semibold border border-white/15 transition cursor-pointer"
              >
                <Plus className="w-4 h-4 text-cyan-400" />
                <span>{t.common.addCity}</span>
              </button>
            </div>
          </div>

          {/* Primary Reference Clock Highlight Card */}
          <div className="bg-slate-950/80 backdrop-blur-md border border-cyan-500/40 rounded-2xl p-5 min-w-[280px] shadow-2xl">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-3xl shrink-0">{referenceCity.flag}</span>
                <div className="truncate">
                  <h3 className="font-extrabold text-white text-base truncate">
                    {isAr ? referenceCity.nameAr : referenceCity.nameEn}
                  </h3>
                  <p className="text-xs text-slate-400 truncate">
                    {isAr ? referenceCity.countryAr : referenceCity.countryEn}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 font-mono text-xs font-bold border border-cyan-500/30 shrink-0">
                {refSnap.utcOffsetFormatted}
              </span>
            </div>

            <div
              className="text-3xl sm:text-4xl font-extrabold font-mono tracking-wider text-cyan-400 my-2 tabular-nums"
              dir="ltr"
            >
              {refSnap.localTimeFormatted}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-300 pt-2 border-t border-slate-800">
              <span className="font-semibold">{refSnap.localDateFormatted}</span>
              <span
                className={`inline-flex items-center gap-1.5 font-bold ${
                  refSnap.isWorkingHour
                    ? 'text-emerald-400'
                    : refSnap.isDaylight
                    ? 'text-amber-400'
                    : 'text-indigo-400'
                }`}
              >
                {refSnap.isDaylight ? (
                  <Sun className="w-3.5 h-3.5" />
                ) : (
                  <Moon className="w-3.5 h-3.5" />
                )}
                <span>
                  {refSnap.isWorkingHour
                    ? t.common.workHours
                    : refSnap.isDaylight
                    ? t.common.day
                    : t.common.night}
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setActiveTab('world-clock')}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-cyan-500/50 transition cursor-pointer flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t.dashboard.trackedCitiesCount}
            </p>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              {trackedSnapshots.length}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <Globe className="w-6 h-6" />
          </div>
        </div>

        <div
          onClick={() => setActiveTab('world-clock')}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-emerald-500/50 transition cursor-pointer flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t.dashboard.activeWorkZonesCount}
            </p>
            <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
              {activeWorkCount}{' '}
              <span className="text-sm font-semibold text-slate-400">
                / {trackedSnapshots.length}
              </span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Briefcase className="w-6 h-6" />
          </div>
        </div>

        <div
          onClick={() => setActiveTab('meetings')}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500/50 transition cursor-pointer flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t.dashboard.upcomingMeetingsCount}
            </p>
            <p className="text-3xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">
              {upcomingMeetings.length}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* World Clocks Grid Snapshot */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-cyan-500" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {t.dashboard.worldClocksSection}
            </h3>
          </div>
          <button
            onClick={() => setActiveTab('world-clock')}
            className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>{t.dashboard.viewAllClocks}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {trackedSnapshots.slice(0, 6).map((snap) => {
            const isRef = snap.city.id === referenceCity.id;
            return (
              <div
                key={snap.city.id}
                className={`p-4 rounded-2xl bg-white dark:bg-slate-900 border transition shadow-xs flex flex-col justify-between ${
                  isRef
                    ? 'border-cyan-500/70 ring-2 ring-cyan-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-cyan-500/40'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-2xl shrink-0">{snap.city.flag}</span>
                      <div className="truncate">
                        <div className="flex items-center gap-1.5 truncate">
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-sm truncate">
                            {isAr ? snap.city.nameAr : snap.city.nameEn}
                          </h4>
                          {snap.isDST && (
                            <span className="px-1.5 py-0.2 text-[10px] font-extrabold rounded bg-amber-500/15 text-amber-600 dark:text-amber-300">
                              DST
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {isAr ? snap.city.countryAr : snap.city.countryEn}
                        </p>
                      </div>
                    </div>

                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                      {isAr
                        ? snap.offsetHoursFormattedAr
                        : snap.offsetHoursFormattedEn}
                    </span>
                  </div>

                  <div className="my-3 flex items-baseline justify-between">
                    <div
                      className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white tabular-nums"
                      dir="ltr"
                    >
                      {snap.localTimeFormatted}
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-400">
                      {snap.utcOffsetFormatted}
                    </span>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    {snap.localDateFormatted}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      snap.isWorkingHour
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : snap.isDaylight
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    }`}
                  >
                    {snap.isDaylight ? (
                      <Sun className="w-3 h-3" />
                    ) : (
                      <Moon className="w-3 h-3" />
                    )}
                    <span>
                      {snap.isWorkingHour
                        ? t.common.workHours
                        : snap.isDaylight
                        ? t.common.day
                        : t.common.night}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Layout: Upcoming Meetings + Tool Callouts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Meetings List */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-cyan-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t.dashboard.upcomingMeetingsSection}
              </h3>
            </div>
            <button
              onClick={() => setActiveTab('meetings')}
              className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t.dashboard.viewAllMeetings}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingMeetings.length === 0 ? (
            <div className="py-10 text-center rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
              <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                {t.dashboard.noUpcomingMeetings}
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {t.dashboard.noUpcomingMeetingsSub}
              </p>
              <button
                onClick={() => {
                  setEditingMeeting(null);
                  setActiveTab('planner');
                }}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>{t.common.createMeeting}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingMeetings.slice(0, 3).map((mtg) => {
                const schedule = buildMeetingScheduleRows(mtg, {
                  timeFormat: settings.timeFormat,
                  dateFormat: settings.dateFormat,
                  language: settings.language,
                });
                return (
                  <div
                    key={mtg.id}
                    onClick={() => setActiveTab('meetings')}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/40 transition cursor-pointer"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">
                          {mtg.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {schedule.refCityName} • {schedule.refDateFormatted} •{' '}
                          <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">
                            {schedule.refStartTimeFormatted} -{' '}
                            {schedule.refEndTimeFormatted}
                          </span>{' '}
                          ({mtg.durationMinutes} {t.common.minutes})
                        </p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30">
                        {t.common.statusUpcoming}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                      </span>
                      {schedule.rows.map((r) => (
                        <span
                          key={r.participantId}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                        >
                          <span className="font-bold">{r.cityName}:</span>
                          <span className="font-mono text-cyan-600 dark:text-cyan-400 font-bold">
                            {r.localStartTime}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Feature Cards: Meeting Finder & Converter */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-cyan-950 text-white p-6 border border-cyan-500/30 flex flex-col justify-between shadow-lg">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
                <Sparkles className="w-5 h-5" />
              </div>
              <h4 className="text-base font-extrabold">
                {t.dashboard.quickFinderTitle}
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t.dashboard.quickFinderDesc}
              </p>
            </div>

            <button
              onClick={() => setActiveTab('finder')}
              className="mt-5 w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs shadow-md shadow-cyan-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t.dashboard.openFinderBtn}</span>
              <ArrowRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between shadow-xs">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-cyan-500">
                <RefreshCw className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {t.dashboard.quickConverterTitle}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.dashboard.quickConverterDesc}
              </p>
            </div>

            <button
              onClick={() => setActiveTab('converter')}
              className="mt-4 w-full py-2 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-cyan-500/50 text-slate-800 dark:text-slate-200 font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t.dashboard.openConverterBtn}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
