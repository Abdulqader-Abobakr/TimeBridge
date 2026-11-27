import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getCityById } from '../data/cities.ts';
import { DateTime } from '../lib/luxon.ts';
import {
  findOptimalMeetingTimes,
  scoreParticipantInterval,
} from '../services/meetingFinderService.ts';
import {
  convertTimeAcrossCities,
  detectDstTransitionStatus,
  formatRelativeOffset,
  formatUtcOffset,
  getCityTimeSnapshot,
} from '../services/timezoneService.ts';

describe('TimeBridge Timezone & DST Conversion Engine (IANA + Luxon)', () => {
  it('accurately converts time between Riyadh (UTC+3), London, New York, and Tokyo in Winter (Standard Time)', () => {
    const riyadh = getCityById('riyadh');
    const london = getCityById('london');
    const newYork = getCityById('new-york');
    const tokyo = getCityById('tokyo');

    // January 15, 2026 at 15:00 in Riyadh (Asia/Riyadh is UTC+3)
    const result = convertTimeAcrossCities(
      riyadh,
      '2026-01-15',
      '15:00',
      [london, newYork, tokyo],
      {
        timeFormat: '24h',
        dateFormat: 'YYYY-MM-DD',
        language: 'en',
        workingHours: { startHour: 9, endHour: 17 },
      }
    );

    assert.equal(result.sourceSnapshot.localTime24, '15:00');
    assert.equal(result.sourceSnapshot.utcOffsetFormatted, 'UTC+03:00');

    const [londonSnap, nySnap, tokyoSnap] = result.targetSnapshots;

    // London in January is GMT (UTC+00:00) -> 12:00 (-3 hours from Riyadh)
    assert.equal(londonSnap.localTime24, '12:00');
    assert.equal(londonSnap.offsetMinutesFromRef, -180);
    assert.equal(londonSnap.isDST, false);

    // New York in January is EST (UTC-05:00) -> 07:00 (-8 hours from Riyadh)
    assert.equal(nySnap.localTime24, '07:00');
    assert.equal(nySnap.offsetMinutesFromRef, -480);
    assert.equal(nySnap.isDST, false);

    // Tokyo in January is JST (UTC+09:00) -> 21:00 (+6 hours from Riyadh)
    assert.equal(tokyoSnap.localTime24, '21:00');
    assert.equal(tokyoSnap.offsetMinutesFromRef, 360);
    assert.equal(tokyoSnap.isDST, false);
  });

  it('dynamically adjusts offsets during Summer Daylight Saving Time (DST) without hardcoded offsets', () => {
    const riyadh = getCityById('riyadh');
    const london = getCityById('london');
    const newYork = getCityById('new-york');

    // July 15, 2026 at 15:00 in Riyadh (UTC+3, no DST)
    const result = convertTimeAcrossCities(
      riyadh,
      '2026-07-15',
      '15:00',
      [london, newYork],
      {
        timeFormat: '24h',
        dateFormat: 'YYYY-MM-DD',
        language: 'ar',
        workingHours: { startHour: 9, endHour: 17 },
      }
    );

    const [londonSnap, nySnap] = result.targetSnapshots;

    // London in July is BST (UTC+01:00) -> 13:00 (-2 hours from Riyadh instead of -3)
    assert.equal(londonSnap.localTime24, '13:00');
    assert.equal(londonSnap.offsetMinutesFromRef, -120);
    assert.equal(londonSnap.isDST, true);

    // New York in July is EDT (UTC-04:00) -> 08:00 (-7 hours from Riyadh instead of -8)
    assert.equal(nySnap.localTime24, '08:00');
    assert.equal(nySnap.offsetMinutesFromRef, -420);
    assert.equal(nySnap.isDST, true);
  });

  it('handles fractional time zones such as Mumbai (Asia/Kolkata UTC+05:30) and date rollover (+1 / -1 day)', () => {
    const riyadh = getCityById('riyadh');
    const mumbai = getCityById('mumbai');
    const tokyo = getCityById('tokyo');
    const la = getCityById('los-angeles');

    // 2026-11-27 at 22:30 in Riyadh
    const result = convertTimeAcrossCities(
      riyadh,
      '2026-11-27',
      '22:30',
      [mumbai, tokyo, la],
      {
        timeFormat: '24h',
        dateFormat: 'YYYY-MM-DD',
        language: 'en',
        workingHours: { startHour: 9, endHour: 17 },
      }
    );

    const [mumbaiSnap, tokyoSnap, laSnap] = result.targetSnapshots;

    // Mumbai is +2h 30m ahead of Riyadh -> 01:00 on 2026-11-28 (+1 day)
    assert.equal(mumbaiSnap.localTime24, '01:00');
    assert.equal(mumbaiSnap.isoDate, '2026-11-28');
    assert.equal(mumbaiSnap.dayDifferenceFromRef, 1);
    assert.equal(mumbaiSnap.offsetMinutesFromRef, 150);

    // Tokyo is +6h ahead of Riyadh -> 04:30 on 2026-11-28 (+1 day)
    assert.equal(tokyoSnap.localTime24, '04:30');
    assert.equal(tokyoSnap.dayDifferenceFromRef, 1);

    // Los Angeles is UTC-8 in November (-11h from Riyadh) -> 11:30 on 2026-11-27 (same day)
    assert.equal(laSnap.localTime24, '11:30');
    assert.equal(laSnap.dayDifferenceFromRef, 0);
  });

  it('detects non-existent spring-forward DST transition gap in America/New_York', () => {
    // On March 8, 2026 in America/New_York, clocks jump from 01:59:59 EST to 03:00:00 EDT.
    // 02:30 does not exist!
    const dstCheck = detectDstTransitionStatus(
      '2026-03-08',
      '02:30',
      'America/New_York'
    );

    assert.equal(dstCheck.status, 'spring-forward-gap');
    assert.ok(dstCheck.resolvedDateTime.isValid);
    assert.notEqual(dstCheck.resolvedDateTime.hour, 2);
  });

  it('formats UTC and relative offsets in both Arabic and English accurately', () => {
    assert.equal(formatUtcOffset(180), 'UTC+03:00');
    assert.equal(formatUtcOffset(-300), 'UTC-05:00');
    assert.equal(formatUtcOffset(330), 'UTC+05:30');

    assert.equal(formatRelativeOffset(0, 'ar'), 'نفس التوقيت');
    assert.equal(formatRelativeOffset(0, 'en'), 'Same time');
    assert.equal(formatRelativeOffset(150, 'en'), '+2:30h');
    assert.equal(formatRelativeOffset(-180, 'ar'), '-3 ساعات');
  });
});

