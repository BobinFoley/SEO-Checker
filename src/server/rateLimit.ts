const ADMIN_EMAILS = new Set(['bob@micromanagedmedia.com']);

const WINDOW_15M_MS = 15 * 60 * 1000;
const WINDOW_24H_MS = 24 * 60 * 60 * 1000;

const IP_BURST_LIMIT_15M = 30;
const USER_LIMIT_15M = 10;
const USER_LIMIT_24H = 30;
const ADMIN_LIMIT_15M = 60;
const ADMIN_LIMIT_24H = 500;

const ipBuckets = new Map<string, number[]>();
const userBuckets = new Map<string, number[]>();

function prune(timestamps: number[], cutoff: number): number[] {
  let idx = 0;
  while (idx < timestamps.length && timestamps[idx] < cutoff) {
    idx++;
  }
  return idx === 0 ? timestamps : timestamps.slice(idx);
}

function cleanupStore(store: Map<string, number[]>, maxAgeMs: number) {
  if (store.size < 500) return;
  const cutoff = Date.now() - maxAgeMs;
  for (const [key, list] of store.entries()) {
    const next = prune(list, cutoff);
    if (next.length === 0) store.delete(key);
    else store.set(key, next);
  }
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSec: number;
  remaining15m: number;
  remaining24h: number;
  limit15m: number;
  limit24h: number;
  message?: string;
}

export function checkIpRateLimit(rawIp: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const ip = (rawIp || 'unknown').split(',')[0].trim().slice(0, 80);
  cleanupStore(ipBuckets, WINDOW_15M_MS);

  const recent = prune(ipBuckets.get(ip) || [], now - WINDOW_15M_MS);
  if (recent.length >= IP_BURST_LIMIT_15M) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_15M_MS - now) / 1000));
    ipBuckets.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  ipBuckets.set(ip, recent);
  return { allowed: true, retryAfterSec: 0 };
}

export function checkUserRateLimit(uid: string, email: string): RateLimitDecision {
  const now = Date.now();
  const isAdmin = ADMIN_EMAILS.has(email.toLowerCase());
  const limit15m = isAdmin ? ADMIN_LIMIT_15M : USER_LIMIT_15M;
  const limit24h = isAdmin ? ADMIN_LIMIT_24H : USER_LIMIT_24H;

  cleanupStore(userBuckets, WINDOW_24H_MS);

  const history24h = prune(userBuckets.get(uid) || [], now - WINDOW_24H_MS);
  const cutoff15m = now - WINDOW_15M_MS;
  const recent15m = history24h.filter((t) => t >= cutoff15m);

  if (recent15m.length >= limit15m) {
    const retryAfterSec = Math.max(1, Math.ceil((recent15m[0] + WINDOW_15M_MS - now) / 1000));
    userBuckets.set(uid, history24h);
    return {
      allowed: false,
      retryAfterSec,
      remaining15m: 0,
      remaining24h: Math.max(0, limit24h - history24h.length),
      limit15m,
      limit24h,
      message: `Rate limit reached (${limit15m} audits per 15 minutes). Please wait ${Math.ceil(retryAfterSec / 60)} minute${Math.ceil(retryAfterSec / 60) === 1 ? '' : 's'} before running another audit.`,
    };
  }

  if (history24h.length >= limit24h) {
    const retryAfterSec = Math.max(1, Math.ceil((history24h[0] + WINDOW_24H_MS - now) / 1000));
    userBuckets.set(uid, history24h);
    return {
      allowed: false,
      retryAfterSec,
      remaining15m: Math.max(0, limit15m - recent15m.length),
      remaining24h: 0,
      limit15m,
      limit24h,
      message: `Daily audit limit reached (${limit24h} audits per 24 hours). Your quota resets automatically as earlier audits expire.`,
    };
  }

  history24h.push(now);
  userBuckets.set(uid, history24h);

  return {
    allowed: true,
    retryAfterSec: 0,
    remaining15m: Math.max(0, limit15m - (recent15m.length + 1)),
    remaining24h: Math.max(0, limit24h - history24h.length),
    limit15m,
    limit24h,
  };
}
