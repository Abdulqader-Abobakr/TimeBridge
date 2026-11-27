import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Filter,
  Info,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { DateTime } from 'luxon';
import { CityCombobox } from '../components/CityCombobox';
import { useApp } from '../context/AppContext';
import { CITIES_DATABASE } from '../data/cities';
import { findOptimalMeetingTimes } from '../services/meetingFinderService';
import { FinderParticipantConfig } from '../types';

export const MeetingFinder: React.FC = () => {
  const { settings, t, referenceCity, scheduleFromFinderSlot, showToast } =
    useApp();

  const isAr = settings.language === 'ar';

  const [startDateISO, setStartDateISO] = useState(() =>
    DateTime.now().plus({ days: 1 }).toFormat('yyyy-MM-dd')
  );
  const [endDateISO, setEndDateISO] = useState(() =>
    DateTime.now().plus({ days: 3 }).toFormat('yyyy-MM-dd')
  );
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [refCityId, setRefCityId] = useState(referenceCity.id);
  const [filterIdealOnly, setFilterIdealOnly] = useState(false);

  const [participants, setParticipants] = useState<FinderParticipantConfig[]>(
    () => [
      {
        id: 'fp-1',
        label: isAr ? 'فريق الرياض' : 'Riyadh Team',
        cityId: 'riyadh',
        workingHours: { startHour: 9, endHour: 17 },
      },
      {
        id: 'fp-2',
        label: isAr ? 'فريق دبي' : 'Dubai Team',
        cityId: 'dubai',
        workingHours: { startHour: 9, endHour: 18 },
      },
      {
        id: 'fp-3',
        label: isAr ? 'فريق لندن' : 'London Team',
        cityId: 'london',
        workingHours: { startHour: 9, endHour: 17 },
      },
      {
        id: 'fp-4',
        label: isAr ? 'فريق نيويورك' : 'New York Team',
        cityId: 'new-york',
        workingHours: { startHour: 8, endHour: 17 },
      },
    ]
  );

  const rawSuggestions = useMemo(() => {
    return findOptimalMeetingTimes({
      participants,
      referenceCityId: refCityId,
      startDateISO,
      endDateISO,
      durationMinutes,
      stepMinutes: 30,
      maxResults: 24,
      timeFormat: settings.timeFormat,
      dateFormat: settings.dateFormat,
      language: settings.language,
    });
  }, [
    participants,
    refCityId,
    startDateISO,
    endDateISO,
    durationMinutes,
    settings.timeFormat,
    settings.dateFormat,
    settings.language,
  ]);

  const suggestions = useMemo(() => {
    if (!filterIdealOnly) return rawSuggestions;
    return rawSuggestions.filter(
      (s) => s.suitabilityLevel === 'ideal' || s.suitabilityLevel === 'good'
    );
  }, [rawSuggestions, filterIdealOnly]);

  const handleAddParticipant = () => {
    const nextCity =
      CITIES_DATABASE.find(
        (c) => !participants.some((p) => p.cityId === c.id)
      ) || CITIES_DATABASE[0];

    setParticipants((prev) => [
      ...prev,
      {
        id: `fp-${Date.now()}-${prev.length}`,
        label: isAr ? `فريق ${nextCity.nameAr}` : `${nextCity.nameEn} Team`,
        cityId: nextCity.id,
        workingHours: { ...settings.workingHours },
      },
    ]);
  };

  const handleUpdateParticipant = (
    id: string,
    patch: Partial<FinderParticipantConfig>
  ) => {
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Sparkles className="w-7 h-7 text-cyan-500" />
            <span>{t.finder.title}</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.finder.subtitle}
          </p>
        </div>
      </div>

      {/* Explanatory Info Card */}
      <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-start gap-3">
        <Info className="w-5 h-5 text-cyan-500 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <div className="font-extrabold text-cyan-900 dark:text-cyan-300">
            {t.finder.scoringMethodologyTitle}
          </div>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
            {t.finder.scoringMethodologyDesc}
          </p>
        </div>
      </div>

      {/* Step 1 & 2 Config Panel */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <span className="w-6 h-6 rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center text-xs font-extrabold">
            1
          </span>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {t.finder.configTitle}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              {t.finder.startDateLabel}
            </label>
            <input
              type="date"
              value={startDateISO}
              onChange={(e) => setStartDateISO(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              {t.finder.endDateLabel}
            </label>
            <input
              type="date"
              value={endDateISO}
              min={startDateISO}
              onChange={(e) => setEndDateISO(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              {t.finder.durationLabel}
            </label>
            <select
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-900 dark:text-white"
            >
              {[15, 30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} {t.common.minutes}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              {t.finder.referenceCityLabel}
            </label>
            <CityCombobox
              value={refCityId}
              onChange={setRefCityId}
              language={settings.language}
            />
          </div>
        </div>

        {/* Participating Cities List */}
        <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-500" />
              <span>{t.finder.participantsListTitle}</span>
            </h4>
            <button
              type="button"
              onClick={handleAddParticipant}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.finder.addCityParticipantBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {participants.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <input
                    type="text"
                    value={p.label}
                    onChange={(e) =>
                      handleUpdateParticipant(p.id, { label: e.target.value })
                    }
                    className="w-28 sm:w-32 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                  />
                  <CityCombobox
                    value={p.cityId}
                    onChange={(cityId) =>
                      handleUpdateParticipant(p.id, { cityId })
                    }
                    language={settings.language}
                    size="sm"
                    className="flex-1"
                  />
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <Briefcase className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                  <select
                    value={p.workingHours.startHour}
                    onChange={(e) =>
                      handleUpdateParticipant(p.id, {
                        workingHours: {
                          ...p.workingHours,
                          startHour: Number(e.target.value),
                        },
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs"
                  >
                    {Array.from({ length: 24 }, (_, h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                  <span>—</span>
                  <select
                    value={p.workingHours.endHour}
                    onChange={(e) =>
                      handleUpdateParticipant(p.id, {
                        workingHours: {
                          ...p.workingHours,
                          endHour: Number(e.target.value),
                        },
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs"
                  >
                    {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleRemoveParticipant(p.id)}
                    disabled={participants.length <= 1}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 disabled:opacity-25 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ranked Suggestions Results List */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-cyan-500" />
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {t.finder.resultsTitle}
            </h3>
            <span className="text-xs font-bold text-slate-400">
              ({suggestions.length})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilterIdealOnly(!filterIdealOnly)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                filterIdealOnly
                  ? 'bg-cyan-500 text-slate-950 border-cyan-500 shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>
                {filterIdealOnly
                  ? t.finder.filterIdealOnly
                  : t.finder.filterAllSlots}
              </span>
            </button>
          </div>
        </div>

        {suggestions.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 space-y-2">
            <p className="font-bold text-sm text-slate-800 dark:text-slate-200">
              {isAr
                ? 'لم يتم العثور على مواعيد مثالية ضمن هذا النطاق'
                : 'No slots match the active filter criteria'}
            </p>
            <p className="text-xs text-slate-400">
              {isAr
                ? 'جرّب توسيع نطاق التواريخ أو تفعيل عرض جميع الاقتراحات.'
                : 'Try expanding the date range or viewing all suggestions.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {suggestions.map((slot, index) => {
              const isTop = index === 0;
              const badgeText =
                slot.suitabilityLevel === 'ideal'
                  ? t.finder.idealMatch
                  : slot.suitabilityLevel === 'good'
                  ? t.finder.goodMatch
                  : slot.suitabilityLevel === 'fair'
                  ? t.finder.fairMatch
                  : t.finder.poorMatch;

              const badgeColor =
                slot.suitabilityLevel === 'ideal'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : slot.suitabilityLevel === 'good'
                  ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
                  : slot.suitabilityLevel === 'fair'
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';

              return (
                <div
                  key={slot.id}
                  className={`rounded-2xl bg-white dark:bg-slate-900 border p-5 transition shadow-xs flex flex-col justify-between ${
                    isTop
                      ? 'border-cyan-500 ring-2 ring-cyan-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-cyan-500/40'
                  }`}
                >
                  <div>
                    {/* Top Bar: Rank, Reference Time, Score & Work Hours Count */}
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 font-extrabold text-xs">
                            #{index + 1}
                          </span>
                          <span
                            className="text-lg font-extrabold font-mono text-slate-900 dark:text-white tabular-nums"
                            dir="ltr"
                          >
                            {slot.refStartFormatted} - {slot.refEndFormatted}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                          <span>{slot.refDateFormatted}</span>
                          <span>•</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeColor}`}
                          >
                            {badgeText}
                          </span>
                        </div>
                      </div>

                      {/* Score Badge */}
                      <div className="flex flex-col items-end">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">
                            {t.finder.scoreLabel}:
                          </span>
                          <span
                            className={`text-lg font-extrabold font-mono tabular-nums ${
                              slot.totalScore >= 85
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : slot.totalScore >= 65
                                ? 'text-cyan-600 dark:text-cyan-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {slot.totalScore}%
                          </span>
                        </div>
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                          <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                            {slot.inWorkingHoursCount} /{' '}
                            {slot.totalParticipants}
                          </span>{' '}
                          {t.finder.inWorkHoursBadge}
                        </div>
                      </div>
                    </div>

                    {/* Participant Breakdown */}
                    <div className="my-3.5 space-y-2">
                      {slot.participantDetails.map((detail) => (
                        <div
                          key={detail.participantId}
                          className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-base shrink-0">
                              {detail.city.flag}
                            </span>
                            <div className="truncate">
                              <span className="font-extrabold text-slate-900 dark:text-white">
                                {detail.label}
                              </span>
                              <span className="text-slate-400 mx-1">•</span>
                              <span className="text-slate-500 dark:text-slate-400">
                                {isAr
                                  ? detail.city.nameAr
                                  : detail.city.nameEn}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums"
                              dir="ltr"
                            >
                              {detail.localStartFormatted} -{' '}
                              {detail.localEndFormatted}
                            </span>

                            {detail.dayDiffFromRef !== 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-bold text-[10px]">
                                {detail.dayDiffFromRef > 0 ? '+1d' : '-1d'}
                              </span>
                            )}

                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                detail.status === 'work'
                                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                                  : detail.status === 'Acceptable'
                                  ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                                  : 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                              }`}
                              title={
                                detail.status === 'work'
                                  ? t.common.workHours
                                  : detail.status === 'Acceptable'
                                  ? t.common.offHours
                                  : t.common.night
                              }
                            >
                              {detail.status === 'work' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : detail.status === 'Acceptable' ? (
                                <Sun className="w-3.5 h-3.5" />
                              ) : (
                                <Moon className="w-3.5 h-3.5" />
                              )}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action: Transfer slot to planner */}
                  <button
                    type="button"
                    onClick={() => {
                      scheduleFromFinderSlot(
                        slot,
                        refCityId,
                        durationMinutes
                      );
                      showToast(
                        isAr
                          ? 'تم تحميل الموعد في منظم الاجتماعات!'
                          : 'Loaded slot into Meeting Planner!'
                      );
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-cyan-500/15 hover:bg-cyan-500 text-cyan-700 dark:text-cyan-300 hover:text-slate-950 font-bold text-xs border border-cyan-500/30 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CalendarPlus className="w-4 h-4" />
                    <span>{t.finder.scheduleThisSlotBtn}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
