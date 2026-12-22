import "server-only";
import { isIP } from "node:net";

const clean = (raw: string | null | undefined) => {
  let ip = (raw ?? "").trim().slice(0, 64);
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) ip = ip.replace(/:\d+$/, ""); // 1.2.3.4:5678
  ip = ip.replace(/^\[([^\]]+)\](?::\d+)?$/, "$1").replace(/^::ffff:(?=\d+\.)/i, "");
  return isIP(ip) ? ip.toLowerCase() : "";
};

const isPrivate = (ip: string) =>
  /^(?:10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip) ||
  /^(?:::1$|f[cd]|fe[89ab])/.test(ip);

/** An IPv6 visitor usually owns a whole /64, so count the /64 and not one of its endless addresses. */
function bucket(ip: string) {
  if (isIP(ip) !== 6) return ip;
  const [head, tail = ""] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = ip.includes("::") ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

/*
 * The visitor's address, for rate limiting.
 * A visitor can send any X-Forwarded-For they like; each proxy on the way ADDS the address it saw to the right. So the entry to
 * trust is the right-most public one, never the left-most. Vercel and Railway set X-Real-IP themselves, so there it is used first.
 */
function resolveClientIp(headers: Headers): string {
  if (process.env.VERCEL || process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_PROJECT_ID) {
    const real = clean(headers.get("x-real-ip"));
    if (real) return real;
  }
  const chain = (headers.get("x-forwarded-for") ?? "").split(",").map(clean).filter(Boolean);
  for (let i = chain.length - 1; i >= 0; i--) if (!isPrivate(chain[i])) return chain[i];
  const last = chain[chain.length - 1];
  return last || "unknown";
}

/** Full visitor address for security audit records; rate limiting should use clientIp(). */
export const clientIpAddress = resolveClientIp;

/** IPv6 visitors are bucketed by /64 so address rotation cannot bypass rate limits. */
export function clientIp(headers: Headers): string {
  return bucket(resolveClientIp(headers));
}
