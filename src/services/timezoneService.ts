import { DateTime } from '../lib/luxon.ts';
import type {
  CityInfo,
  CityTimeSnapshot,
  DateFormatOption,
  DayPeriod,
  Language,
  TimeFormat,
  WorkingHoursRange,
} from '../types/index.ts';

/**
 * Formats a Luxon DateTime time string according to 12h or 24h preference and locale.
 */
export function formatTimeByPreference(
  dt: DateTime,
  timeFormat: TimeFormat,
  language: Language,
  includeSeconds = false
): string {
  if (!dt.isValid) return '--:--';
  if (timeFormat === '24h') {
    return dt.toFormat(includeSeconds ? 'HH:mm:ss' : 'HH:mm');
  }
  const timePart = dt.toFormat(includeSeconds ? 'hh:mm:ss' : 'hh:mm');
  const isAm = dt.hour < 12;
  if (language === 'ar') {
    return `${timePart} ${isAm ? 'ص' : 'م'}`;
  }
  return `${timePart} ${isAm ? 'AM' : 'PM'}`;
}

/**
 * Formats a Luxon DateTime date string according to user preference and language.
 */
export function formatDateByPreference(
  dt: DateTime,
  dateFormat: DateFormatOption,
  language: Language
): string {
  if (!dt.isValid) return '----/--/--';
  const locale = language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
  switch (dateFormat) {
    case 'DD/MM/YYYY':
      return dt.toFormat('dd/MM/yyyy');
    case 'MMM D, YYYY':
      return dt.setLocale(locale).toFormat('dd LLL yyyy');
    case 'YYYY-MM-DD':
    default:
      return dt.toFormat('yyyy-MM-dd');
  }
}

/**
 * Formats UTC offset minutes (e.g. +180 -> "UTC+03:00", -300 -> "UTC-05:00", +330 -> "UTC+05:30")
 */
