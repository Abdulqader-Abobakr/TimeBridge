/**
 * Luxon DateTime implementation backed directly by the ECMAScript Internationalization API
 * (Intl.DateTimeFormat & IANA Time Zone Database).
 *
 * Provides full IANA timezone conversion, dynamic DST offset calculation,
 * wall-clock time construction with DST gap/ambiguity detection, and formatting.
 */

export interface DateObjectUnits {
  year?: number;
  month?: number;
  day?: number;
  hour?: number;
  minute?: number;
  second?: number;
  millisecond?: number;
}

export interface DurationLikeObject {
  years?: number;
  months?: number;
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  milliseconds?: number;
}

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
}

const dtfCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(zone: string): Intl.DateTimeFormat {
  const key = zone;
  let fmt = dtfCache.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    dtfCache.set(key, fmt);
  }
  return fmt;
}

function isValidZone(zone: string): boolean {
  try {
    getFormatter(zone);
    return true;
  } catch {
    return false;
  }
}

function getZonedParts(epochMs: number, zone: string): ZonedParts {
  const fmt = getFormatter(zone);
  const parts = fmt.formatToParts(new Date(epochMs));
  let year = 1970;
  let month = 1;
  let day = 1;
  let hour = 0;
  let minute = 0;
  let second = 0;

  for (const p of parts) {
    switch (p.type) {
      case 'year':
        year = Number(p.value);
        break;
      case 'month':
        month = Number(p.value);
        break;
      case 'day':
        day = Number(p.value);
        break;
      case 'hour':
        hour = Number(p.value);
        if (hour === 24) hour = 0;
        break;
      case 'minute':
        minute = Number(p.value);
        break;
      case 'second':
        second = Number(p.value);
        break;
    }
  }

  const utcEquiv = new Date(Date.UTC(year, month - 1, day));
  const dow = utcEquiv.getUTCDay(); // 0=Sun..6=Sat
  const weekday = dow === 0 ? 7 : dow;

  return { year, month, day, hour, minute, second, weekday };
}

/**
 * Computes the exact IANA UTC offset in minutes for a given epoch timestamp and timezone.
 */
function computeOffsetMinutes(epochMs: number, zone: string): number {
  const parts = getZonedParts(epochMs, zone);
  const zonedAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
  const truncatedEpoch = Math.floor(epochMs / 1000) * 1000;
  return Math.round((zonedAsUtc - truncatedEpoch) / 60000);
}

/**
 * Resolves local wall-clock components (year, month, day, hour, minute, second) in an IANA zone
 * to a UTC epoch timestamp, faithfully handling DST spring-forward gaps and fall-back transitions.
 */
function wallTimeToEpochMs(
  units: Required<DateObjectUnits>,
  zone: string
): number {
  const rawUtc = Date.UTC(
    units.year,
    units.month - 1,
    units.day,
    units.hour,
    units.minute,
    units.second,
    units.millisecond
  );

  // Iterative offset refinement across DST boundaries
  const offset0 = computeOffsetMinutes(rawUtc, zone);
  const candidate1 = rawUtc - offset0 * 60000;
  const offset1 = computeOffsetMinutes(candidate1, zone);

  if (offset0 === offset1) {
    return candidate1;
  }

  const candidate2 = rawUtc - offset1 * 60000;
  const parts1 = getZonedParts(candidate1, zone);
  if (parts1.hour === units.hour && parts1.minute === units.minute) {
    return candidate1;
  }
  const parts2 = getZonedParts(candidate2, zone);
  if (parts2.hour === units.hour && parts2.minute === units.minute) {
    return candidate2;
  }

  // Spring-forward gap: advance forward by the transition delta (just as Luxon does)
  return candidate1;
}

export class DateTime {
  private readonly _ts: number;
  private readonly _zone: string;
  private readonly _locale: string;
  private readonly _valid: boolean;
  private readonly _parts: ZonedParts;
  private readonly _offset: number;

  private constructor(
    ts: number,
    zone = 'local',
    locale = 'en-US',
    valid = true
  ) {
    const resolvedZone =
      zone === 'local' || !zone
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
        : zone;

    const zoneOk = isValidZone(resolvedZone);
    this._valid = valid && !Number.isNaN(ts) && zoneOk;
    this._ts = this._valid ? ts : NaN;
    this._zone = zoneOk ? resolvedZone : 'UTC';
    this._locale = locale;

    if (this._valid) {
      this._parts = getZonedParts(this._ts, this._zone);
      this._offset = computeOffsetMinutes(this._ts, this._zone);
    } else {
      this._parts = {
        year: 1970,
        month: 1,
        day: 1,
        hour: 0,
        minute: 0,
        second: 0,
        weekday: 4,
      };
      this._offset = 0;
    }
  }

  static now(): DateTime {
    return new DateTime(Date.now(), 'local');
  }

  static utc(
    year?: number,
    month = 1,
    day = 1,
    hour = 0,
    minute = 0,
    second = 0,
    millisecond = 0
  ): DateTime {
    if (year === undefined) {
      return new DateTime(Date.now(), 'UTC');
    }
    return new DateTime(
      Date.UTC(year, month - 1, day, hour, minute, second, millisecond),
      'UTC'
    );
  }

