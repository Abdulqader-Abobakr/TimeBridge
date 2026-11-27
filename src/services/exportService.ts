import { DateTime } from 'luxon';
import { getCityById } from '../data/cities';
import {
  DateFormatOption,
  Language,
  Meeting,
  TimeFormat,
  WorkingHoursRange,
} from '../types';
import {
  formatDateByPreference,
  formatTimeByPreference,
  getCityTimeSnapshot,
} from './timezoneService';

export interface MeetingParticipantRow {
  participantId: string;
  name: string;
  role: string;
  cityName: string;
  countryName: string;
  timezone: string;
  utcOffset: string;
  localDate: string;
  localStartTime: string;
  localEndTime: string;
  dayDifference: number;
  isWithinWorkHours: boolean;
}

/**
 * Computes localized schedule rows for all participants in a meeting.
 */
export function buildMeetingScheduleRows(
  meeting: Meeting,
  options: {
    timeFormat: TimeFormat;
    dateFormat: DateFormatOption;
    language: Language;
  }
): {
  refCityName: string;
  refCountryName: string;
  refTimezone: string;
  refDateFormatted: string;
  refStartTimeFormatted: string;
  refEndTimeFormatted: string;
  rows: MeetingParticipantRow[];
} {
  const { timeFormat, dateFormat, language } = options;
  const refCity = getCityById(meeting.referenceCityId);
  const [year, month, day] = meeting.dateISO.split('-').map(Number);
  const [hour, minute] = meeting.startTime24.split(':').map(Number);

  const startRef = DateTime.fromObject(
    { year, month, day, hour, minute },
    { zone: refCity.timezone }
  );
  const endRef = startRef.plus({ minutes: meeting.durationMinutes });

  const rows: MeetingParticipantRow[] = meeting.participants.map((p) => {
    const city = getCityById(p.cityId);
    const snapStart = getCityTimeSnapshot(city, startRef, refCity, {
      timeFormat,
      dateFormat,
      language,
      workingHours: p.workingHours,
    });
    const localEnd = endRef.setZone(city.timezone);
    const endHourFloat =
      snapStart.hour24 +
      snapStart.minute / 60 +
      meeting.durationMinutes / 60;
    const startHourFloat = snapStart.hour24 + snapStart.minute / 60;
    const isWithinWorkHours =
      startHourFloat >= p.workingHours.startHour &&
      endHourFloat <= p.workingHours.endHour;

    return {
      participantId: p.id,
      name: p.name,
      role: p.role || '',
      cityName: language === 'ar' ? city.nameAr : city.nameEn,
      countryName: language === 'ar' ? city.countryAr : city.countryEn,
      timezone: city.timezone,
      utcOffset: snapStart.utcOffsetFormatted,
      localDate: snapStart.localDateFormatted,
      localStartTime: snapStart.localTimeFormatted,
      localEndTime: formatTimeByPreference(localEnd, timeFormat, language),
      dayDifference: snapStart.dayDifferenceFromRef,
      isWithinWorkHours,
    };
  });

  return {
    refCityName: language === 'ar' ? refCity.nameAr : refCity.nameEn,
    refCountryName: language === 'ar' ? refCity.countryAr : refCity.countryEn,
    refTimezone: refCity.timezone,
    refDateFormatted: formatDateByPreference(startRef, dateFormat, language),
    refStartTimeFormatted: formatTimeByPreference(
      startRef,
      timeFormat,
      language
    ),
    refEndTimeFormatted: formatTimeByPreference(endRef, timeFormat, language),
    rows,
  };
}

/**
 * Generates a formatted plain-text summary of a meeting for clipboard sharing.
 */
