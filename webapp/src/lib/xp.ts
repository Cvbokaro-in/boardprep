/** Tells the rank pills that XP was just earned, so they can fly a "+XP" chip in and refresh the ranks. Safe to call anywhere on the client. */
export const XP_EVENT = "xp:earned";

export function announceXp(xp: unknown, from?: Element | null): void {
  const n = Number(xp);
  if (typeof window === "undefined" || !Number.isFinite(n) || n <= 0) return;
  const r = from?.getBoundingClientRect();
  window.dispatchEvent(
    new CustomEvent(XP_EVENT, { detail: { xp: Math.round(n), x: r ? r.left + r.width / 2 : null, y: r ? r.top + r.height / 2 : null } })
  );
}
