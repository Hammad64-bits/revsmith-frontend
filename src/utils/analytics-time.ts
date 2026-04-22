export type DurationUnit = "minutes" | "hours";

/**
 * Converts a UTC timestamp string to a local time Date object.
 * Handles timestamps with or without timezone indicators.
 * If the timestamp doesn't have a timezone indicator, it's assumed to be UTC.
 * 
 * @param utcTimestamp - UTC timestamp string (ISO format or any parseable date string)
 * @returns Date object representing the local time equivalent, or null if timestamp is invalid
 */
export function convertUtcToLocal(utcTimestamp: string | null | undefined): Date | null {
  if (!utcTimestamp) {
    console.log('[convertUtcToLocal] No timestamp provided:', utcTimestamp);
    return null;
  }

  // Convert to string if it's not already
  const timestampStr = String(utcTimestamp).trim();
  if (timestampStr === '') {
    console.log('[convertUtcToLocal] Empty timestamp string');
    return null;
  }

  try {
    // Normalize space to 'T' for ISO format (PostgreSQL often uses spaces)
    // Replace the first space between date and time with 'T'
    // Handle formats like "2024-01-01 12:00:00" or "2024-01-01 12:00:00.123456"
    let normalized = timestampStr;
    
    // Match date pattern (YYYY-MM-DD) followed by space(s) and time pattern (HH:MM:SS)
    const dateTimeMatch = timestampStr.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2}(?:\.\d+)?)/);
    if (dateTimeMatch) {
      normalized = `${dateTimeMatch[1]}T${dateTimeMatch[2]}`;
    }
    
    // If timestamp already has timezone indicator (Z or +/-HH:MM), use it directly
    if (normalized.includes('Z') || /[+-]\d{2}:\d{2}$/.test(normalized)) {
      const date = new Date(normalized);
      if (isNaN(date.getTime())) {
        console.log('[convertUtcToLocal] Invalid date with timezone:', normalized);
        return null;
      }
      return date;
    }

    // If timestamp doesn't have timezone indicator, assume it's UTC and append 'Z'
    // PostgreSQL timestamps without timezone are typically UTC
    // Make sure we have a proper ISO format before appending Z
    // Handle formats like "2024-01-01T12:00:00" or "2024-01-01T12:00:00.123"
    if (!normalized.includes('T')) {
      // If still no T, try parsing as-is first
      const dateTry = new Date(normalized);
      if (!isNaN(dateTry.getTime())) {
        return dateTry;
      }
      console.log('[convertUtcToLocal] No T separator and parse failed:', normalized);
      return null;
    }

    const utcString = `${normalized}Z`;
    const date = new Date(utcString);
    
    if (isNaN(date.getTime())) {
      // Try parsing without the Z as a fallback
      const fallbackDate = new Date(normalized);
      if (!isNaN(fallbackDate.getTime())) {
        console.log('[convertUtcToLocal] Fallback parse succeeded (without Z):', normalized);
        return fallbackDate;
      }
      console.log('[convertUtcToLocal] All parse attempts failed:', normalized, '->', utcString);
      return null;
    }

    return date;
  } catch (e) {
    console.log('[convertUtcToLocal] Exception:', e, 'for timestamp:', utcTimestamp);
    return null;
  }
}

/**
 * Converts a UTC timestamp string to a local time ISO string.
 * Useful when you need to maintain the string format but in local time.
 * 
 * @param utcTimestamp - UTC timestamp string
 * @returns Local time ISO string (without timezone indicator), or empty string if invalid
 */
export function convertUtcToLocalIso(utcTimestamp: string | null | undefined): string {
  const localDate = convertUtcToLocal(utcTimestamp);
  if (!localDate) return '';
  
  // Format as ISO string but remove the 'Z' to get local time representation
  const year = localDate.getFullYear();
  const month = String(localDate.getMonth() + 1).padStart(2, '0');
  const day = String(localDate.getDate()).padStart(2, '0');
  const hours = String(localDate.getHours()).padStart(2, '0');
  const minutes = String(localDate.getMinutes()).padStart(2, '0');
  const seconds = String(localDate.getSeconds()).padStart(2, '0');
  const ms = String(localDate.getMilliseconds()).padStart(3, '0');
  
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${ms}`;
}

export function autoscaleDuration(seconds: number, maxSeconds?: number): { unit: DurationUnit; value: number } {
  const reference = typeof maxSeconds === "number" ? maxSeconds : seconds;
  if (reference >= 3600) {
    return { unit: "hours", value: (seconds || 0) / 3600 };
  }
  return { unit: "minutes", value: (seconds || 0) / 60 };
}

export function formatHms(totalSeconds: number): string {
  if (!isFinite(totalSeconds) || totalSeconds <= 0) return "00:00";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.round(totalSeconds % 60);
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) {
    const hh = String(hours).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatHourTick(iso: string | null | undefined, spanMs?: number): string {
  if (!iso) return '';
  
  // Convert UTC timestamp to local time Date object
  const d = convertUtcToLocal(iso);
  if (!d || isNaN(d.getTime())) return iso || '';
  
  // getHours() and getMinutes() automatically return local time values
  const hours = d.getHours().toString().padStart(2, "0");
  const minutes = d.getMinutes().toString().padStart(2, "0");
  const monthShort = d.toLocaleString(undefined, { month: "short" });
  const day = d.getDate();

  if (typeof spanMs === "number") {
    const oneDay = 24 * 60 * 60 * 1000;
    if (spanMs <= oneDay) return `${hours}:${minutes}`;
    if (spanMs <= 7 * oneDay) return `${monthShort} ${day} ${hours}:${minutes}`;
    return `${monthShort} ${day}`;
  }

  // Fallback heuristic: show HH:mm for recent dates, else show MMM d
  return `${hours}:${minutes}`;
}