export function formatMeetingAsText(
  meeting: Meeting,
  options: {
    timeFormat: TimeFormat;
    dateFormat: DateFormatOption;
    language: Language;
  }
): string {
  const { language } = options;
  const schedule = buildMeetingScheduleRows(meeting, options);

  if (language === 'ar') {
    const lines = [
      `📅 اجتماع: ${meeting.title}`,
      meeting.description ? `📝 الوصف: ${meeting.description}` : '',
      `⏱️ المدة: ${meeting.durationMinutes} دقيقة`,
      `🌍 التوقيت المرجعي (${schedule.refCityName} - ${schedule.refTimezone}):`,
      `   ${schedule.refDateFormatted} | ${schedule.refStartTimeFormatted} - ${schedule.refEndTimeFormatted}`,
      '',
      '👥 مواعيد المشاركين حسب التوقيت المحلي:',
      ...schedule.rows.map((r) => {
        const dayBadge =
          r.dayDifference > 0
            ? ' (+1 يوم)'
            : r.dayDifference < 0
            ? ' (-1 يوم)'
            : '';
        const statusIcon = r.isWithinWorkHours ? '✅' : '⚠️';
        return `${statusIcon} ${r.name} (${r.cityName}، ${r.countryName} - ${r.utcOffset}): ${r.localStartTime} - ${r.localEndTime} | ${r.localDate}${dayBadge}`;
      }),
      '',
      'تم الإنشاء بواسطة TimeBridge',
    ].filter(Boolean);
    return lines.join('\n');
  }

  const lines = [
    `📅 Meeting: ${meeting.title}`,
    meeting.description ? `📝 Description: ${meeting.description}` : '',
    `⏱️ Duration: ${meeting.durationMinutes} minutes`,
    `🌍 Reference Time (${schedule.refCityName} - ${schedule.refTimezone}):`,
    `   ${schedule.refDateFormatted} | ${schedule.refStartTimeFormatted} - ${schedule.refEndTimeFormatted}`,
    '',
    '👥 Participant Local Times:',
    ...schedule.rows.map((r) => {
      const dayBadge =
        r.dayDifference > 0
          ? ' (+1 day)'
          : r.dayDifference < 0
          ? ' (-1 day)'
          : '';
      const statusIcon = r.isWithinWorkHours ? '✅' : '⚠️';
      return `${statusIcon} ${r.name} (${r.cityName}, ${r.countryName} - ${r.utcOffset}): ${r.localStartTime} - ${r.localEndTime} | ${r.localDate}${dayBadge}`;
    }),
    '',
    'Generated by TimeBridge',
  ].filter(Boolean);
  return lines.join('\n');
}

/**
 * Generates and downloads a UTF-8 CSV file (with BOM for Excel Arabic compatibility).
 */
