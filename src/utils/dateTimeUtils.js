/**
 * Date/time helpers used across admin tables.
 *
 * Goal: show Gregorian date + time consistently, even when Firestore returns Timestamps.
 */

/**
 * Convert various date-like values into a JS Date.
 * Supports:
 * - JS Date
 * - ISO strings / numbers
 * - Firestore Timestamp (has .toDate())
 * - Firestore Timestamp-like object ({ seconds, nanoseconds })
 */
export function toJsDate(value) {
  if (!value) return null;

  if (value instanceof Date) return value;

  // Firestore Timestamp
  if (typeof value === "object" && typeof value.toDate === "function") {
    const d = value.toDate();
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
  }

  // Timestamp-like
  if (typeof value === "object" && typeof value.seconds === "number") {
    const d = new Date(value.seconds * 1000);
    return !Number.isNaN(d.getTime()) ? d : null;
  }

  // string/number
  const d = new Date(value);
  return !Number.isNaN(d.getTime()) ? d : null;
}

/**
 * Format a date-time value as Gregorian date + time.
 * Returns { date, time, combined } where combined is "DD/MM/YYYY - HH:MM".
 */
export function formatGregorianDateTime(value, opts = {}) {
  const {
    locale = "en-GB",
    timeLocale = "en-GB",
    use24Hour = true,
  } = opts;

  const d = toJsDate(value);
  if (!d) return { date: "-", time: "-", combined: "-" };

  const date = d.toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const time = d.toLocaleTimeString(timeLocale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: !use24Hour ? true : false,
  });

  return { date, time, combined: `${date} - ${time}` };
}