describe('TimeBridge Deterministic Meeting Time Finder Algorithm', () => {
  it('scores an interval strictly inside working hours at 100 base points', () => {
    const start = DateTime.fromObject(
      { year: 2026, month: 11, day: 28, hour: 10, minute: 0 },
      { zone: 'Asia/Riyadh' }
    );
    const end = start.plus({ minutes: 60 });

    const score = scoreParticipantInterval(start, end, 9, 17);
    assert.equal(score.status, 'work');
    assert.equal(score.baseScore, 100);
  });

  it('scores deep night hours (02:00 - 03:00) at 0 points with night status', () => {
    const start = DateTime.fromObject(
      { year: 2026, month: 11, day: 28, hour: 2, minute: 0 },
      { zone: 'America/New_York' }
    );
    const end = start.plus({ minutes: 60 });

    const score = scoreParticipantInterval(start, end, 9, 17);
    assert.equal(score.status, 'night');
    assert.equal(score.baseScore, 0);
  });

  it('finds optimal overlapping working hours across Riyadh, Dubai, and London', () => {
    // Riyadh (UTC+3, 09-17), Dubai (UTC+4, 09-17), London (UTC+0 in Nov, 09-17)
    // Overlap in UTC:
    // Dubai 09:00-17:00 = UTC 05:00-13:00
    // Riyadh 09:00-17:00 = UTC 06:00-14:00
    // London 09:00-17:00 = UTC 09:00-17:00
    // Common intersection: UTC 09:00-13:00 -> Riyadh 12:00-16:00
    const slots = findOptimalMeetingTimes({
      participants: [
        {
          id: 'p1',
          label: 'Riyadh',
          cityId: 'riyadh',
          workingHours: { startHour: 9, endHour: 17 },
        },
        {
          id: 'p2',
          label: 'Dubai',
          cityId: 'dubai',
          workingHours: { startHour: 9, endHour: 17 },
        },
        {
          id: 'p3',
          label: 'London',
          cityId: 'london',
          workingHours: { startHour: 9, endHour: 17 },
        },
      ],
      referenceCityId: 'riyadh',
      startDateISO: '2026-11-28',
      endDateISO: '2026-11-28',
      durationMinutes: 60,
      stepMinutes: 30,
      maxResults: 10,
      timeFormat: '24h',
      dateFormat: 'YYYY-MM-DD',
      language: 'en',
    });

    assert.ok(slots.length > 0);
    const topSlot = slots[0];

    // All 3 participants must be in working hours for the top-ranked slot
    assert.equal(topSlot.inWorkingHoursCount, 3);
    assert.equal(topSlot.totalParticipants, 3);
    assert.equal(topSlot.nightCount, 0);
    assert.equal(topSlot.totalScore, 100);
    assert.equal(topSlot.suitabilityLevel, 'ideal');

    // Reference time in Riyadh must be between 12:00 and 15:00
    const riyadhHour = Number(topSlot.refStartTime24.split(':')[0]);
    assert.ok(
      riyadhHour >= 12 && riyadhHour <= 15,
      `Expected Riyadh hour between 12 and 15, got ${topSlot.refStartTime24}`
    );
  });
});
