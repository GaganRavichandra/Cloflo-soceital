import { findRainCell } from "./_lib/rainGrid.ts";
import { SlidingWindowRateLimiter, getClientIp } from "./_lib/rateLimit.ts";

export interface RainHourSlot {
  timeIso: string;
  mmHr: number;
  precipProbPct: number | null;
}

export interface RainApiResponse {
  cellId: string;
  lat: number;
  lng: number;
  asOfTime: string;
  asOfIso: string;
  delayed: boolean;
  cached: boolean;
  cacheTtlMinutes: number;
  dailyCalls: number;
  dailyBudget: number;
  forecastLabel: string;
  attribution: string;
  hourly: RainHourSlot[];
  minutely15?: {
    interpolated: true;
    note: string;
    values: Array<{ timeIso: string; mmHr: number }>;
  };
}

interface CacheEntry {
  fetchedAtMs: number;
  payload: RainApiResponse;
}

export const RAIN_PROXY_CONFIG = {
  dailyBudget: 10000,
  throttleAtRatio: 0.8,
  staleOnlyAtRatio: 0.95,
  normalTtlMs: 20 * 60 * 1000,
  throttledTtlMs: 45 * 60 * 1000,
  ipLimitPerMin: 60,
};

const ipLimiter = new SlidingWindowRateLimiter();

export class RainProxyService {
  private cache = new Map<string, CacheEntry>();
  private dailyCounter = { dateKey: "", calls: 0 };
  private fetchImpl: typeof fetch;

  constructor(fetchImpl: typeof fetch = fetch) {
    this.fetchImpl = fetchImpl;
  }

  private ensureDay(nowMs: number) {
    const dateKey = new Date(nowMs).toISOString().slice(0, 10);
    if (this.dailyCounter.dateKey !== dateKey) {
      this.dailyCounter = { dateKey, calls: 0 };
    }
  }

  setDailyCallsForTest(calls: number, nowMs = Date.now()) {
    this.ensureDay(nowMs);
    this.dailyCounter.calls = calls;
  }

  getDailyCalls(nowMs = Date.now()): number {
    this.ensureDay(nowMs);
    return this.dailyCounter.calls;
  }

  clearCache() {
    this.cache.clear();
  }

  async queryCell(
    params: { cellId?: string; lat?: number; lng?: number; nowMs?: number },
  ): Promise<{ status: number; body: RainApiResponse | { error: string } }> {
    const nowMs = params.nowMs ?? Date.now();
    this.ensureDay(nowMs);

    const cell = findRainCell(params.cellId, params.lng, params.lat);
    const ratio = this.dailyCounter.calls / RAIN_PROXY_CONFIG.dailyBudget;
    const ttlMs =
      ratio >= RAIN_PROXY_CONFIG.throttleAtRatio
        ? RAIN_PROXY_CONFIG.throttledTtlMs
        : RAIN_PROXY_CONFIG.normalTtlMs;

    const existing = this.cache.get(cell.id);
    if (existing && nowMs - existing.fetchedAtMs < ttlMs) {
      return {
        status: 200,
        body: {
          ...existing.payload,
          cached: true,
          cacheTtlMinutes: Math.round(ttlMs / 60000),
          dailyCalls: this.dailyCounter.calls,
        },
      };
    }

    if (ratio >= RAIN_PROXY_CONFIG.staleOnlyAtRatio) {
      if (existing) {
        return {
          status: 200,
          body: {
            ...existing.payload,
            cached: true,
            delayed: true,
            cacheTtlMinutes: Math.round(ttlMs / 60000),
            dailyCalls: this.dailyCounter.calls,
          },
        };
      }
      return {
        status: 200,
        body: buildSafeFallbackResponse(cell, nowMs, this.dailyCounter.calls, ttlMs, true),
      };
    }

    try {
      this.dailyCounter.calls += 1;
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", String(cell.lat));
      url.searchParams.set("longitude", String(cell.lng));
      url.searchParams.set("hourly", "precipitation,precipitation_probability");
      url.searchParams.set("minutely_15", "precipitation");
      url.searchParams.set("forecast_days", "1");
      url.searchParams.set("timezone", "Asia/Kolkata");

      const res = await this.fetchImpl(url.toString(), {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        throw new Error(`Open-Meteo HTTP ${res.status}`);
      }
      const raw = await res.json();
      const payload = normalizeOpenMeteoPayload(raw, cell, nowMs, this.dailyCounter.calls, ttlMs);
      this.cache.set(cell.id, { fetchedAtMs: nowMs, payload });
      return { status: 200, body: payload };
    } catch {
      if (existing) {
        return {
          status: 200,
          body: {
            ...existing.payload,
            cached: true,
            delayed: true,
            dailyCalls: this.dailyCounter.calls,
          },
        };
      }
      return {
        status: 200,
        body: buildSafeFallbackResponse(cell, nowMs, this.dailyCounter.calls, ttlMs, true),
      };
    }
  }
}

function formatIstHhMm(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return new Date(ms).toISOString().slice(11, 16);
  }
}

