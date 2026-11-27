import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { DateTime } from 'luxon';
import { getCityById } from '../data/cities';
import { getTranslations, TranslationDict } from '../i18n/translations';
import { parseSharedMeetingFromUrl } from '../services/exportService';
import {
  getDefaultSettings,
  getSampleMeetings,
  loadConverterCities,
  loadMeetings,
  loadSettings,
  loadWorldClockCities,
  saveConverterCities,
  saveMeetings,
  saveSettings,
  saveWorldClockCities,
} from '../services/storageService';
import {
  ActiveTab,
  CityInfo,
  Language,
  Meeting,
  MeetingStatus,
  MeetingSuggestionSlot,
  ThemeMode,
  UserSettings,
} from '../types';

interface PlannerPrefill {
  dateISO: string;
  startTime24: string;
  durationMinutes: number;
  referenceCityId: string;
  participants: Array<{
    name: string;
    cityId: string;
    workingHours: { startHour: number; endHour: number };
  }>;
}

interface AppContextValue {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  now: DateTime;
  settings: UserSettings;
  updateSettings: (partial: Partial<UserSettings>) => void;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  t: TranslationDict;
  isRtl: boolean;
  referenceCity: CityInfo;
  worldClockCityIds: string[];
  addWorldClockCity: (cityId: string) => { ok: boolean; reason?: 'duplicate' };
  removeWorldClockCity: (cityId: string) => void;
  moveWorldClockCity: (cityId: string, direction: 'up' | 'down') => void;
  converterCityIds: string[];
  addConverterCity: (cityId: string) => { ok: boolean; reason?: 'duplicate' };
  removeConverterCity: (cityId: string) => void;
  meetings: Meeting[];
  saveOrUpdateMeeting: (meeting: Meeting) => void;
  deleteMeeting: (id: string) => void;
  duplicateMeeting: (id: string) => Meeting | null;
  updateMeetingStatus: (id: string, status: MeetingStatus) => void;
  editingMeeting: Meeting | null;
  setEditingMeeting: (meeting: Meeting | null) => void;
  plannerPrefill: PlannerPrefill | null;
  setPlannerPrefill: (prefill: PlannerPrefill | null) => void;
  scheduleFromFinderSlot: (
    slot: MeetingSuggestionSlot,
    referenceCityId: string,
    durationMinutes: number
  ) => void;
  resetAllData: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [now, setNow] = useState<DateTime>(() => DateTime.now());
  const [settings, setSettingsState] = useState<UserSettings>(() =>
    loadSettings()
  );
  const [worldClockCityIds, setWorldClockCityIds] = useState<string[]>(() =>
    loadWorldClockCities()
  );
  const [converterCityIds, setConverterCityIds] = useState<string[]>(() =>
    loadConverterCities()
  );
  const [meetings, setMeetingsState] = useState<Meeting[]>(() =>
    loadMeetings()
  );
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [plannerPrefill, setPlannerPrefill] = useState<PlannerPrefill | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  // Live clock tick every 1 second
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(DateTime.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync HTML dir, lang, and dark/light theme class
  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.language;
    root.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.language, settings.theme]);

  // Check if URL contains a shared meeting parameter on first load
  useEffect(() => {
    const shared = parseSharedMeetingFromUrl();
    if (shared) {
      setMeetingsState((prev) => {
        const exists = prev.some((m) => m.id === shared.id);
        const imported: Meeting = exists
          ? { ...shared, id: `mtg-shared-${Date.now()}` }
          : shared;
        const next = [imported, ...prev];
        saveMeetings(next);
        return next;
      });
      setActiveTab('meetings');
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
      const dict = getTranslations(settings.language);
      showToast(dict.meetings.sharedMeetingBanner);
    }
  }, []);

  const updateSettings = useCallback((partial: Partial<UserSettings>) => {
    setSettingsState((prev) => {
      const updated = { ...prev, ...partial };
      saveSettings(updated);
      return updated;
    });
  }, []);

  const setLanguage = useCallback(
    (language: Language) => {
      updateSettings({ language });
    },
    [updateSettings]
  );

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      updateSettings({ theme });
    },
    [updateSettings]
  );

  const addWorldClockCity = useCallback(
    (cityId: string): { ok: boolean; reason?: 'duplicate' } => {
      if (worldClockCityIds.includes(cityId)) {
        return { ok: false, reason: 'duplicate' };
      }
      const next = [...worldClockCityIds, cityId];
      setWorldClockCityIds(next);
      saveWorldClockCities(next);
      return { ok: true };
    },
    [worldClockCityIds]
  );

  const removeWorldClockCity = useCallback(
    (cityId: string) => {
      const next = worldClockCityIds.filter((id) => id !== cityId);
      setWorldClockCityIds(next);
      saveWorldClockCities(next);
    },
    [worldClockCityIds]
  );

  const moveWorldClockCity = useCallback(
    (cityId: string, direction: 'up' | 'down') => {
      const idx = worldClockCityIds.indexOf(cityId);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= worldClockCityIds.length) return;
      const next = [...worldClockCityIds];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      setWorldClockCityIds(next);
      saveWorldClockCities(next);
    },
    [worldClockCityIds]
  );

  const addConverterCity = useCallback(
    (cityId: string): { ok: boolean; reason?: 'duplicate' } => {
      if (converterCityIds.includes(cityId)) {
        return { ok: false, reason: 'duplicate' };
      }
      const next = [...converterCityIds, cityId];
      setConverterCityIds(next);
      saveConverterCities(next);
      return { ok: true };
    },
    [converterCityIds]
  );

  const removeConverterCity = useCallback(
    (cityId: string) => {
      const next = converterCityIds.filter((id) => id !== cityId);
      setConverterCityIds(next);
      saveConverterCities(next);
    },
    [converterCityIds]
  );

  const saveOrUpdateMeeting = useCallback((meeting: Meeting) => {
    setMeetingsState((prev) => {
      const idx = prev.findIndex((m) => m.id === meeting.id);
      let next: Meeting[];
      if (idx >= 0) {
        next = [...prev];
        next[idx] = meeting;
      } else {
        next = [meeting, ...prev];
      }
      saveMeetings(next);
      return next;
    });
  }, []);

  const deleteMeeting = useCallback((id: string) => {
    setMeetingsState((prev) => {
      const next = prev.filter((m) => m.id !== id);
      saveMeetings(next);
      return next;
    });
  }, []);

  const duplicateMeeting = useCallback(
    (id: string): Meeting | null => {
      const found = meetings.find((m) => m.id === id);
      if (!found) return null;
      const copySuffix = settings.language === 'ar' ? ' (نسخة)' : ' (Copy)';
      const copy: Meeting = {
        ...found,
        id: `mtg-${Date.now()}`,
        title: `${found.title}${copySuffix}`,
        createdAt: DateTime.now().toISO() || '',
      };
      const next = [copy, ...meetings];
      setMeetingsState(next);
      saveMeetings(next);
      return copy;
    },
    [meetings, settings.language]
  );

  const updateMeetingStatus = useCallback(
    (id: string, status: MeetingStatus) => {
      setMeetingsState((prev) => {
        const next = prev.map((m) => (m.id === id ? { ...m, status } : m));
        saveMeetings(next);
        return next;
      });
    },
    []
  );

  const scheduleFromFinderSlot = useCallback(
    (
      slot: MeetingSuggestionSlot,
      referenceCityId: string,
      durationMinutes: number
    ) => {
      setEditingMeeting(null);
      setPlannerPrefill({
        dateISO: slot.refDateISO,
        startTime24: slot.refStartTime24,
        durationMinutes,
        referenceCityId,
        participants: slot.participantDetails.map((d) => ({
          name: d.label,
          cityId: d.city.id,
          workingHours: { ...settings.workingHours },
        })),
      });
      setActiveTab('planner');
    },
    [settings.workingHours]
  );

  const resetAllData = useCallback(() => {
    const defSettings = getDefaultSettings();
    const defMeetings = getSampleMeetings();
    const defClocks = ['riyadh', 'dubai', 'cairo', 'london', 'new-york', 'tokyo'];
    const defConverter = ['dubai', 'london', 'new-york', 'tokyo'];

    setSettingsState(defSettings);
    saveSettings(defSettings);
    setMeetingsState(defMeetings);
    saveMeetings(defMeetings);
    setWorldClockCityIds(defClocks);
    saveWorldClockCities(defClocks);
    setConverterCityIds(defConverter);
    saveConverterCities(defConverter);
  }, []);

  const t = useMemo(
    () => getTranslations(settings.language),
    [settings.language]
  );
  const isRtl = settings.language === 'ar';
  const referenceCity = useMemo(
    () => getCityById(settings.defaultCityId),
    [settings.defaultCityId]
  );

  const value: AppContextValue = {
    activeTab,
    setActiveTab,
    now,
    settings,
    updateSettings,
    setLanguage,
    setTheme,
    t,
    isRtl,
    referenceCity,
    worldClockCityIds,
    addWorldClockCity,
    removeWorldClockCity,
    moveWorldClockCity,
    converterCityIds,
    addConverterCity,
    removeConverterCity,
    meetings,
    saveOrUpdateMeeting,
    deleteMeeting,
    duplicateMeeting,
    updateMeetingStatus,
    editingMeeting,
    setEditingMeeting,
    plannerPrefill,
    setPlannerPrefill,
    scheduleFromFinderSlot,
    resetAllData,
    toastMessage,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
