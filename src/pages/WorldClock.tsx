import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Briefcase,
  Globe,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Star,
  Sun,
  Trash2,
} from 'lucide-react';
import { CityCombobox } from '../components/CityCombobox';
import { useApp } from '../context/AppContext';
import { DEFAULT_WORLD_CLOCK_IDS, getCityById } from '../data/cities';
import { saveWorldClockCities } from '../services/storageService';
import { getCityTimeSnapshot } from '../services/timezoneService';

export const WorldClock: React.FC = () => {
  const {
    now,
    settings,
    updateSettings,
    t,
    referenceCity,
    worldClockCityIds,
    addWorldClockCity,
    removeWorldClockCity,
    moveWorldClockCity,
    showToast,
  } = useApp();

  const [selectedCityId, setSelectedCityId] = useState<string>('london');
  const [filterQuery, setFilterQuery] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const isAr = settings.language === 'ar';

  const snapshots = useMemo(() => {
    return worldClockCityIds.map((id) => {
      const city = getCityById(id);
      return getCityTimeSnapshot(city, now, referenceCity, {
        timeFormat: settings.timeFormat,
        dateFormat: settings.dateFormat,
        language: settings.language,
        workingHours: settings.workingHours,
        includeSeconds: true,
      });
    });
  }, [
    worldClockCityIds,
    now,
    referenceCity,
    settings.timeFormat,
    settings.dateFormat,
    settings.language,
    settings.workingHours,
  ]);

  const filteredSnapshots = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return snapshots;
    return snapshots.filter(
      (s) =>
        s.city.nameAr.toLowerCase().includes(q) ||
        s.city.nameEn.toLowerCase().includes(q) ||
        s.city.countryAr.toLowerCase().includes(q) ||
        s.city.countryEn.toLowerCase().includes(q) ||
        s.city.timezone.toLowerCase().includes(q)
    );
  }, [snapshots, filterQuery]);

  const handleAddCity = () => {
    const res = addWorldClockCity(selectedCityId);
    if (!res.ok && res.reason === 'duplicate') {
      setErrorBanner(t.worldClock.duplicateWarning);
      setTimeout(() => setErrorBanner(null), 3500);
      return;
    }
    setErrorBanner(null);
    const city = getCityById(selectedCityId);
    showToast(
      isAr
        ? `تمت إضافة ${city.nameAr} إلى الساعة العالمية`
        : `Added ${city.nameEn} to World Clock`
    );
  };

  const handleRestoreDefaults = () => {
    DEFAULT_WORLD_CLOCK_IDS.forEach((id) => addWorldClockCity(id));
    saveWorldClockCities(DEFAULT_WORLD_CLOCK_IDS);
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Globe className="w-7 h-7 text-cyan-500" />
            <span>{t.worldClock.title}</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.worldClock.subtitle}
          </p>
        </div>

        {/* Reference City Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-xs">
          <Star className="w-4 h-4 text-cyan-500 fill-cyan-500" />
          <span className="text-slate-600 dark:text-slate-300">
            {t.common.referenceCity}:
          </span>
          <span className="font-bold text-slate-900 dark:text-white">
            {referenceCity.flag}{' '}
            {isAr ? referenceCity.nameAr : referenceCity.nameEn}
          </span>
        </div>
      </div>

      {/* City Addition Bar & Watchlist Search Bar */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-7">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.worldClock.addCityTitle}
            </label>
            <div className="flex items-center gap-2">
              <CityCombobox
                value={selectedCityId}
                onChange={setSelectedCityId}
                language={settings.language}
                disabledCityIds={worldClockCityIds}
                className="flex-1"
              />
              <button
                type="button"
                onClick={handleAddCity}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shrink-0 transition shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.common.addCity}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {t.worldClock.addCityHint}
            </p>
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {isAr ? 'تصفية قائمتك الحالية' : 'Filter Current Watchlist'}
            </label>
            <div className="relative">
              <Search
                className={`w-4 h-4 text-slate-400 absolute top-3 ${
                  isAr ? 'right-3' : 'left-3'
                }`}
              />
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder={t.worldClock.filterWatchlistPlaceholder}
                className={`w-full py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 ${
                  isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
                }`}
              />
            </div>
          </div>
        </div>

        {errorBanner && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}
      </div>

      {/* World Clocks Cards Grid */}
      {filteredSnapshots.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 space-y-3">
          <Globe className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-slate-800 dark:text-slate-200 font-bold text-sm">
            {t.worldClock.emptyClocks}
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {t.worldClock.emptyClocksSub}
          </p>
          <button
            onClick={handleRestoreDefaults}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.worldClock.restoreDefaultCitiesBtn}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredSnapshots.map((snap, index) => {
            const isRef = snap.city.id === referenceCity.id;
            const dayDiffBadge =
              snap.dayDifferenceFromRef > 0
                ? t.common.nextDay
                : snap.dayDifferenceFromRef < 0
                ? t.common.prevDay
                : t.common.sameDay;

            // Hour progress percentage through the 24-hour cycle
            const dayProgressPercent = Math.round(
              ((snap.hour24 * 60 + snap.minute) / 1440) * 100
            );

            return (
              <div
                key={snap.city.id}
                className={`relative rounded-2xl bg-white dark:bg-slate-900 border p-5 transition-all shadow-xs flex flex-col justify-between ${
                  isRef
                    ? 'border-cyan-500 ring-2 ring-cyan-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-cyan-500/40'
                }`}
              >
                <div>
                  {/* Top Bar: Flag, City, Country, Reorder/Delete */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-3xl shrink-0">{snap.city.flag}</span>
                      <div className="truncate">
                        <div className="flex items-center gap-1.5 truncate">
                          <h4 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                            {isAr ? snap.city.nameAr : snap.city.nameEn}
                          </h4>
                          {isRef && (
                            <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30 shrink-0">
                              {t.common.referenceCity}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {isAr ? snap.city.countryAr : snap.city.countryEn}
                        </p>
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      {!isRef && (
                        <button
                          onClick={() =>
                            updateSettings({ defaultCityId: snap.city.id })
                          }
                          title={t.worldClock.setAsReference}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => moveWorldClockCity(snap.city.id, 'up')}
                        disabled={index === 0}
                        title={t.worldClock.moveUp}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-25 transition cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => moveWorldClockCity(snap.city.id, 'down')}
                        disabled={index === filteredSnapshots.length - 1}
                        title={t.worldClock.moveDown}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-25 transition cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => removeWorldClockCity(snap.city.id)}
                        title={t.worldClock.removeCity}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Badges Bar: Timezone, UTC offset, Relative Offset, DST */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                      {snap.city.timezone}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 font-mono text-[11px] font-bold">
                      {snap.utcOffsetFormatted}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold">
                      {isAr
                        ? snap.offsetHoursFormattedAr
                        : snap.offsetHoursFormattedEn}
                    </span>
                    {snap.isDST && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold">
                        {t.common.dstActive}
                      </span>
                    )}
                  </div>
                </div>

                {/* Big Clock Display */}
                <div className="my-3.5 py-3 px-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div
                    className="text-3xl font-extrabold font-mono tracking-wider text-slate-900 dark:text-white tabular-nums"
                    dir="ltr"
                  >
                    {snap.localTimeFormatted}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                      snap.isDaylight
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    }`}
                  >
                    {snap.isDaylight ? (
                      <Sun className="w-3.5 h-3.5 text-amber-500" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-indigo-400" />
                    )}
                    <span>
                      {snap.isDaylight ? t.common.day : t.common.night}
                    </span>
                  </span>
                </div>

                {/* 24h Day Progress Bar */}
                <div className="mb-3 space-y-1">
                  <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        snap.isWorkingHour
                          ? 'bg-emerald-500'
                          : snap.isDaylight
                          ? 'bg-amber-400'
                          : 'bg-indigo-500'
                      }`}
                      style={{ width: `${dayProgressPercent}%` }}
                    />
                  </div>
                </div>

                {/* Footer: Date & Working Hours */}
                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {snap.localDateFormatted}
                    </span>
                    {snap.dayDifferenceFromRef !== 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-bold text-[10px]">
                        {dayDiffBadge}
                      </span>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 font-bold ${
                      snap.isWorkingHour
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>
                      {snap.isWorkingHour
                        ? t.common.workHours
                        : t.common.offHours}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
