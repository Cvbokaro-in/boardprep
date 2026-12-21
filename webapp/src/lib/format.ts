/* Dates and counts as the school writes them, whatever the browser's own language is. */

/** 12 Dec 2026 */
export const formatDate = (value: string | number | Date) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** 12 Dec 2026, 4:05 pm */
export const formatDateTime = (value: string | number | Date) =>
  `${formatDate(value)}, ${new Date(value).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`;

/** "1 mark", "2 marks" */
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