export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  return `UTC${sign}${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Formats the relative difference in minutes between a target city and a reference city.
 * Supports fractional offsets like India (+5:30).
 */
export function formatRelativeOffset(
  diffMinutes: number,
  language: Language
): string {
  if (diffMinutes === 0) {
    return language === 'ar' ? 'نفس التوقيت' : 'Same time';
  }
  const sign = diffMinutes > 0 ? '+' : '-';
  const abs = Math.abs(diffMinutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;

  if (mins === 0) {
    if (language === 'ar') {
      if (hours === 1) return `${sign}1 ساعة`;
      if (hours === 2) return `${sign}2 ساعتان`;
      if (hours >= 3 && hours <= 10) return `${sign}${hours} ساعات`;
      return `${sign}${hours} ساعة`;
    }
    return `${sign}${hours}h`;
  }

  const decimalHours = `${hours}:${String(mins).padStart(2, '0')}`;
  return language === 'ar' ? `${sign}${decimalHours} ساعة` : `${sign}${decimalHours}h`;
}

/**
 * Classifies an hour (0-23) into day period and checks working hours.
 */
export function classifyHourPeriod(
  hour: number,
  minute: number,
  workingHours: WorkingHoursRange
): { isWorkingHour: boolean; isDaylight: boolean; dayPeriod: DayPeriod } {
  const timeFloat = hour + minute / 60;
  const isWorkingHour =
    timeFloat >= workingHours.startHour && timeFloat < workingHours.endHour;
  const isDaylight = hour >= 6 && hour < 18;

  let dayPeriod: DayPeriod = 'night';
  if (isWorkingHour) {
    dayPeriod = 'work';
  } else if (hour >= 6 && hour < workingHours.startHour) {
    dayPeriod = 'morning';
  } else if (hour >= workingHours.endHour && hour < 22) {
    dayPeriod = 'evening';
  } else {
    dayPeriod = 'night';
  }

  return { isWorkingHour, isDaylight, dayPeriod };
}

/**
 * Detects if a given local date and time in a timezone falls on a DST transition gap
 * (non-existent spring-forward time) or ambiguous overlap (repeated fall-back time).
 */
export function detectDstTransitionStatus(
  dateISO: string,
  time24: string,
  timezone: string
): {
  status: 'none' | 'spring-forward-gap' | 'fall-back-ambiguous';
  resolvedDateTime: DateTime;
  messageAr?: string;
  messageEn?: string;
} {
  const [yearStr, monthStr, dayStr] = dateISO.split('-');
  const [hourStr, minStr] = time24.split(':');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const hour = Number(hourStr);
  const minute = Number(minStr || 0);

  const dt = DateTime.fromObject(
    { year, month, day, hour, minute, second: 0, millisecond: 0 },
    { zone: timezone }
  );

  if (!dt.isValid) {
    return {
      status: 'none',
      resolvedDateTime: DateTime.now().setZone(timezone),
    };
  }

  // 1. Check for Spring-Forward Gap (non-existent local time):
  // When Luxon constructs a DateTime inside a DST spring-forward gap (e.g. 02:30 -> jumps to 03:30),
  // the resulting dt.hour or dt.offset shifts from the requested wall-clock hour.
  if (dt.hour !== hour || dt.minute !== minute) {
    return {
      status: 'spring-forward-gap',
      resolvedDateTime: dt,
      messageAr: `تنبيه التوقيت الصيفي: الوقت (${time24}) غير موجود في ${timezone} بسبب تقديم الساعة، وتم ضبطه تلقائياً إلى ${dt.toFormat('HH:mm')}.`,
      messageEn: `DST Transition Notice: ${time24} does not exist in ${timezone} due to spring-forward shift; automatically adjusted to ${dt.toFormat('HH:mm')}.`,
    };
  }

  //Also check if 1 hour earlier and 1 hour later have an offset jump where this hour was skipped
  const before = dt.minus({ hours: 1 });
  const after = dt.plus({ hours: 1 });

  // 2. Check for Fall-Back Ambiguity (repeated local hour when DST ends):
  // If shifting -1 hour or +1 hour around the same wall-clock time produces two valid instants with the same wall-clock hour:
  if (before.offset !== after.offset) {
    const earlierInstantSameWall = dt.minus({ minutes: Math.abs(before.offset - after.offset) });
    const laterInstantSameWall = dt.plus({ minutes: Math.abs(before.offset - after.offset) });

    if (
      (earlierInstantSameWall.hour === hour && earlierInstantSameWall.minute === minute) ||
      (laterInstantSameWall.hour === hour && laterInstantSameWall.minute === minute)
    ) {
      return {
        status: 'fall-back-ambiguous',
        resolvedDateTime: dt,
        messageAr: `تنبيه التوقيت الصيفي: الوقت (${time24}) يتكرر مرتين في ${timezone} بسبب تأخير الساعة (نهاية التوقيت الصيفي).`,
        messageEn: `DST Ambiguity Notice: ${time24} occurs twice in ${timezone} due to Daylight Saving Time ending (fall-back).`,
      };
    }
  }

  return {
    status: 'none',
    resolvedDateTime: dt,
  };
}

/**
 * Computes a complete snapshot of a target city's local time at a given reference instant.
 * Strictly uses Luxon + IANA Time Zone Database (never hardcoded UTC offsets).
 */
export function getCityTimeSnapshot(
  city: CityInfo,
  referenceInstant: DateTime,
  referenceCity: CityInfo,
  options: {
    timeFormat: TimeFormat;
    dateFormat: DateFormatOption;
    language: Language;
    workingHours: WorkingHoursRange;
    includeSeconds?: boolean;
  }
): CityTimeSnapshot {
  const refZoned = referenceInstant.setZone(referenceCity.timezone);
  const targetZoned = referenceInstant.setZone(city.timezone);

  const offsetMinutesFromRef = targetZoned.offset - refZoned.offset;

  // Calculate calendar day difference (-1, 0, +1, etc.) comparing YYYY-MM-DD dates
  const refDayStart = DateTime.fromObject(
    { year: refZoned.year, month: refZoned.month, day: refZoned.day },
    { zone: 'UTC' }
  );
  const targetDayStart = DateTime.fromObject(
    { year: targetZoned.year, month: targetZoned.month, day: targetZoned.day },
    { zone: 'UTC' }
  );
  const dayDifferenceFromRef = Math.round(
    targetDayStart.diff(refDayStart, 'days').days
  );

  const { isWorkingHour, isDaylight, dayPeriod } = classifyHourPeriod(
    targetZoned.hour,
    targetZoned.minute,
    options.workingHours
  );

  return {
    city,
    localTimeFormatted: formatTimeByPreference(
      targetZoned,
      options.timeFormat,
      options.language,
      options.includeSeconds
    ),
    localTime24: targetZoned.toFormat('HH:mm'),
    localDateFormatted: formatDateByPreference(
      targetZoned,
      options.dateFormat,
      options.language
    ),
    isoDate: targetZoned.toFormat('yyyy-MM-dd'),
    utcOffsetFormatted: formatUtcOffset(targetZoned.offset),
    offsetMinutesFromRef,
    offsetHoursFormattedAr: formatRelativeOffset(offsetMinutesFromRef, 'ar'),
    offsetHoursFormattedEn: formatRelativeOffset(offsetMinutesFromRef, 'en'),
    dayDifferenceFromRef,
    isDST: targetZoned.isInDST,
    zoneAbbr: targetZoned.offsetNameShort || formatUtcOffset(targetZoned.offset),
    hour24: targetZoned.hour,
    minute: targetZoned.minute,
    isDaylight,
    isWorkingHour,
    dayPeriod,
  };
}

/**
 * Converts a specific date (YYYY-MM-DD) and time (HH:mm) from a source city's IANA timezone
 * into a Luxon DateTime instant and returns snapshots for all target cities.
 */
export function convertTimeAcrossCities(
  sourceCity: CityInfo,
  dateISO: string,
  time24: string,
  targetCities: CityInfo[],
  options: {
    timeFormat: TimeFormat;
    dateFormat: DateFormatOption;
    language: Language;
    workingHours: WorkingHoursRange;
  }
): {
  sourceSnapshot: CityTimeSnapshot;
  targetSnapshots: CityTimeSnapshot[];
  dstStatus: ReturnType<typeof detectDstTransitionStatus>;
  sourceDateTime: DateTime;
} {
  const dstStatus = detectDstTransitionStatus(
    dateISO,
    time24,
    sourceCity.timezone
  );
  const sourceDateTime = dstStatus.resolvedDateTime;

  const sourceSnapshot = getCityTimeSnapshot(
    sourceCity,
    sourceDateTime,
    sourceCity,
    options
  );
  sourceSnapshot.dstWarning = dstStatus.status;

  const targetSnapshots = targetCities.map((targetCity) =>
    getCityTimeSnapshot(targetCity, sourceDateTime, sourceCity, options)
  );

  return {
    sourceSnapshot,
    targetSnapshots,
    dstStatus,
    sourceDateTime,
  };
}

/**
 * Generates a 24-hour comparison timeline matrix for a given date in the source city
 * across multiple cities, useful for interactive visual time strip comparison.
 */
export function generate24HourTimeline(
  sourceCity: CityInfo,
  dateISO: string,
  cities: CityInfo[],
  workingHours: WorkingHoursRange
): Array<{
  city: CityInfo;
  hours: Array<{
    sourceHour: number;
    localHour: number;
    localMinute: number;
    localTimeLabel: string;
    dayDiff: number;
    dayPeriod: DayPeriod;
    isWorkingHour: boolean;
    isDaylight: boolean;
  }>;
}> {
  const [year, month, day] = dateISO.split('-').map(Number);

  return cities.map((city) => {
    const hours = Array.from({ length: 24 }, (_, h) => {
      const refDt = DateTime.fromObject(
        { year, month, day, hour: h, minute: 0 },
        { zone: sourceCity.timezone }
      );
      const localDt = refDt.setZone(city.timezone);

      const refDay = DateTime.fromObject(
        { year: refDt.year, month: refDt.month, day: refDt.day },
        { zone: 'UTC' }
      );
      const localDay = DateTime.fromObject(
        { year: localDt.year, month: localDt.month, day: localDt.day },
        { zone: 'UTC' }
      );
      const dayDiff = Math.round(localDay.diff(refDay, 'days').days);

      const period = classifyHourPeriod(
        localDt.hour,
        localDt.minute,
        workingHours
      );

      return {
        sourceHour: h,
        localHour: localDt.hour,
        localMinute: localDt.minute,
        localTimeLabel: localDt.toFormat('HH:mm'),
        dayDiff,
        dayPeriod: period.dayPeriod,
        isWorkingHour: period.isWorkingHour,
        isDaylight: period.isDaylight,
      };
    });

    return { city, hours };
  });
}