  static fromMillis(
    ms: number,
    options?: { zone?: string; locale?: string }
  ): DateTime {
    return new DateTime(ms, options?.zone || 'local', options?.locale || 'en-US');
  }

  static fromObject(
    obj: DateObjectUnits,
    options?: { zone?: string; locale?: string }
  ): DateTime {
    const zone =
      options?.zone && options.zone !== 'local'
        ? options.zone
        : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    if (!isValidZone(zone)) {
      return new DateTime(NaN, 'UTC', options?.locale || 'en-US', false);
    }
    const nowParts = getZonedParts(Date.now(), zone);
    const units: Required<DateObjectUnits> = {
      year: obj.year ?? nowParts.year,
      month: obj.month ?? nowParts.month,
      day: obj.day ?? nowParts.day,
      hour: obj.hour ?? 0,
      minute: obj.minute ?? 0,
      second: obj.second ?? 0,
      millisecond: obj.millisecond ?? 0,
    };

    if (
      units.month < 1 ||
      units.month > 12 ||
      units.day < 1 ||
      units.day > 31 ||
      units.hour < 0 ||
      units.hour > 23 ||
      units.minute < 0 ||
      units.minute > 59
    ) {
      return new DateTime(NaN, zone, options?.locale || 'en-US', false);
    }

    const ts = wallTimeToEpochMs(units, zone);
    return new DateTime(ts, zone, options?.locale || 'en-US', true);
  }

