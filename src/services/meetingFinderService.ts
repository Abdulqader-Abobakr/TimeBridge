import { DateTime } from '../lib/luxon.ts';
import { getCityById } from '../data/cities.ts';
import type {
  DateFormatOption,
  FinderParticipantConfig,
  FinderSlotParticipantDetail,
  Language,
  MeetingSuggestionSlot,
  TimeFormat,
} from '../types/index.ts';
import {
  formatDateByPreference,
  formatTimeByPreference,
} from './timezoneService.ts';

export interface FinderQueryInput {
  participants: FinderParticipantConfig[];
  referenceCityId: string;
  startDateISO: string; // YYYY-MM-DD
  endDateISO: string;   // YYYY-MM-DD
  durationMinutes: number; // e.g., 30, 45, 60, 90, 120
  stepMinutes?: number;    // default 30
  maxResults?: number;     // default 20
  timeFormat: TimeFormat;
  dateFormat: DateFormatOption;
  language: Language;
}

/**
 * Evaluates a single participant's local start and end interval against their preferred working hours.
 * Uses a deterministic mathematical scoring formula:
 * - 100 points: Entire meeting duration falls strictly within [workingHours.startHour, workingHours.endHour].
 *   Plus a micro-bonus (up to +5) for being close to the golden core of the work day (10:00 - 15:00) for tie-breaking.
 * - 55 points: Acceptable shoulder hours (07:00 to workingHours.startHour OR workingHours.endHour to 21:00)
 *   where the meeting is outside core working hours but not during deep sleep (22:00 - 06:59).
 * - 25 points: Late evening / early morning boundary (06:00-07:00 or 21:00-22:00).
 * - 0 points: Deep night hours (22:00 - 05:59).
 */
export function scoreParticipantInterval(
  localStart: DateTime,
  localEnd: DateTime,
  workingStartHour: number,
  workingEndHour: number
): {
  status: 'work' | 'Acceptable' | 'night';
  baseScore: number;
  convenienceBonus: number;
  startHourFloat: number;
  endHourFloat: number;
} {
  const startHourFloat = localStart.hour + localStart.minute / 60;
  // Compute end hour relative to the start day so meetings crossing midnight have endHourFloat > 24
  const durationHours = localEnd.diff(localStart, 'minutes').minutes / 60;
  const endHourFloat = startHourFloat + durationHours;

  // Check if entire meeting falls within working hours on the same local day
  const isStrictlyInWorkingHours =
    startHourFloat >= workingStartHour && endHourFloat <= workingEndHour;

  if (isStrictlyInWorkingHours) {
    // Center of working hours
    const midMeeting = (startHourFloat + endHourFloat) / 2;
    const midWork = (workingStartHour + workingEndHour) / 2;
    const halfSpan = Math.max(1, (workingEndHour - workingStartHour) / 2);
    const distFromCenter = Math.min(1, Math.abs(midMeeting - midWork) / halfSpan);
    const convenienceBonus = Math.round((1 - distFromCenter) * 5);

    return {
      status: 'work',
      baseScore: 100,
      convenienceBonus,
      startHourFloat,
      endHourFloat,
    };
  }

  // Check if entire meeting falls within awake/acceptable shoulder hours [07:00, 21:30]
  const isWithinShoulderHours =
    startHourFloat >= 7 && endHourFloat <= 21.5;

  if (isWithinShoulderHours) {
    // Calculate how close it is to working hours
    const overlapStart = Math.max(startHourFloat, workingStartHour);
    const overlapEnd = Math.min(endHourFloat, workingEndHour);
    const overlapRatio =
      overlapEnd > overlapStart
        ? (overlapEnd - overlapStart) / Math.max(0.25, durationHours)
        : 0;

    const baseScore = Math.round(50 + overlapRatio * 30); // 50 to 80
    return {
      status: 'Acceptable',
      baseScore,
      convenienceBonus: 0,
      startHourFloat,
      endHourFloat,
    };
  }

  // Check boundary awake hours [06:00, 22:30]
  if (startHourFloat >= 6 && endHourFloat <= 22.5) {
    return {
      status: 'Acceptable',
      baseScore: 30,
      convenienceBonus: 0,
      startHourFloat,
      endHourFloat,
    };
  }

  // Night hours (22:30 - 05:59)
  return {
    status: 'night',
    baseScore: 0,
    convenienceBonus: 0,
    startHourFloat,
    endHourFloat,
  };
}

/**
 * Deterministic mathematical Meeting Time Finder.
 * Scans candidate time slots across the date range in steps of `stepMinutes` (default 30 mins),
 * evaluates all participants' local times using IANA timezones (respecting DST transitions on each date),
 * scores and ranks the best slots.
 */
