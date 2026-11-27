import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Check,
  Clock,
  Copy,
  Moon,
  Plus,
  Printer,
  RefreshCw,
  Sun,
  Trash2,
} from 'lucide-react';
import { DateTime } from 'luxon';
import { CityCombobox } from '../components/CityCombobox';
import { useApp } from '../context/AppContext';
import { getCityById } from '../data/cities';
import { printScheduleView } from '../services/exportService';
import {
  convertTimeAcrossCities,
  generate24HourTimeline,
} from '../services/timezoneService';

export const TimeConverter: React.FC = () => {
  const {
    settings,
    updateSettings,
    t,
    referenceCity,
    converterCityIds,
    addConverterCity,
    removeConverterCity,
    showToast,
  } = useApp();

  const isAr = settings.language === 'ar';

  const [sourceCityId, setSourceCityId] = useState<string>(referenceCity.id);
  const [dateISO, setDateISO] = useState<string>(() =>
    DateTime.now().setZone(referenceCity.timezone).toFormat('yyyy-MM-dd')
  );
  const [time24, setTime24] = useState<string>(() =>
    DateTime.now().setZone(referenceCity.timezone).toFormat('HH:mm')
  );
  const [cityToAddId, setCityToAddId] = useState<string>('london');
  const [copied, setCopied] = useState(false);

  const sourceCity = useMemo(() => getCityById(sourceCityId), [sourceCityId]);

  const targetCities = useMemo(
    () => converterCityIds.map((id) => getCityById(id)),
    [converterCityIds]
  );

  const conversion = useMemo(() => {
    return convertTimeAcrossCities(
      sourceCity,
      dateISO,
      time24,
      targetCities,
      {
        timeFormat: settings.timeFormat,
        dateFormat: settings.dateFormat,
        language: settings.language,
        workingHours: settings.workingHours,
      }
    );
  }, [
    sourceCity,
    dateISO,
    time24,
    targetCities,
    settings.timeFormat,
    settings.dateFormat,
    settings.language,
    settings.workingHours,
  ]);

  const allTimelineCities = useMemo(() => {
    const list = [sourceCity];
    for (const c of targetCities) {
      if (c.id !== sourceCity.id) list.push(c);
    }
    return list;
  }, [sourceCity, targetCities]);

  const timeline24 = useMemo(() => {
    return generate24HourTimeline(
      sourceCity,
      dateISO,
      allTimelineCities,
      settings.workingHours
    );
  }, [sourceCity, dateISO, allTimelineCities, settings.workingHours]);

  const handleSetNow = () => {
    const current = DateTime.now().setZone(sourceCity.timezone);
    setDateISO(current.toFormat('yyyy-MM-dd'));
    setTime24(current.toFormat('HH:mm'));
  };

  const handleAddTarget = () => {
    const res = addConverterCity(cityToAddId);
    if (!res.ok) {
      showToast(t.common.alreadyAdded);
      return;
    }
    const city = getCityById(cityToAddId);
    showToast(
      isAr
        ? `تمت إضافة ${city.nameAr} إلى المقارنة`
        : `Added ${city.nameEn} to comparison`
    );
  };

  const handleCopyResults = async () => {
    const src = conversion.sourceSnapshot;
    const lines = [
      isAr
        ? `🌍 تحويل التوقيت عبر TimeBridge`
        : `🌍 TimeBridge Time Zone Conversion`,
      isAr
        ? `المدينة المصدر: ${src.city.nameAr} (${src.city.timezone} • ${src.utcOffsetFormatted}) — ${src.localDateFormatted} | ${src.localTimeFormatted}`
        : `Source: ${src.city.nameEn} (${src.city.timezone} • ${src.utcOffsetFormatted}) — ${src.localDateFormatted} | ${src.localTimeFormatted}`,
      '----------------------------------------',
      ...conversion.targetSnapshots.map((snap) => {
        const name = isAr ? snap.city.nameAr : snap.city.nameEn;
        const country = isAr ? snap.city.countryAr : snap.city.countryEn;
        const rel = isAr
          ? snap.offsetHoursFormattedAr
          : snap.offsetHoursFormattedEn;
        return `${snap.city.flag} ${name} (${country} • ${snap.utcOffsetFormatted} | ${rel}): ${snap.localTimeFormatted} — ${snap.localDateFormatted}`;
      }),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      showToast(t.common.copied);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast(t.common.copied);
    }
  };

  const selectedHourNum = Number(time24.split(':')[0] || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <RefreshCw className="w-7 h-7 text-cyan-500" />
            <span>{t.converter.title}</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.converter.subtitle}
          </p>
        </div>

        {/* 12h/24h toggle, copy, print */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex rounded-xl p-1 bg-slate-200/70 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700">
            <button
              onClick={() => updateSettings({ timeFormat: '12h' })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                settings.timeFormat === '12h'
                  ? 'bg-cyan-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.converter.format12h}
            </button>
            <button
              onClick={() => updateSettings({ timeFormat: '24h' })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                settings.timeFormat === '24h'
                  ? 'bg-cyan-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.converter.format24h}
            </button>
          </div>

          <button
            onClick={handleCopyResults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition cursor-pointer shadow-xs"
          >
            {copied ? (
              <Check className="w-4 h-4" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{t.converter.copyResults}</span>
          </button>

          <button
            onClick={printScheduleView}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-cyan-500" />
            <span>{t.common.print}</span>
          </button>
        </div>
      </div>

      {/* Structured 2-Step Converter Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Step 1: Source Time */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center text-xs font-extrabold">
              1
            </span>
            <span>{t.converter.step1Title}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
            <div className="sm:col-span-12">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {t.converter.sourceCityLabel}
              </label>
              <CityCombobox
                value={sourceCityId}
                onChange={setSourceCityId}
                language={settings.language}
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {t.converter.dateLabel}
              </label>
              <input
                type="date"
                value={dateISO}
                onChange={(e) => setDateISO(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {t.converter.timeLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={time24}
                  onChange={(e) => setTime24(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={handleSetNow}
                  className="px-3 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 text-xs font-bold shrink-0 transition cursor-pointer"
                >
                  {t.converter.nowBtn}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Step 2: Add Destinations */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-extrabold">
                2
              </span>
              <span>{t.converter.step2Title}</span>
            </h3>

            <div className="mt-4 space-y-2">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                {t.converter.addTargetCity}
              </label>
              <div className="flex items-center gap-2">
                <CityCombobox
                  value={cityToAddId}
                  onChange={setCityToAddId}
                  language={settings.language}
                  disabledCityIds={[sourceCityId, ...converterCityIds]}
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={handleAddTarget}
                  className="p-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shrink-0 transition cursor-pointer shadow-xs"
                  title={t.converter.addTargetCity}
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            {converterCityIds.length}{' '}
            {isAr ? 'مدن مضافة للمقارنة' : 'destination cities in comparison'}
          </p>
        </div>
      </div>

      {/* DST Alert Warning */}
      {conversion.dstStatus.status !== 'none' && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-xs font-bold">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" />
          <span>
            {isAr
              ? conversion.dstStatus.messageAr
              : conversion.dstStatus.messageEn}
          </span>
        </div>
      )}

      {/* Comparison Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden print-container">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
            <Clock className="w-5 h-5 text-cyan-500" />
            <span>{t.converter.comparisonTableTitle}</span>
          </h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {conversion.sourceSnapshot.localDateFormatted} •{' '}
            {conversion.sourceSnapshot.localTimeFormatted}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-slate-50 dark:bg-slate-950/80 text-xs uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">
                  {isAr ? 'المدينة والدولة' : 'City & Country'}
                </th>
                <th className="py-3.5 px-4">
                  {isAr ? 'المنطقة الزمنية (IANA)' : 'IANA Time Zone'}
                </th>
                <th className="py-3.5 px-4">
                  {isAr ? 'فارق التوقيت' : 'Relative Offset'}
                </th>
                <th className="py-3.5 px-4">
                  {isAr ? 'الوقت المحلي' : 'Local Time'}
                </th>
                <th className="py-3.5 px-4">
                  {isAr ? 'التاريخ المحلي' : 'Local Date'}
                </th>
                <th className="py-3.5 px-4">
                  {isAr ? 'حالة الوقت' : 'Period Status'}
                </th>
                <th className="py-3.5 px-4 no-print text-center">
                  {t.common.actions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
              {[conversion.sourceSnapshot, ...conversion.targetSnapshots].map(
                (snap, idx) => {
                  const isSource = idx === 0;
                  const dayDiffBadge =
                    snap.dayDifferenceFromRef > 0
                      ? t.common.nextDay
                      : snap.dayDifferenceFromRef < 0
                      ? t.common.prevDay
                      : t.common.sameDay;

                  return (
                    <tr
                      key={`${snap.city.id}-${idx}`}
                      className={
                        isSource
                          ? 'bg-cyan-500/10 dark:bg-cyan-500/10 font-semibold'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 transition'
                      }
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl shrink-0">{snap.city.flag}</span>
                          <div className="truncate">
                            <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                              <span>
                                {isAr ? snap.city.nameAr : snap.city.nameEn}
                              </span>
                              {isSource && (
                                <span className="px-2 py-0.5 text-[10px] rounded-full bg-cyan-500 text-slate-950 font-extrabold shrink-0">
                                  {isAr ? 'المصدر' : 'Source'}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {isAr ? snap.city.countryAr : snap.city.countryEn}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs">
                        <div className="text-slate-700 dark:text-slate-300">
                          {snap.city.timezone}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-cyan-600 dark:text-cyan-400 font-bold">
                            {snap.utcOffsetFormatted}
                          </span>
                          {snap.isDST && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-bold">
                              DST
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold">
                          {isAr
                            ? snap.offsetHoursFormattedAr
                            : snap.offsetHoursFormattedEn}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className="text-lg font-extrabold font-mono text-cyan-600 dark:text-cyan-400 tabular-nums"
                          dir="ltr"
                        >
                          {snap.localTimeFormatted}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {snap.localDateFormatted}
                        </div>
                        {snap.dayDifferenceFromRef !== 0 && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300">
                            {dayDiffBadge}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                            snap.isWorkingHour
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : snap.isDaylight
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                          }`}
                        >
                          {snap.isWorkingHour ? (
                            <Briefcase className="w-3.5 h-3.5" />
                          ) : snap.isDaylight ? (
                            <Sun className="w-3.5 h-3.5" />
                          ) : (
                            <Moon className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {snap.isWorkingHour
                              ? t.common.workHours
                              : snap.isDaylight
                              ? t.common.day
                              : t.common.night}
                          </span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center no-print">
                        {!isSource ? (
                          <button
                            type="button"
                            onClick={() => removeConverterCity(snap.city.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                            title={t.common.delete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                }
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive 24-Hour Visual Timeline Strip */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t.converter.visualTimelineTitle}
            </h3>
            <p className="text-xs text-slate-500">
              {t.converter.visualTimelineHint}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-emerald-500/30 border border-emerald-500"></span>
              <span>{t.common.workHours}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-amber-500/30 border border-amber-500"></span>
              <span>{t.common.day}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-indigo-950 border border-indigo-700"></span>
              <span>{t.common.night}</span>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[840px] space-y-2">
            {timeline24.map((row) => (
              <div
                key={row.city.id}
                className="flex items-center gap-3 py-1.5 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60"
              >
                <div className="w-40 shrink-0 flex items-center gap-2 truncate">
                  <span className="text-lg">{row.city.flag}</span>
                  <div className="truncate">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {isAr ? row.city.nameAr : row.city.nameEn}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">
                      {row.city.timezone}
                    </div>
                  </div>
                </div>

                <div
                  className="flex-1 grid gap-1"
                  style={{
                    gridTemplateColumns: 'repeat(24, minmax(0, 1fr))',
                  }}
                >
                  {row.hours.map((cell) => {
                    const isSelected = cell.sourceHour === selectedHourNum;
                    return (
                      <button
                        key={cell.sourceHour}
                        onClick={() =>
                          setTime24(
                            `${String(cell.sourceHour).padStart(2, '0')}:00`
                          )
                        }
                        className={`py-2 rounded-lg text-center font-mono text-[11px] font-bold transition cursor-pointer border tabular-nums ${
                          isSelected
                            ? 'ring-2 ring-cyan-400 border-cyan-400 bg-cyan-500 text-slate-950 scale-105 z-10'
                            : cell.isWorkingHour
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/30'
                            : cell.isDaylight
                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25'
                            : 'bg-slate-200/70 dark:bg-slate-900 border-slate-300/60 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-300/60'
                        }`}
                        title={`${
                          isAr ? row.city.nameAr : row.city.nameEn
                        }: ${cell.localTimeLabel}`}
                      >
                        {String(cell.localHour).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
