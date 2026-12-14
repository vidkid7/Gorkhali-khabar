const nepaliDigits = "०१२३४५६७८९";

/** Format admin dates deterministically in Nepal time on both server and client. */
export function formatAdminDate(value: Date | string | null | undefined): string {
  if (!value) return "—";

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kathmandu",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value: partValue }) => [type, partValue]));
  const isoDate = `${values.year}-${values.month}-${values.day}`;

  return isoDate.replace(/\d/g, (digit) => nepaliDigits[Number(digit)]);
}