export function findOptimalMeetingTimes(
  input: FinderQueryInput
): MeetingSuggestionSlot[] {
  const {
    participants,
    referenceCityId,
    startDateISO,
    endDateISO,
    durationMinutes,
    stepMinutes = 30,
    maxResults = 24,
    timeFormat,
    dateFormat,
    language,
  } = input;

  if (!participants.length || durationMinutes <= 0) {
    return [];
  }

  const refCity = getCityById(referenceCityId);

  const startDt = DateTime.fromISO(startDateISO, {
    zone: refCity.timezone,
  }).startOf('day');
  let endDt = DateTime.fromISO(endDateISO, {
    zone: refCity.timezone,
  }).endOf('day');

  if (!startDt.isValid) return [];
  if (!endDt.isValid || endDt < startDt) {
    endDt = startDt.endOf('day');
  }

  // Limit range to max 14 days to keep calculation instantaneous
  const maxEndDt = startDt.plus({ days: 14 }).endOf('day');
  if (endDt > maxEndDt) {
    endDt = maxEndDt;
  }

  const slots: Array<MeetingSuggestionSlot & { _rawTieBreaker: number }> = [];

  let cursor = startDt;
  let slotIndex = 0;

  while (cursor.plus({ minutes: durationMinutes }) <= endDt) {
    const slotStartRef = cursor;
    const slotEndRef = cursor.plus({ minutes: durationMinutes });

    const refDayStart = DateTime.fromObject(
      {
        year: slotStartRef.year,
        month: slotStartRef.month,
        day: slotStartRef.day,
      },
      { zone: 'UTC' }
    );

    let sumBaseScore = 0;
    let sumBonus = 0;
    let inWorkingHoursCount = 0;
    let acceptableCount = 0;
    let nightCount = 0;

    const participantDetails: FinderSlotParticipantDetail[] = participants.map(
      (p) => {
        const city = getCityById(p.cityId);
        const localStart = slotStartRef.setZone(city.timezone);
        const localEnd = slotEndRef.setZone(city.timezone);

        const localDayStart = DateTime.fromObject(
          {
            year: localStart.year,
            month: localStart.month,
            day: localStart.day,
          },
          { zone: 'UTC' }
        );
        const dayDiffFromRef = Math.round(
          localDayStart.diff(refDayStart, 'days').days
        );

        const evalResult = scoreParticipantInterval(
          localStart,
          localEnd,
          p.workingHours.startHour,
          p.workingHours.endHour
        );

        sumBaseScore += evalResult.baseScore;
        sumBonus += evalResult.convenienceBonus;

        if (evalResult.status === 'work') {
          inWorkingHoursCount++;
        } else if (evalResult.status === 'Acceptable') {
          acceptableCount++;
        } else {
          nightCount++;
        }

        return {
          participantId: p.id,
          label: p.label,
          city,
          localStartFormatted: formatTimeByPreference(
            localStart,
            timeFormat,
            language
          ),
          localEndFormatted: formatTimeByPreference(
            localEnd,
            timeFormat,
            language
          ),
          localDateFormatted: formatDateByPreference(
            localStart,
            dateFormat,
            language
          ),
          isoDate: localStart.toFormat('yyyy-MM-dd'),
          dayDiffFromRef,
          status: evalResult.status,
          score: evalResult.baseScore,
          startHourFloat: evalResult.startHourFloat,
          endHourFloat: evalResult.endHourFloat,
        };
      }
    );

    const totalParticipants = participants.length;
    // Average base score (0..100), with heavy penalty if anyone is in deep night
    const avgBase = sumBaseScore / totalParticipants;
    const nightPenalty = (nightCount / totalParticipants) * 35;
    const totalScore = Math.max(
      0,
      Math.min(100, Math.round(avgBase - nightPenalty))
    );

    let suitabilityLevel: MeetingSuggestionSlot['suitabilityLevel'] = 'poor';
    if (inWorkingHoursCount === totalParticipants) {
      suitabilityLevel = 'ideal';
    } else if (nightCount === 0 && totalScore >= 65) {
      suitabilityLevel = 'good';
    } else if (nightCount === 0 || totalScore >= 45) {
      suitabilityLevel = 'fair';
    }

    slots.push({
      id: `slot-${slotIndex++}-${slotStartRef.toUTC().toMillis()}`,
      utcStartISO: slotStartRef.toUTC().toISO() || '',
      utcEndISO: slotEndRef.toUTC().toISO() || '',
      refDateISO: slotStartRef.toFormat('yyyy-MM-dd'),
      refStartTime24: slotStartRef.toFormat('HH:mm'),
      refStartFormatted: formatTimeByPreference(
        slotStartRef,
        timeFormat,
        language
      ),
      refEndFormatted: formatTimeByPreference(slotEndRef, timeFormat, language),
      refDateFormatted: formatDateByPreference(
        slotStartRef,
        dateFormat,
        language
      ),
      totalScore,
      inWorkingHoursCount,
      acceptableCount,
      nightCount,
      totalParticipants,
      suitabilityLevel,
      participantDetails,
      _rawTieBreaker: sumBonus,
    });

    cursor = cursor.plus({ minutes: stepMinutes });
  }

  // Sort slots deterministically:
  // 1. Most participants in working hours
  // 2. Fewest participants in night hours
  // 3. Highest totalScore
  // 4. Highest convenience bonus (closer to center of working day)
  // 5. Earlier chronological time
  slots.sort((a, b) => {
    if (b.inWorkingHoursCount !== a.inWorkingHoursCount) {
      return b.inWorkingHoursCount - a.inWorkingHoursCount;
    }
    if (a.nightCount !== b.nightCount) {
      return a.nightCount - b.nightCount;
    }
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    if (b._rawTieBreaker !== a._rawTieBreaker) {
      return b._rawTieBreaker - a._rawTieBreaker;
    }
    return a.utcStartISO.localeCompare(b.utcStartISO);
  });

  return slots.slice(0, maxResults).map(({ _rawTieBreaker, ...slot }) => slot);
}
