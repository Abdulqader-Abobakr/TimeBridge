import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Globe,
  Moon,
  Plus,
  Save,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { DateTime } from 'luxon';
import { CityCombobox } from '../components/CityCombobox';
import { useApp } from '../context/AppContext';
import { CITIES_DATABASE, getCityById } from '../data/cities';
import {
  detectDstTransitionStatus,
  formatTimeByPreference,
  getCityTimeSnapshot,
} from '../services/timezoneService';
import { Meeting, Participant } from '../types';

export const MeetingPlanner: React.FC = () => {
  const {
    settings,
    t,
    referenceCity,
    editingMeeting,
    setEditingMeeting,
    plannerPrefill,
    setPlannerPrefill,
    saveOrUpdateMeeting,
    setActiveTab,
    showToast,
  } = useApp();

  const isAr = settings.language === 'ar';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dateISO, setDateISO] = useState(() =>
    DateTime.now().plus({ days: 1 }).toFormat('yyyy-MM-dd')
  );
  const [startTime24, setStartTime24] = useState('14:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [refCityId, setRefCityId] = useState(referenceCity.id);
  const [participants, setParticipants] = useState<Participant[]>(() => [
    {
      id: 'p-init-1',
      name: isAr ? 'منسق الاجتماع' : 'Meeting Host',
      role: isAr ? 'الإدارة' : 'Host',
      cityId: referenceCity.id,
      workingHours: { ...settings.workingHours },
    },
    {
      id: 'p-init-2',
      name: isAr ? 'فريق لندن' : 'London Team',
      role: 'Engineering',
      cityId: 'london',
      workingHours: { startHour: 9, endHour: 17 },
    },
    {
      id: 'p-init-3',
      name: isAr ? 'فريق نيويورك' : 'New York Team',
      role: 'Product',
      cityId: 'new-york',
      workingHours: { startHour: 9, endHour: 17 },
    },
  ]);

  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (editingMeeting) {
      setTitle(editingMeeting.title);
      setDescription(editingMeeting.description || '');
      setDateISO(editingMeeting.dateISO);
      setStartTime24(editingMeeting.startTime24);
      setDurationMinutes(editingMeeting.durationMinutes);
      setRefCityId(editingMeeting.referenceCityId);
      setParticipants(editingMeeting.participants);
    } else if (plannerPrefill) {
      setTitle(
        isAr
          ? 'اجتماع مشترك عبر المناطق الزمنية'
          : 'Cross-Timezone Team Sync'
      );
      setDescription('');
      setDateISO(plannerPrefill.dateISO);
      setStartTime24(plannerPrefill.startTime24);
      setDurationMinutes(plannerPrefill.durationMinutes);
      setRefCityId(plannerPrefill.referenceCityId);
      setParticipants(
        plannerPrefill.participants.map((p, idx) => ({
          id: `p-prefill-${idx}-${Date.now()}`,
          name: p.name,
          role: '',
          cityId: p.cityId,
          workingHours: p.workingHours,
        }))
      );
      setPlannerPrefill(null);
    }
  }, [editingMeeting, plannerPrefill, isAr, setPlannerPrefill]);

  const refCity = useMemo(() => getCityById(refCityId), [refCityId]);

  const dstStatus = useMemo(
    () => detectDstTransitionStatus(dateISO, startTime24, refCity.timezone),
    [dateISO, startTime24, refCity.timezone]
  );

  const participantPreviews = useMemo(() => {
    const startRef = dstStatus.resolvedDateTime;
    const endRef = startRef.plus({ minutes: durationMinutes });

    return participants.map((p) => {
      const city = getCityById(p.cityId);
      const snap = getCityTimeSnapshot(city, startRef, refCity, {
        timeFormat: settings.timeFormat,
        dateFormat: settings.dateFormat,
        language: settings.language,
        workingHours: p.workingHours,
      });
      const localEnd = endRef.setZone(city.timezone);
      const startHourFloat = snap.hour24 + snap.minute / 60;
      const endHourFloat = startHourFloat + durationMinutes / 60;
      const isEntireMeetingInWorkHours =
        startHourFloat >= p.workingHours.startHour &&
        endHourFloat <= p.workingHours.endHour;

      return {
        participant: p,
        city,
        snap,
        localEndFormatted: formatTimeByPreference(
          localEnd,
          settings.timeFormat,
          settings.language
        ),
        isEntireMeetingInWorkHours,
      };
    });
  }, [
    participants,
    dstStatus.resolvedDateTime,
    durationMinutes,
    refCity,
    settings.timeFormat,
    settings.dateFormat,
    settings.language,
  ]);

  const inWorkHoursCount = participantPreviews.filter(
    (p) => p.isEntireMeetingInWorkHours
  ).length;

  const handleAddParticipant = () => {
    const nextCity =
      CITIES_DATABASE.find(
        (c) => !participants.some((p) => p.cityId === c.id)
      ) || CITIES_DATABASE[0];

    setParticipants((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}-${prev.length}`,
        name: isAr
          ? `مشارك ${prev.length + 1}`
          : `Participant ${prev.length + 1}`,
        role: '',
        cityId: nextCity.id,
        workingHours: { ...settings.workingHours },
      },
    ]);
  };

  const handleUpdateParticipant = (
    id: string,
    patch: Partial<Participant>
  ) => {
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setValidationError(t.planner.validationTitleRequired);
      return;
    }
    if (participants.length === 0) {
      setValidationError(t.planner.validationParticipantsRequired);
      return;
    }
    if (durationMinutes < 15 || durationMinutes > 480) {
      setValidationError(t.planner.validationInvalidDuration);
      return;
    }

    // Check invalid work hours (start >= end)
    const invalidWorkHours = participants.some(
      (p) => p.workingHours.startHour >= p.workingHours.endHour
    );
    if (invalidWorkHours) {
      setValidationError(t.planner.validationWorkHours);
      return;
    }

    setValidationError(null);

    const meetingToSave: Meeting = {
      id: editingMeeting ? editingMeeting.id : `mtg-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || undefined,
      dateISO,
      startTime24,
      durationMinutes,
      referenceCityId: refCityId,
      participants: participants.map((p) => ({
        ...p,
        name: p.name.trim() || (isAr ? 'مشارك' : 'Participant'),
      })),
      status: editingMeeting ? editingMeeting.status : 'upcoming',
      createdAt: editingMeeting
        ? editingMeeting.createdAt
        : DateTime.now().toISO() || '',
    };

    saveOrUpdateMeeting(meetingToSave);
    setEditingMeeting(null);
    showToast(
      isAr ? 'تم حفظ جدول الاجتماع بنجاح!' : 'Meeting saved successfully!'
    );
    setActiveTab('meetings');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <CalendarClock className="w-7 h-7 text-cyan-500" />
            <span>
              {editingMeeting ? t.planner.editTitle : t.planner.title}
            </span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.planner.subtitle}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Form: 3 Structured Steps */}
        <div className="xl:col-span-7 space-y-6">
          {validationError && (
            <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Step 1: Meeting Details */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center text-xs font-extrabold">
                1
              </span>
              <span>{t.planner.step1Title}</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.planner.meetingTitleLabel} *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.planner.meetingTitlePlaceholder}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.planner.descriptionLabel}
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.planner.descriptionPlaceholder}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Step 2: Date, Time & Reference Zone */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-extrabold">
                2
              </span>
              <span>{t.planner.step2Title}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.planner.referenceCityLabel}
                </label>
                <CityCombobox
                  value={refCityId}
                  onChange={setRefCityId}
                  language={settings.language}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.planner.dateLabel}
                </label>
                <input
                  type="date"
                  value={dateISO}
                  onChange={(e) => setDateISO(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.planner.startTimeLabel}
                </label>
                <input
                  type="time"
                  value={startTime24}
                  onChange={(e) => setStartTime24(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.planner.durationLabel}
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[15, 30, 45, 60, 90, 120].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDurationMinutes(m)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        durationMinutes === m
                          ? 'bg-cyan-500 text-slate-950 border-cyan-500 font-extrabold shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {m} {t.common.minutes}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Participants */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-extrabold">
                  3
                </span>
                <span>{t.planner.participantsTitle}</span>
              </h3>
              <button
                type="button"
                onClick={handleAddParticipant}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.planner.addParticipantBtn}</span>
              </button>
            </div>

            <div className="space-y-3">
              {participants.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={p.name}
                        onChange={(e) =>
                          handleUpdateParticipant(p.id, { name: e.target.value })
                        }
                        placeholder={t.planner.participantNamePlaceholder}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <CityCombobox
                        value={p.cityId}
                        onChange={(cityId) =>
                          handleUpdateParticipant(p.id, { cityId })
                        }
                        language={settings.language}
                        size="sm"
                      />
                    </div>

                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(p.id)}
                        disabled={participants.length <= 1}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 disabled:opacity-25 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Preferred Work Hours */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {t.planner.workHoursLabel}:
                    </span>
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
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
              {editingMeeting && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingMeeting(null);
                    setActiveTab('meetings');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  {t.common.cancel}
                </button>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-extrabold text-sm shadow-lg shadow-cyan-500/25 transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>
                  {editingMeeting
                    ? t.planner.updateMeetingBtn
                    : t.planner.saveMeetingBtn}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Preview Column: Sticky Summary & Participant Local Times */}
        <div className="xl:col-span-5 space-y-4 xl:sticky xl:top-20">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-cyan-500" />
                  <span>{t.planner.previewTitle}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {t.planner.previewSubtitle}
                </p>
              </div>

              <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-mono text-xs font-extrabold shrink-0">
                {durationMinutes} {t.common.minutes}
              </span>
            </div>

            {/* Overlap Compatibility Metric */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {t.planner.compatibilitySummary}
              </span>
              <span
                className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                  inWorkHoursCount === participants.length
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : inWorkHoursCount > 0
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {inWorkHoursCount} / {participants.length}{' '}
                {t.common.workHours}
              </span>
            </div>

            {/* Participants Local Breakdown Cards */}
            <div className="space-y-3 max-h-[440px] overflow-y-auto pr-1">
              {participantPreviews.map(
                ({
                  participant,
                  city,
                  snap,
                  localEndFormatted,
                  isEntireMeetingInWorkHours,
                }) => {
                  const dayDiffBadge =
                    snap.dayDifferenceFromRef > 0
                      ? t.common.nextDay
                      : snap.dayDifferenceFromRef < 0
                      ? t.common.prevDay
                      : t.common.sameDay;

                  return (
                    <div
                      key={participant.id}
                      className={`p-4 rounded-xl border transition ${
                        isEntireMeetingInWorkHours
                          ? 'bg-emerald-500/5 border-emerald-500/30'
                          : snap.isDaylight
                          ? 'bg-amber-500/5 border-amber-500/30'
                          : 'bg-rose-500/5 border-rose-500/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl shrink-0">{city.flag}</span>
                          <div className="truncate">
                            <div className="font-extrabold text-slate-900 dark:text-white text-sm truncate">
                              {participant.name}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {isAr
                                ? `${city.nameAr}، ${city.countryAr}`
                                : `${city.nameEn}, ${city.countryEn}`}{' '}
                              •{' '}
                              <span className="font-mono">
                                {snap.utcOffsetFormatted}
                              </span>
                            </div>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                            isEntireMeetingInWorkHours
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : snap.isDaylight
                              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                              : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {isEntireMeetingInWorkHours ? (
                            <Briefcase className="w-3 h-3" />
                          ) : snap.isDaylight ? (
                            <Sun className="w-3 h-3" />
                          ) : (
                            <Moon className="w-3 h-3" />
                          )}
                          <span>
                            {isEntireMeetingInWorkHours
                              ? t.common.workHours
                              : snap.isDaylight
                              ? t.common.offHours
                              : t.common.night}
                          </span>
                        </span>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between">
                        <div
                          className="text-base font-extrabold font-mono text-cyan-600 dark:text-cyan-400 tabular-nums"
                          dir="ltr"
                        >
                          {snap.localTimeFormatted} - {localEndFormatted}
                        </div>

                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-slate-600 dark:text-slate-300 font-semibold">
                            {snap.localDateFormatted}
                          </span>
                          {snap.dayDifferenceFromRef !== 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-bold text-[10px]">
                              {dayDiffBadge}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
