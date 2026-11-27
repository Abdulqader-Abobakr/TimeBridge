import React, { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  Clock,
  Globe,
  Languages,
  Moon,
  RotateCcw,
  Settings as SettingsIcon,
  Sun,
} from 'lucide-react';
import { CityCombobox } from '../components/CityCombobox';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useApp } from '../context/AppContext';
import { DateFormatOption, WeekStartDay } from '../types';

export const Settings: React.FC = () => {
  const {
    settings,
    updateSettings,
    setLanguage,
    setTheme,
    t,
    resetAllData,
    showToast,
  } = useApp();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleChange = (partial: Parameters<typeof updateSettings>[0]) => {
    updateSettings(partial);
    showToast(t.settings.savedSuccess);
  };

  const handleConfirmReset = () => {
    resetAllData();
    setConfirmResetOpen(false);
    showToast(t.settings.savedSuccess);
  };

  return (
    <div className="max-w-4xl space-y-7">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <SettingsIcon className="w-7 h-7 text-cyan-500" />
          <span>{t.settings.title}</span>
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {t.settings.subtitle}
        </p>
      </div>

      {/* Section 1: Regional & Working Hours */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
          <Globe className="w-5 h-5 text-cyan-500" />
          <h3>{t.settings.sectionRegional}</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.settings.defaultCityLabel}
            </label>
            <CityCombobox
              value={settings.defaultCityId}
              onChange={(cityId) => handleChange({ defaultCityId: cityId })}
              language={settings.language}
            />
            <p className="text-[11px] text-slate-400 mt-1">
              {t.settings.defaultCityHint}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.settings.defaultWorkHoursLabel}
            </label>
            <div className="grid grid-cols-2 gap-3 max-w-sm">
              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  {t.settings.fromHour}
                </span>
                <select
                  value={settings.workingHours.startHour}
                  onChange={(e) =>
                    handleChange({
                      workingHours: {
                        ...settings.workingHours,
                        startHour: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold"
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  {t.settings.toHour}
                </span>
                <select
                  value={settings.workingHours.endHour}
                  onChange={(e) =>
                    handleChange({
                      workingHours: {
                        ...settings.workingHours,
                        endHour: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold"
                >
                  {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {t.settings.defaultWorkHoursHint}
            </p>
          </div>
        </div>
      </div>

      {/* Section 2: Formats */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
          <Clock className="w-5 h-5 text-cyan-500" />
          <h3>{t.settings.sectionFormats}</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              {t.settings.timeFormatLabel}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleChange({ timeFormat: '12h' })}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  settings.timeFormat === '12h'
                    ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300 font-extrabold'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                12-Hour (02:30 PM)
              </button>

              <button
                type="button"
                onClick={() => handleChange({ timeFormat: '24h' })}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  settings.timeFormat === '24h'
                    ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300 font-extrabold'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                24-Hour (14:30)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              {t.settings.dateFormatLabel}
            </label>
            <select
              value={settings.dateFormat}
              onChange={(e) =>
                handleChange({
                  dateFormat: e.target.value as DateFormatOption,
                })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-mono font-semibold"
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD (2026-11-27)</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY (27/11/2026)</option>
              <option value="MMM D, YYYY">DD MMM YYYY (27 Nov 2026)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              {t.settings.weekStartLabel}
            </label>
            <div className="grid grid-cols-3 gap-2.5 max-w-md">
              {(
                [
                  { id: 'saturday', label: t.settings.saturday },
                  { id: 'sunday', label: t.settings.sunday },
                  { id: 'monday', label: t.settings.monday },
                ] as Array<{ id: WeekStartDay; label: string }>
              ).map((day) => (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => handleChange({ weekStart: day.id })}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    settings.weekStart === day.id
                      ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300 font-extrabold'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {day.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Appearance & Language */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
          <Languages className="w-5 h-5 text-cyan-500" />
          <h3>{t.settings.sectionAppearance}</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              {t.settings.themeLabel}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setTheme('dark');
                  showToast(t.settings.savedSuccess);
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 transition cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'bg-cyan-500/15 border-cyan-500 text-cyan-300 font-extrabold'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>{t.settings.darkMode}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTheme('light');
                  showToast(t.settings.savedSuccess);
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 transition cursor-pointer ${
                  settings.theme === 'light'
                    ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 font-extrabold'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>{t.settings.lightMode}</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              {t.settings.languageLabel}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setLanguage('ar');
                  showToast('تم تفعيل الواجهة العربية (RTL)');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  settings.language === 'ar'
                    ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300 font-extrabold'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                العربية (RTL)
              </button>

              <button
                type="button"
                onClick={() => {
                  setLanguage('en');
                  showToast('Switched to English (LTR)');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  settings.language === 'en'
                    ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300 font-extrabold'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                English (LTR)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Data Management & Reset */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-950/50 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 text-base font-extrabold text-rose-600 dark:text-rose-400 border-b border-slate-100 dark:border-slate-800 pb-3">
          <AlertTriangle className="w-5 h-5" />
          <h3>{t.settings.sectionDanger}</h3>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.settings.confirmResetMessage}
          </p>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 transition shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.settings.resetAllBtn}</span>
          </button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmResetOpen}
        title={t.settings.confirmResetTitle}
        message={t.settings.confirmResetMessage}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
