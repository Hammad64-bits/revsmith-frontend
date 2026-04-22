/**
 * Converts a date string (ISO format or any valid date string) to UTC ISO string.
 * If the input is already in UTC format, it ensures proper handling.
 * This is useful for converting user's local time inputs to UTC before sending to database.
 * 
 * @param dateString - Date string in ISO format or any format parseable by Date
 * @returns UTC ISO string (YYYY-MM-DDTHH:mm:ss.sssZ)
 */
export function convertToUTC(dateString: string | null | undefined): string {
  if (!dateString) {
    throw new Error("Date string is required");
  }

  // Parse the date string - Date constructor handles ISO strings and local time
  const date = new Date(dateString);
  
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date string: ${dateString}`);
  }

  // toISOString() always returns UTC time in ISO 8601 format
  return date.toISOString();
}

/**
 * Validates if a string is a valid ISO date string
 * @param value - String to validate
 * @returns true if valid ISO date string, false otherwise
 */
export function isIsoDateString(value: string | null | undefined): boolean {
  if (!value) return false;
  const d = new Date(value);
  return !isNaN(d.getTime());
}