  static fromISO(
    text: string,
    options?: { zone?: string; locale?: string }
  ): DateTime {
    if (!text || typeof text !== 'string') {
      return new DateTime(NaN, options?.zone || 'local', 'en-US', false);
    }
    const zone =
      options?.zone && options.zone !== 'local'
        ? options.zone
        : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

    // Match YYYY-MM-DD or YYYY-MM-DDTHH:mm(:ss)
    const m = text.match(
      /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:?\d{2})?)?$/
    );
    if (!m) {
      const parsed = Date.parse(text);
      if (Number.isNaN(parsed)) {
        return new DateTime(NaN, zone, options?.locale || 'en-US', false);
      }
      return new DateTime(parsed, zone, options?.locale || 'en-US', true);
    }

    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const hour = m[4] ? Number(m[4]) : 0;
    const minute = m[5] ? Number(m[5]) : 0;
    const second = m[6] ? Number(m[6]) : 0;
    const tzPart = m[8];

    if (tzPart) {
      const parsed = Date.parse(text);
      return new DateTime(
        parsed,
        options?.zone || 'UTC',
        options?.locale || 'en-US',
        !Number.isNaN(parsed)
      );
    }

    return DateTime.fromObject(
      { year, month, day, hour, minute, second, millisecond: 0 },
      { zone, locale: options?.locale }
    );
  }

  get isValid(): boolean {
    return this._valid;
  }

  get year(): number {
    return this._parts.year;
  }

  get month(): number {
    return this._parts.month;
  }

  get day(): number {
    return this._parts.day;
  }

  get hour(): number {
    return this._parts.hour;
  }

  get minute(): number {
    return this._parts.minute;
  }

  get second(): number {
    return this._parts.second;
  }

  get weekday(): number {
    return this._parts.weekday;
  }

  get offset(): number {
    return this._offset;
  }

  get zoneName(): string {
    return this._zone;
  }

  get offsetNameShort(): string {
    if (!this._valid) return '';
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: this._zone,
        timeZoneName: 'short',
      }).formatToParts(new Date(this._ts));
      return parts.find((p) => p.type === 'timeZoneName')?.value || '';
    } catch {
      return '';
    }
  }

  get isInDST(): boolean {
    if (!this._valid) return false;
    const jan = DateTime.fromObject(
      { year: this.year, month: 1, day: 1, hour: 12 },
      { zone: this._zone }
    );
    const jul = DateTime.fromObject(
      { year: this.year, month: 7, day: 1, hour: 12 },
      { zone: this._zone }
    );
    if (jan.offset === jul.offset) return false;
    return this.offset === Math.max(jan.offset, jul.offset);
  }

  setZone(zone: string): DateTime {
    return new DateTime(this._ts, zone, this._locale, this._valid);
  }

  setLocale(locale: string): DateTime {
    return new DateTime(this._ts, this._zone, locale, this._valid);
  }

  toUTC(): DateTime {
    return new DateTime(this._ts, 'UTC', this._locale, this._valid);
  }

  toMillis(): number {
    return this._ts;
  }

  valueOf(): number {
    return this._ts;
  }

  plus(dur: DurationLikeObject): DateTime {
    if (!this._valid) return this;
    let ts = this._ts;

    if (dur.years || dur.months || dur.days) {
      const targetYear = this.year + (dur.years || 0);
      const targetMonth = this.month + (dur.months || 0);
      const targetDay = this.day + (dur.days || 0);
      const d = new Date(
        Date.UTC(
          targetYear,
          targetMonth - 1,
          targetDay,
          this.hour,
          this.minute,
          this.second
        )
      );
      const shifted = DateTime.fromObject(
        {
          year: d.getUTCFullYear(),
          month: d.getUTCMonth() + 1,
          day: d.getUTCDate(),
          hour: this.hour,
          minute: this.minute,
          second: this.second,
        },
        { zone: this._zone, locale: this._locale }
      );
      ts = shifted.toMillis();
    }

    const deltaMs =
      ((dur.hours || 0) * 3600 +
        (dur.minutes || 0) * 60 +
        (dur.seconds || 0)) *
        1000 +
      (dur.milliseconds || 0);

    return new DateTime(ts + deltaMs, this._zone, this._locale, true);
  }

  minus(dur: DurationLikeObject): DateTime {
    return this.plus({
      years: dur.years ? -dur.years : undefined,
      months: dur.months ? -dur.months : undefined,
      days: dur.days ? -dur.days : undefined,
      hours: dur.hours ? -dur.hours : undefined,
      minutes: dur.minutes ? -dur.minutes : undefined,
      seconds: dur.seconds ? -dur.seconds : undefined,
      milliseconds: dur.milliseconds ? -dur.milliseconds : undefined,
    });
  }

  startOf(unit: 'day' | 'hour' | 'minute'): DateTime {
    if (!this._valid) return this;
    if (unit === 'day') {
      return DateTime.fromObject(
        {
          year: this.year,
          month: this.month,
          day: this.day,
          hour: 0,
          minute: 0,
          second: 0,
          millisecond: 0,
        },
        { zone: this._zone, locale: this._locale }
      );
    }
    if (unit === 'hour') {
      return DateTime.fromObject(
        {
          year: this.year,
          month: this.month,
          day: this.day,
          hour: this.hour,
          minute: 0,
          second: 0,
          millisecond: 0,
        },
        { zone: this._zone, locale: this._locale }
      );
    }
    return DateTime.fromObject(
      {
        year: this.year,
        month: this.month,
        day: this.day,
        hour: this.hour,
        minute: this.minute,
        second: 0,
        millisecond: 0,
      },
      { zone: this._zone, locale: this._locale }
    );
  }

  endOf(unit: 'day'): DateTime {
    if (!this._valid) return this;
    if (unit === 'day') {
      return DateTime.fromObject(
        {
          year: this.year,
          month: this.month,
          day: this.day,
          hour: 23,
          minute: 59,
          second: 59,
          millisecond: 999,
        },
        { zone: this._zone, locale: this._locale }
      );
    }
    return this;
  }

  diff(
    other: DateTime,
    unit: 'days' | 'hours' | 'minutes' | 'seconds' = 'milliseconds' as 'seconds'
  ): { days: number; hours: number; minutes: number; seconds: number } {
    const diffMs = this._ts - other.toMillis();
    return {
      days: diffMs / 86400000,
      hours: diffMs / 3600000,
      minutes: diffMs / 60000,
      seconds: diffMs / 1000,
    };
  }

  toISO(): string | null {
    if (!this._valid) return null;
    if (this._zone === 'UTC') {
      return new Date(this._ts).toISOString();
    }
    const sign = this._offset >= 0 ? '+' : '-';
    const abs = Math.abs(this._offset);
    const oh = String(Math.floor(abs / 60)).padStart(2, '0');
    const om = String(abs % 60).padStart(2, '0');
    return `${this.toFormat('yyyy-MM-dd')}T${this.toFormat('HH:mm:ss')}${sign}${oh}:${om}`;
  }

  toISODate(): string | null {
    if (!this._valid) return null;
    return this.toFormat('yyyy-MM-dd');
  }

  toFormat(fmt: string): string {
    if (!this._valid) return 'Invalid DateTime';
    const yyyy = String(this.year).padStart(4, '0');
    const MM = String(this.month).padStart(2, '0');
    const dd = String(this.day).padStart(2, '0');
    const HH = String(this.hour).padStart(2, '0');
    const h12 = this.hour % 12 === 0 ? 12 : this.hour % 12;
    const hh = String(h12).padStart(2, '0');
    const mm = String(this.minute).padStart(2, '0');
    const ss = String(this.second).padStart(2, '0');
    const a = this.hour < 12 ? 'AM' : 'PM';

    if (fmt.includes('LLL')) {
      const monthShort = new Intl.DateTimeFormat(this._locale, {
        timeZone: this._zone,
        month: 'short',
      }).format(new Date(this._ts));
      return fmt
        .replace('yyyy', yyyy)
        .replace('LLL', monthShort)
        .replace('dd', dd)
        .replace('HH', HH)
        .replace('hh', hh)
        .replace('mm', mm)
        .replace('ss', ss)
        .replace('a', a);
    }

    return fmt
      .replace('yyyy', yyyy)
      .replace('MM', MM)
      .replace('dd', dd)
      .replace('HH', HH)
      .replace('hh', hh)
      .replace('mm', mm)
      .replace('ss', ss)
      .replace('a', a);
  }
}
