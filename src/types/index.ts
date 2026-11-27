export type Language = 'ar' | 'en';
export type ThemeMode = 'dark' | 'light';
export type TimeFormat = '12h' | '24h';
export type DateFormatOption = 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MMM D, YYYY';
export type WeekStartDay = 'saturday' | 'sunday' | 'monday';
export type MeetingStatus = 'upcoming' | 'completed' | 'cancelled';

export type ActiveTab =
  | 'dashboard'
  | 'world-clock'
  | 'converter'
  | 'planner'
  | 'finder'
  | 'meetings'
  | 'settings';

export interface CityInfo {
  id: string;
  nameAr: string;
  nameEn: string;
  countryAr: string;
  countryEn: string;
  countryCode: string;
  timezone: string; // IANA Time Zone identifier e.g. "Asia/Riyadh"
  flag: string;
  coordinates?: { lat: number; lng: number };
}

export interface WorkingHoursRange {
  startHour: number; // 0-23, e.g. 9
  endHour: number;   // 1-24, e.g. 17
}

export interface Participant {
  id: string;
  name: string;
  role?: string;
  cityId: string;
  workingHours: WorkingHoursRange;
}

export interface Meeting {
  id: string;
  title: string;
  description?: string;
  dateISO: string;         // YYYY-MM-DD in reference timezone
  startTime24: string;     // HH:mm in reference timezone
  durationMinutes: number; // e.g. 30, 45, 60, 90, 120
  referenceCityId: string;
  participants: Participant[];
  status: MeetingStatus;
  createdAt: string;
}

export interface UserSettings {
  defaultCityId: string;
  workingHours: WorkingHoursRange;
  timeFormat: TimeFormat;
  dateFormat: DateFormatOption;
  weekStart: WeekStartDay;
  theme: ThemeMode;
  language: Language;
}

export type DayPeriod = 'work' | 'morning' | 'evening' | 'night';

export interface CityTimeSnapshot {
  city: CityInfo;
  localTimeFormatted: string;
  localTime24: string;
  localDateFormatted: string;
  isoDate: string;
  utcOffsetFormatted: string;
  offsetMinutesFromRef: number;
  offsetHoursFormattedAr: string;
  offsetHoursFormattedEn: string;
  dayDifferenceFromRef: number; // -1, 0, +1
  isDST: boolean;
  zoneAbbr: string;
  hour24: number;
  minute: number;
  isDaylight: boolean; // 06:00 - 17:59
  isWorkingHour: boolean;
  dayPeriod: DayPeriod;
  dstWarning?: 'none' | 'spring-forward-gap' | 'fall-back-ambiguous';
}

export interface FinderParticipantConfig {
  id: string;
  label: string;
  cityId: string;
  workingHours: WorkingHoursRange;
}

export interface FinderSlotParticipantDetail {
  participantId: string;
  label: string;
  city: CityInfo;
  localStartFormatted: string;
  localEndFormatted: string;
  localDateFormatted: string;
  isoDate: string;
  dayDiffFromRef: number;
  status: 'work' | 'Acceptable' | 'night';
  score: number; // 100 for work hours, 45 for shoulder hours, 0 for night
  startHourFloat: number;
  endHourFloat: number;
}

export interface MeetingSuggestionSlot {
  id: string;
  utcStartISO: string;
  utcEndISO: string;
  refDateISO: string;
  refStartTime24: string;
  refStartFormatted: string;
  refEndFormatted: string;
  refDateFormatted: string;
  totalScore: number; // 0 to 100
  inWorkingHoursCount: number;
  acceptableCount: number;
  nightCount: number;
  totalParticipants: number;
  suitabilityLevel: 'ideal' | 'good' | 'fair' | 'poor';
  participantDetails: FinderSlotParticipantDetail[];
}