export function exportMeetingToCSV(
  meeting: Meeting,
  options: {
    timeFormat: TimeFormat;
    dateFormat: DateFormatOption;
    language: Language;
  }
): void {
  const { language } = options;
  const schedule = buildMeetingScheduleRows(meeting, options);

  const headers =
    language === 'ar'
      ? [
          'عنوان الاجتماع',
          'المشارك',
          'الدور',
          'المدينة',
          'الدولة',
          'المنطقة الزمنية (IANA)',
          'فارق UTC',
          'التاريخ المحلي',
          'وقت البدء',
          'وقت الانتهاء',
          'فرق اليوم',
          'ضمن ساعات العمل',
        ]
      : [
          'Meeting Title',
          'Participant',
          'Role',
          'City',
          'Country',
          'IANA Timezone',
          'UTC Offset',
          'Local Date',
          'Start Time',
          'End Time',
          'Day Difference',
          'Within Work Hours',
        ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvRows = [
    headers.map(escapeCsv).join(','),
    ...schedule.rows.map((r) =>
      [
        meeting.title,
        r.name,
        r.role,
        r.cityName,
        r.countryName,
        r.timezone,
        r.utcOffset,
        r.localDate,
        r.localStartTime,
        r.localEndTime,
        r.dayDifference === 0
          ? '0'
          : r.dayDifference > 0
          ? `+${r.dayDifference}`
          : `${r.dayDifference}`,
        r.isWithinWorkHours
          ? language === 'ar'
            ? 'نعم'
            : 'Yes'
          : language === 'ar'
          ? 'لا'
          : 'No',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  // Add UTF-8 BOM (\uFEFF) so Excel opens Arabic characters properly
  const csvContent = '\uFEFF' + csvRows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = meeting.title
    .replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, '_')
    .slice(0, 40);
  link.href = url;
  link.setAttribute('download', `TimeBridge_${safeName || 'Meeting'}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports a clean, standalone PDF document of the meeting schedule.
 * Uses an off-screen high-DPI HTML5 Canvas renderer so that both Arabic (RTL) and English (LTR)
 * typography render crisply inside the downloaded PDF file without corrupted glyphs.
 */
export async function exportMeetingToPDF(
  meeting: Meeting,
  options: {
    timeFormat: TimeFormat;
    dateFormat: DateFormatOption;
    language: Language;
  }
): Promise<void> {
  const { language } = options;
  const isAr = language === 'ar';
  const schedule = buildMeetingScheduleRows(meeting, options);

  // Build high-resolution canvas representing an A4 landscape/portrait sheet
  const width = 1200;
  const rowHeight = 52;
  const headerHeight = 250;
  const footerHeight = 80;
  const height = Math.max(
    850,
    headerHeight + (schedule.rows.length + 1) * rowHeight + footerHeight
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Top Banner (Dark Blue & Cyan Accent)
  const grad = ctx.createLinearGradient(0, 0, width, 160);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 165);

  // Cyan Bottom Border on Banner
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(0, 165, width, 5);

  ctx.direction = isAr ? 'rtl' : 'ltr';
  const alignX = isAr ? width - 50 : 50;
  ctx.textAlign = isAr ? 'right' : 'left';

  // Brand Title
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 20px Cairo, Inter, sans-serif';
  ctx.fillText('TimeBridge • Global Meeting Schedule', alignX, 42);

  // Meeting Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Cairo, Inter, sans-serif';
  ctx.fillText(meeting.title, alignX, 85);

  // Subtitle / Reference Info
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '18px Cairo, Inter, sans-serif';
  const refLine = isAr
    ? `المدينة المرجعية: ${schedule.refCityName} (${schedule.refTimezone}) | التاريخ: ${schedule.refDateFormatted} | الوقت: ${schedule.refStartTimeFormatted} - ${schedule.refEndTimeFormatted} (${meeting.durationMinutes} دقيقة)`
    : `Reference: ${schedule.refCityName} (${schedule.refTimezone}) | Date: ${schedule.refDateFormatted} | Time: ${schedule.refStartTimeFormatted} - ${schedule.refEndTimeFormatted} (${meeting.durationMinutes} min)`;
  ctx.fillText(refLine, alignX, 125);

  if (meeting.description) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px Cairo, Inter, sans-serif';
    ctx.fillText(meeting.description.slice(0, 110), alignX, 150);
  }

  // Table Layout
  const tableTop = 200;
  const tableLeft = 40;
  const tableWidth = width - 80;

  // Table Header
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(tableLeft, tableTop, tableWidth, rowHeight);

  const cols = isAr
    ? [
        { label: 'الحالة', x: tableLeft + 100 },
        { label: 'التاريخ المحلي', x: tableLeft + 270 },
        { label: 'الوقت المحلي', x: tableLeft + 500 },
        { label: 'المنطقة الزمنية', x: tableLeft + 760 },
        { label: 'المدينة والدولة', x: tableLeft + 940 },
        { label: 'المشارك', x: tableLeft + tableWidth - 25 },
      ]
    : [
        { label: 'Participant', x: tableLeft + 25 },
        { label: 'City & Country', x: tableLeft + 250 },
        { label: 'Timezone', x: tableLeft + 480 },
        { label: 'Local Time', x: tableLeft + 700 },
        { label: 'Local Date', x: tableLeft + 920 },
        { label: 'Work Hours', x: tableLeft + 1040 },
      ];

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px Cairo, Inter, sans-serif';
  cols.forEach((col) => {
    ctx.fillText(col.label, col.x, tableTop + 32);
  });

  // Table Rows
  schedule.rows.forEach((row, idx) => {
    const y = tableTop + (idx + 1) * rowHeight;
    ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f1f5f9';
    ctx.fillRect(tableLeft, y, tableWidth, rowHeight);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.strokeRect(tableLeft, y, tableWidth, rowHeight);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px Cairo, Inter, sans-serif';

    const dayDiffLabel =
      row.dayDifference > 0
        ? isAr
          ? ' (+1 يوم)'
          : ' (+1d)'
        : row.dayDifference < 0
        ? isAr
          ? ' (-1 يوم)'
          : ' (-1d)'
        : '';

    const statusLabel = row.isWithinWorkHours
      ? isAr
        ? 'ضمن العمل'
        : 'In Work Hours'
      : isAr
      ? 'خارج العمل'
      : 'Off Hours';

    if (isAr) {
      ctx.fillText(row.name, cols[5].x, y + 32);
      ctx.font = '15px Cairo, Inter, sans-serif';
      ctx.fillText(`${row.cityName}، ${row.countryName}`, cols[4].x, y + 32);
      ctx.fillStyle = '#475569';
      ctx.fillText(`${row.timezone} (${row.utcOffset})`, cols[3].x, y + 32);
      ctx.fillStyle = '#0284c7';
      ctx.font = 'bold 15px Cairo, Inter, sans-serif';
      ctx.fillText(
        `${row.localStartTime} - ${row.localEndTime}`,
        cols[2].x,
        y + 32
      );
      ctx.fillStyle = '#334155';
      ctx.font = '15px Cairo, Inter, sans-serif';
      ctx.fillText(`${row.localDate}${dayDiffLabel}`, cols[1].x, y + 32);
      ctx.fillStyle = row.isWithinWorkHours ? '#15803d' : '#b45309';
      ctx.font = 'bold 14px Cairo, Inter, sans-serif';
      ctx.fillText(statusLabel, cols[0].x, y + 32);
    } else {
      ctx.fillText(row.name, cols[0].x, y + 32);
      ctx.font = '15px Cairo, Inter, sans-serif';
      ctx.fillText(`${row.cityName}, ${row.countryName}`, cols[1].x, y + 32);
      ctx.fillStyle = '#475569';
      ctx.fillText(`${row.timezone} (${row.utcOffset})`, cols[2].x, y + 32);
      ctx.fillStyle = '#0284c7';
      ctx.font = 'bold 15px Cairo, Inter, sans-serif';
      ctx.fillText(
        `${row.localStartTime} - ${row.localEndTime}`,
        cols[3].x,
        y + 32
      );
      ctx.fillStyle = '#334155';
      ctx.font = '15px Cairo, Inter, sans-serif';
      ctx.fillText(`${row.localDate}${dayDiffLabel}`, cols[4].x, y + 32);
      ctx.fillStyle = row.isWithinWorkHours ? '#15803d' : '#b45309';
      ctx.font = 'bold 14px Cairo, Inter, sans-serif';
      ctx.fillText(statusLabel, cols[5].x, y + 32);
    }
  });

  // Footer
  const footerY = height - 30;
  ctx.fillStyle = '#64748b';
  ctx.font = '14px Cairo, Inter, sans-serif';
  ctx.fillText(
    isAr
      ? 'تم التصدير بواسطة تطبيق TimeBridge — مقارنة التوقيت العالمي وتنظيم الاجتماعات'
      : 'Exported via TimeBridge — World Clock & Global Meeting Planner',
    alignX,
    footerY
  );

  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  const { jsPDF } = await import('jspdf');
  const orientation = width > height ? 'l' : 'p';
  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [width, height],
  });
  pdf.addImage(imgData, 'PNG', 0, 0, width, height);

  const safeName = meeting.title
    .replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, '_')
    .slice(0, 40);
  pdf.save(`TimeBridge_${safeName || 'Schedule'}.pdf`);
}

/**
 * Triggers a clean print dialog for the meeting or comparison schedule.
 */
export function printScheduleView(): void {
  window.print();
}

/**
 * Encodes a meeting into a shareable URL with base64 JSON payload so anyone opening the link
 * can view and import the meeting directly.
 */
export function createMeetingShareUrl(meeting: Meeting): string {
  try {
    const payload = JSON.stringify(meeting);
    const encoded = btoa(encodeURIComponent(payload));
    const url = new URL(window.location.href);
    url.searchParams.set('shareMeeting', encoded);
    return url.toString();
  } catch {
    return window.location.href;
  }
}

/**
 * Decodes a shared meeting from URL query parameters if present.
 */
export function parseSharedMeetingFromUrl(): Meeting | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('shareMeeting');
    if (!encoded) return null;
    const json = decodeURIComponent(atob(encoded));
    const parsed = JSON.parse(json) as Meeting;
    if (parsed && parsed.title && parsed.dateISO && parsed.startTime24) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
