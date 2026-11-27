import { DateTime } from 'luxon';
import {
  DEFAULT_WORLD_CLOCK_IDS,
  detectBestMatchingCityId,
} from '../data/cities';
import { Meeting, UserSettings } from '../types';

const KEYS = {
  WORLD_CLOCK_CITIES: 'timebridge_world_clock_cities_v1',
  CONVERTER_CITIES: 'timebridge_converter_cities_v1',
  MEETINGS: 'timebridge_meetings_v1',
  SETTINGS: 'timebridge_settings_v1',
};

export function getDefaultSettings(): UserSettings {
  return {
    defaultCityId: detectBestMatchingCityId() || 'riyadh',
    workingHours: {
      startHour: 9,
      endHour: 17,
    },
    timeFormat: '12h',
    dateFormat: 'YYYY-MM-DD',
    weekStart: 'sunday',
    theme: 'dark',
    language: 'ar',
  };
}

export function getSampleMeetings(): Meeting[] {
  const tomorrow = DateTime.now().plus({ days: 1 }).toFormat('yyyy-MM-dd');
  const nextWeek = DateTime.now().plus({ days: 3 }).toFormat('yyyy-MM-dd');
  const lastWeek = DateTime.now().minus({ days: 4 }).toFormat('yyyy-MM-dd');

  return [
    {
      id: 'mtg-sample-1',
      title: 'اجتماع مراجعة إطلاق المنتج العالمي (Global Product Launch)',
      description:
        'مناقشة خطة الإطلاق الإقليمي ومزامنة فرق الهندسة والتسويق بين الرياض ولندن ونيويورك.',
      dateISO: tomorrow,
      startTime24: '16:00',
      durationMinutes: 60,
      referenceCityId: 'riyadh',
      status: 'upcoming',
      createdAt: DateTime.now().minus({ days: 1 }).toISO() || '',
      participants: [
        {
          id: 'p-1',
          name: 'أحمد المنصور',
          role: 'مدير المنتج (الرياض)',
          cityId: 'riyadh',
          workingHours: { startHour: 9, endHour: 17 },
        },
        {
          id: 'p-2',
          name: 'سارة الهاشمي',
          role: 'قائدة التصميم (دبي)',
          cityId: 'dubai',
          workingHours: { startHour: 9, endHour: 18 },
        },
        {
          id: 'p-3',
          name: 'James Wilson',
          role: 'Engineering Lead (London)',
          cityId: 'london',
          workingHours: { startHour: 9, endHour: 17 },
        },
        {
          id: 'p-4',
          name: 'Elena Rodriguez',
          role: 'VP Marketing (New York)',
          cityId: 'new-york',
          workingHours: { startHour: 8, endHour: 17 },
        },
      ],
    },
    {
      id: 'mtg-sample-2',
      title: 'مزامنة البنية التحتية السحابية (APAC & MENA Cloud Sync)',
      description:
        'مراجعة أداء الخوادم وزمن الاستجابة بين مراكز البيانات في الشرق الأوسط وشرق آسيا.',
      dateISO: nextWeek,
      startTime24: '10:30',
      durationMinutes: 45,
      referenceCityId: 'dubai',
      status: 'upcoming',
      createdAt: DateTime.now().minus({ hours: 12 }).toISO() || '',
      participants: [
        {
          id: 'p-201',
          name: 'خالد العتيبي',
          role: 'مهندس سحابي (دبي)',
          cityId: 'dubai',
          workingHours: { startHour: 9, endHour: 17 },
        },
        {
          id: 'p-202',
          name: 'عمر الشافعي',
          role: 'مهندس أمن معلومات (القاهرة)',
          cityId: 'cairo',
          workingHours: { startHour: 9, endHour: 17 },
        },
        {
          id: 'p-203',
          name: 'Kenji Takahashi',
          role: 'Site Reliability (Tokyo)',
          cityId: 'tokyo',
          workingHours: { startHour: 9, endHour: 18 },
        },
        {
          id: 'p-204',
          name: 'Wei Chen',
          role: 'Platform Architect (Singapore)',
          cityId: 'singapore',
          workingHours: { startHour: 9, endHour: 18 },
        },
      ],
    },
    {
      id: 'mtg-sample-3',
      title: 'ورشة تصميم واجهة المستخدم للربع القادم',
      description: 'مراجعة نماذج التصميم الأولية واعتماد نظام الألوان الجديد.',
      dateISO: lastWeek,
      startTime24: '14:00',
      durationMinutes: 90,
      referenceCityId: 'cairo',
      status: 'completed',
      createdAt: DateTime.now().minus({ days: 6 }).toISO() || '',
      participants: [
        {
          id: 'p-301',
          name: 'نور الكيلاني',
          role: 'مصممة تجربة المستخدم (القاهرة)',
          cityId: 'cairo',
          workingHours: { startHour: 9, endHour: 17 },
        },
        {
          id: 'p-302',
          name: 'ليلى مراد',
          role: 'مطورة واجهات (عمّان)',
          cityId: 'amman',
          workingHours: { startHour: 9, endHour: 17 },
        },
        {
          id: 'p-303',
          name: 'Lucas Weber',
          role: 'Frontend Lead (Berlin)',
          cityId: 'berlin',
          workingHours: { startHour: 9, endHour: 17 },
        },
      ],
    },
  ];
}

export function loadWorldClockCities(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.WORLD_CLOCK_CITIES);
    if (!raw) return DEFAULT_WORLD_CLOCK_IDS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return Array.from(new Set(parsed));
    }
  } catch {
    // ignore
  }
  return DEFAULT_WORLD_CLOCK_IDS;
}

export function saveWorldClockCities(cityIds: string[]): void {
  try {
    localStorage.setItem(
      KEYS.WORLD_CLOCK_CITIES,
      JSON.stringify(Array.from(new Set(cityIds)))
    );
  } catch {
    // ignore
  }
}

export function loadConverterCities(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.CONVERTER_CITIES);
    if (!raw) return ['dubai', 'london', 'new-york', 'tokyo'];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return Array.from(new Set(parsed));
    }
  } catch {
    // ignore
  }
  return ['dubai', 'london', 'new-york', 'tokyo'];
}

export function saveConverterCities(cityIds: string[]): void {
  try {
    localStorage.setItem(
      KEYS.CONVERTER_CITIES,
      JSON.stringify(Array.from(new Set(cityIds)))
    );
  } catch {
    // ignore
  }
}

export function loadMeetings(): Meeting[] {
  try {
    const raw = localStorage.getItem(KEYS.MEETINGS);
    if (!raw) {
      const sample = getSampleMeetings();
      saveMeetings(sample);
      return sample;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return getSampleMeetings();
}

export function saveMeetings(meetings: Meeting[]): void {
  try {
    localStorage.setItem(KEYS.MEETINGS, JSON.stringify(meetings));
  } catch {
    // ignore
  }
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return getDefaultSettings();
    const parsed = JSON.parse(raw);
    return {
      ...getDefaultSettings(),
      ...parsed,
    };
  } catch {
    return getDefaultSettings();
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