function normalizeOpenMeteoPayload(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  raw: any,
  cell: { id: string; lat: number; lng: number },
  nowMs: number,
  dailyCalls: number,
  ttlMs: number,
): RainApiResponse {
  const times: string[] = Array.isArray(raw?.hourly?.time) ? raw.hourly.time : [];
  const precips: number[] = Array.isArray(raw?.hourly?.precipitation) ? raw.hourly.precipitation : [];
  const probs: number[] = Array.isArray(raw?.hourly?.precipitation_probability)
    ? raw.hourly.precipitation_probability
    : [];

  // Pick next 3 hours starting from current IST hour
  const nowIstPrefix = new Date(nowMs + 5.5 * 3600 * 1000).toISOString().slice(0, 13);
  let startIdx = times.findIndex((t) => t.slice(0, 13) >= nowIstPrefix);
  if (startIdx < 0) startIdx = 0;

  const hourly: RainHourSlot[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = Math.min(Math.max(0, times.length - 1), startIdx + i);
    hourly.push({
      timeIso: times[idx] || "",
      mmHr: Number(precips[idx] ?? 0) || 0,
      precipProbPct: probs[idx] != null ? Number(probs[idx]) : null,
    });
  }

  let minutely15: RainApiResponse["minutely15"];
  const mTimes: string[] = Array.isArray(raw?.minutely_15?.time) ? raw.minutely_15.time : [];
  const mPrecips: number[] = Array.isArray(raw?.minutely_15?.precipitation)
    ? raw.minutely_15.precipitation
    : [];
  if (mTimes.length > 0 && mPrecips.length > 0) {
    let mStart = mTimes.findIndex((t) => t.slice(0, 13) >= nowIstPrefix);
    if (mStart < 0) mStart = 0;
    minutely15 = {
      interpolated: true,
      note: "Smoothed 15-min estimate interpolated from coarser global model data (hourly is primary).",
      values: mTimes.slice(mStart, mStart + 12).map((t, k) => ({
        timeIso: t,
        mmHr: Number(((Number(mPrecips[mStart + k] ?? 0) || 0) * 4).toFixed(1)),
      })),
    };
  }

  return {
    cellId: cell.id,
    lat: cell.lat,
    lng: cell.lng,
    asOfTime: formatIstHhMm(nowMs),
    asOfIso: new Date(nowMs).toISOString(),
    delayed: false,
    cached: false,
    cacheTtlMinutes: Math.round(ttlMs / 60000),
    dailyCalls,
    dailyBudget: RAIN_PROXY_CONFIG.dailyBudget,
    forecastLabel: "Forecast (model)",
    attribution: "Weather data by Open-Meteo.com",
    hourly,
    ...(minutely15 ? { minutely15 } : {}),
  };
}

function buildSafeFallbackResponse(
  cell: { id: string; lat: number; lng: number },
  nowMs: number,
  dailyCalls: number,
  ttlMs: number,
  delayed: boolean,
): RainApiResponse {
  return {
    cellId: cell.id,
    lat: cell.lat,
    lng: cell.lng,
    asOfTime: formatIstHhMm(nowMs),
    asOfIso: new Date(nowMs).toISOString(),
    delayed,
    cached: false,
    cacheTtlMinutes: Math.round(ttlMs / 60000),
    dailyCalls,
    dailyBudget: RAIN_PROXY_CONFIG.dailyBudget,
    forecastLabel: "Forecast (model)",
    attribution: "Weather data by Open-Meteo.com",
    hourly: [
      { timeIso: "", mmHr: 0, precipProbPct: null },
      { timeIso: "", mmHr: 0, precipProbPct: null },
      { timeIso: "", mmHr: 0, precipProbPct: null },
    ],
  };
}

export const defaultRainService = new RainProxyService();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  const ip = getClientIp(req.headers || {});
  const rl = ipLimiter.check(`rain:${ip}`, RAIN_PROXY_CONFIG.ipLimitPerMin, 60 * 1000);
  if (!rl.allowed) {
    res.setHeader?.("Retry-After", String(rl.retryAfterSec));
    res.status?.(429).json?.({ error: "Too many rain requests, try again shortly." });
    return;
  }

  const query = req.query || {};
  const cellId = typeof query.cell === "string" ? query.cell : undefined;
  const lat = query.lat != null ? Number(query.lat) : undefined;
  const lng = query.lng != null ? Number(query.lng) : undefined;

  const out = await defaultRainService.queryCell({ cellId, lat, lng });
  res.setHeader?.("Cache-Control", `public, max-age=${RAIN_PROXY_CONFIG.normalTtlMs / 1000}`);
  res.status?.(out.status).json?.(out.body);
}
