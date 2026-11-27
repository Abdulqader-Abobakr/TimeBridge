import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarPlus,
  Copy,
  Edit3,
  FileSpreadsheet,
  FileText,
  Files,
  Printer,
  RotateCcw,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useApp } from '../context/AppContext';
import {
  buildMeetingScheduleRows,
  createMeetingShareUrl,
  exportMeetingToCSV,
  exportMeetingToPDF,
  formatMeetingAsText,
  printScheduleView,
} from '../services/exportService';
import { Meeting, MeetingStatus } from '../types';

export const MeetingsManager: React.FC = () => {
  const {
    meetings,
    settings,
    t,
    deleteMeeting,
    duplicateMeeting,
    updateMeetingStatus,
    setEditingMeeting,
    setActiveTab,
    resetAllData,
    showToast,
  } = useApp();

  const isAr = settings.language === 'ar';
  const [filter, setFilter] = useState<'all' | MeetingStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [meetingToDelete, setMeetingToDelete] = useState<Meeting | null>(null);

  const filteredMeetings = useMemo(() => {
    let list = meetings;
    if (filter !== 'all') {
      list = list.filter((m) => m.status === filter);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          (m.description && m.description.toLowerCase().includes(q)) ||
          m.participants.some((p) => p.name.toLowerCase().includes(q))
      );
    }
    return list;
  }, [meetings, filter, searchQuery]);

  const handleCopyText = async (meeting: Meeting) => {
    const text = formatMeetingAsText(meeting, {
      timeFormat: settings.timeFormat,
      dateFormat: settings.dateFormat,
      language: settings.language,
    });
    try {
      await navigator.clipboard.writeText(text);
      showToast(t.common.copied);
    } catch {
      showToast(t.common.copied);
    }
  };

  const handleShareLink = async (meeting: Meeting) => {
    const url = createMeetingShareUrl(meeting);
    try {
      await navigator.clipboard.writeText(url);
      showToast(
        isAr
          ? 'تم نسخ رابط مشاركة الاجتماع إلى الحافظة!'
          : 'Shareable meeting link copied to clipboard!'
      );
    } catch {
      showToast(t.common.copied);
    }
  };

  const handleExportPdf = async (meeting: Meeting) => {
    await exportMeetingToPDF(meeting, {
      timeFormat: settings.timeFormat,
      dateFormat: settings.dateFormat,
      language: settings.language,
    });
    showToast(
      isAr ? 'تم تصدير ملف PDF بنجاح!' : 'PDF schedule exported successfully!'
    );
  };

  const handleExportCsv = (meeting: Meeting) => {
    exportMeetingToCSV(meeting, {
      timeFormat: settings.timeFormat,
      dateFormat: settings.dateFormat,
      language: settings.language,
    });
    showToast(
      isAr ? 'تم تصدير ملف CSV بنجاح!' : 'CSV file exported successfully!'
    );
  };

  const confirmDelete = () => {
    if (meetingToDelete) {
      deleteMeeting(meetingToDelete.id);
      showToast(isAr ? 'تم حذف الاجتماع' : 'Meeting deleted');
      setMeetingToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Briefcase className="w-7 h-7 text-cyan-500" />
            <span>{t.meetings.title}</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.meetings.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={printScheduleView}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-cyan-500" />
            <span>{t.common.print}</span>
          </button>

          <button
            onClick={() => {
              setEditingMeeting(null);
              setActiveTab('planner');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-xs shadow-cyan-500/25 transition cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>{t.common.createMeeting}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: t.meetings.filterAll },
              { id: 'upcoming', label: t.meetings.filterUpcoming },
              { id: 'completed', label: t.meetings.filterCompleted },
              { id: 'cancelled', label: t.meetings.filterCancelled },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                filter === tab.id
                  ? 'bg-cyan-500 text-slate-950 shadow-xs font-extrabold'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search
            className={`w-4 h-4 text-slate-400 absolute top-3 ${
              isAr ? 'right-3' : 'left-3'
            }`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.meetings.searchPlaceholder}
            className={`w-full py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 ${
              isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
            }`}
          />
        </div>
      </div>

      {/* Meetings List */}
      {filteredMeetings.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 space-y-3">
          <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {t.meetings.emptyMeetings}
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {t.meetings.emptyMeetingsSub}
          </p>
          <button
            onClick={() => {
              resetAllData();
              showToast(
                isAr
                  ? 'تمت استعادة الاجتماعات التجريبية'
                  : 'Restored sample meetings'
              );
            }}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.meetings.restoreSampleBtn}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredMeetings.map((mtg) => {
            const schedule = buildMeetingScheduleRows(mtg, {
              timeFormat: settings.timeFormat,
              dateFormat: settings.dateFormat,
              language: settings.language,
            });

            return (
              <div
                key={mtg.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden print-container"
              >
                {/* Header Row */}
                <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                        {mtg.title}
                      </h3>

                      {/* Status Selector */}
                      <select
                        value={mtg.status}
                        onChange={(e) =>
                          updateMeetingStatus(
                            mtg.id,
                            e.target.value as MeetingStatus
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border focus:outline-none cursor-pointer no-print ${
                          mtg.status === 'upcoming'
                            ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
                            : mtg.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                        }`}
                      >
                        <option value="upcoming">
                          {t.common.statusUpcoming}
                        </option>
                        <option value="completed">
                          {t.common.statusCompleted}
                        </option>
                        <option value="cancelled">
                          {t.common.statusCancelled}
                        </option>
                      </select>
                    </div>

                    {mtg.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {mtg.description}
                      </p>
                    )}

                    <div className="text-xs text-slate-600 dark:text-slate-300 pt-1 flex flex-wrap items-center gap-2">
                      <span className="font-bold text-cyan-600 dark:text-cyan-400">
                        {t.common.referenceCity}: {schedule.refCityName} (
                        {schedule.refTimezone})
                      </span>
                      <span>•</span>
                      <span className="font-semibold">
                        {schedule.refDateFormatted}
                      </span>
                      <span>•</span>
                      <span className="font-mono font-bold tabular-nums">
                        {schedule.refStartTimeFormatted} -{' '}
                        {schedule.refEndTimeFormatted}
                      </span>
                      <span>
                        ({mtg.durationMinutes} {t.common.minutes})
                      </span>
                    </div>
                  </div>

                  {/* Export & Actions Toolbar */}
                  <div className="flex flex-wrap items-center gap-1.5 no-print">
                    <button
                      onClick={() => handleExportPdf(mtg)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 transition cursor-pointer"
                      title={t.common.exportPdf}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>

                    <button
                      onClick={() => handleExportCsv(mtg)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
                      title={t.common.exportCsv}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>

                    <button
                      onClick={() => handleCopyText(mtg)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                      title={t.common.copy}
                    >
                      <Copy className="w-3.5 h-3.5 text-cyan-500" />
                      <span>{t.common.copy}</span>
                    </button>

                    <button
                      onClick={() => handleShareLink(mtg)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                      title={t.common.shareLink}
                    >
                      <Share2 className="w-3.5 h-3.5 text-cyan-500" />
                      <span>{t.common.shareLink}</span>
                    </button>

                    <button
                      onClick={() => {
                        setEditingMeeting(mtg);
                        setActiveTab('planner');
                      }}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                      title={t.common.edit}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        duplicateMeeting(mtg.id);
                        showToast(
                          isAr
                            ? 'تم تكرار الاجتماع بنجاح'
                            : 'Meeting duplicated'
                        );
                      }}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                      title={t.common.duplicate}
                    >
                      <Files className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setMeetingToDelete(mtg)}
                      className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition cursor-pointer"
                      title={t.common.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Table Breakdown */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-start">
                    <thead className="bg-slate-50 dark:bg-slate-950/70 text-xs uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-3 px-4">
                          {isAr ? 'المشارك' : 'Participant'}
                        </th>
                        <th className="py-3 px-4">
                          {isAr ? 'المدينة والدولة' : 'City & Country'}
                        </th>
                        <th className="py-3 px-4">
                          {isAr ? 'المنطقة الزمنية' : 'Timezone'}
                        </th>
                        <th className="py-3 px-4">
                          {isAr ? 'موعد الاجتماع المحلي' : 'Local Meeting Time'}
                        </th>
                        <th className="py-3 px-4">
                          {isAr ? 'التاريخ المحلي' : 'Local Date'}
                        </th>
                        <th className="py-3 px-4">
                          {isAr ? 'ساعات العمل' : 'Work Hours Fit'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                      {schedule.rows.map((r) => (
                        <tr
                          key={r.participantId}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                        >
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {r.name}
                            </div>
                            {r.role && (
                              <div className="text-xs text-slate-400">
                                {r.role}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                            {r.cityName}، {r.countryName}
                          </td>

                          <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {r.timezone}{' '}
                            <span className="text-cyan-600 dark:text-cyan-400 font-bold">
                              ({r.utcOffset})
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <span
                              className="font-mono font-extrabold text-cyan-600 dark:text-cyan-400 tabular-nums"
                              dir="ltr"
                            >
                              {r.localStartTime} - {r.localEndTime}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              {r.localDate}
                            </span>
                            {r.dayDifference !== 0 && (
                              <span className="mx-1.5 px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-bold text-[10px]">
                                {r.dayDifference > 0
                                  ? t.common.nextDay
                                  : t.common.prevDay}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                r.isWithinWorkHours
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              {r.isWithinWorkHours
                                ? t.common.workHours
                                : t.common.offHours}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(meetingToDelete)}
        title={t.meetings.confirmDeleteTitle}
        message={t.meetings.confirmDeleteMessage}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setMeetingToDelete(null)}
      />
    </div>
  );
};
