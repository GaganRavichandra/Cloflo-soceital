import crypto from "node:crypto";
import {
  ALLOWED_DEPTH_BUCKETS,
  ALLOWED_REPORT_KINDS,
  REPORT_LIMITS,
  isReportsFeatureEnabled,
  isWithinBengaluruBbox,
  type AllowedDepthBucket,
  type AllowedReportKind,
} from "../../src/config/limits.config.ts";
import { SlidingWindowRateLimiter } from "./rateLimit.ts";

export interface StoredCitizenReport {
  id: string;
  lat: number;
  lng: number;
  cellKey: string;
  type: AllowedReportKind;
  depthBucket: AllowedDepthBucket;
  vehicleStuck: boolean;
  deviceHash: string;
  confirmers: string[];
  clearers: string[];
  confirmCount: number;
  clearCount: number;
  confirmed: boolean;
  quarantined: boolean;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface PublicCitizenReport {
  id: string;
  lat: number;
  lng: number;
  type: AllowedReportKind;
  depthBucket: AllowedDepthBucket;
  vehicleStuck: boolean;
  confirmCount: number;
  clearCount: number;
  confirmed: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
  setCookie?: string;
}

const COOKIE_NAME = "b2w_dev";
const ALLOWED_CREATE_KEYS = new Set([
  "action",
  "lat",
  "lng",
  "type",
  "depthBucket",
  "vehicleStuck",
  "userLat",
  "userLng",
  "website", // honeypot
  "company", // honeypot
]);
const ALLOWED_VOTE_KEYS = new Set([
  "action",
  "reportId",
  "userLat",
  "userLng",
  "website",
  "company",
]);

function haversineMeters(lng1: number, lat1: number, lng2: number, lat2: number): number {
  const R = 6371008.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function getCellKey(lng: number, lat: number): string {
  const col = Math.floor(lng / REPORT_LIMITS.cellSizeDeg);
  const row = Math.floor(lat / REPORT_LIMITS.cellSizeDeg);
  return `${row}_${col}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function getHmacSecret(env: Record<string, string | undefined>): string {
  return env.REPORT_HMAC_SECRET || env.ADMIN_SECRET || "bits2wave-dev-cookie-secret";
}

function signDeviceId(deviceId: string, secret: string): string {
  const sig = crypto.createHmac("sha256", secret).update(deviceId).digest("hex").slice(0, 24);
  return `${deviceId}.${sig}`;
}

function verifyDeviceToken(token: string, secret: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [deviceId, sig] = parts;
  if (!deviceId || deviceId.length < 8 || deviceId.length > 64 || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(deviceId).digest("hex").slice(0, 24);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return deviceId;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function toPublicReport(r: StoredCitizenReport): PublicCitizenReport {
  return {
    id: r.id,
    lat: r.lat,
    lng: r.lng,
    type: r.type,
    depthBucket: r.depthBucket,
    vehicleStuck: r.vehicleStuck,
    confirmCount: r.confirmCount,
    clearCount: r.clearCount,
    confirmed: r.confirmed,
    createdAt: new Date(r.createdAtMs).toISOString(),
    expiresAt: new Date(r.expiresAtMs).toISOString(),
  };
}

function csvEscape(v: unknown): string {
  const s = String(v ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

export class CitizenReportsStore {
  private reports = new Map<string, StoredCitizenReport>();
  private cellCooldown = new Map<string, number>();
  private deviceLimiter = new SlidingWindowRateLimiter();
  private ipLimiter = new SlidingWindowRateLimiter();
  private runtimeKillSwitch: boolean | null = null;
  private envSource: () => Record<string, string | undefined>;

  constructor(envSource: () => Record<string, string | undefined> = () => process.env) {
    this.envSource = envSource;
  }

  isEnabled(): boolean {
    if (this.runtimeKillSwitch !== null) return this.runtimeKillSwitch;
    return isReportsFeatureEnabled(this.envSource());
  }

  setKillSwitch(enabled: boolean): void {
    this.runtimeKillSwitch = enabled;
  }

  pruneExpired(nowMs = Date.now()): number {
    let removed = 0;
    for (const [id, r] of this.reports.entries()) {
      if (r.expiresAtMs <= nowMs) {
        this.reports.delete(id);
        removed++;
      }
    }
    return removed;
  }

  reset(): void {
    this.reports.clear();
    this.cellCooldown.clear();
    this.deviceLimiter.reset();
    this.ipLimiter.reset();
    this.runtimeKillSwitch = null;
  }

  resolveDeviceContext(headers: Record<string, string | string[] | undefined>): {
    deviceHash: string;
    setCookie?: string;
  } {
    const secret = getHmacSecret(this.envSource());
    const cookieHeader =
      typeof headers.cookie === "string"
        ? headers.cookie
        : Array.isArray(headers.cookie)
          ? headers.cookie[0]
          : undefined;
    const cookies = parseCookies(cookieHeader);
    const headerToken =
      typeof headers["x-device-token"] === "string" ? headers["x-device-token"] : undefined;

    const rawCandidate = cookies[COOKIE_NAME] || headerToken;
    const validId = rawCandidate ? verifyDeviceToken(rawCandidate, secret) : null;
    if (validId) {
      return { deviceHash: sha256Hex(validId) };
    }

    const freshId = crypto.randomBytes(12).toString("hex");
    const signed = signDeviceId(freshId, secret);
    const setCookie = `${COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`;
    return {
      deviceHash: sha256Hex(freshId),
      setCookie,
    };
  }

  private async mirrorToSupabase(
    path: string,
    method: "POST" | "PATCH" | "DELETE",
    payload?: Record<string, unknown>,
  ): Promise<void> {
    const env = this.envSource();
    const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey || typeof fetch !== "function") return;
    try {
      await fetch(`${url.replace(/\/$/, "")}/rest/v1/${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Prefer: "return=minimal",
        },
        body: payload ? JSON.stringify(payload) : undefined,
      });
    } catch {
      // Free-tier non-fatal fallback: in-memory state stays authoritative in edge instance
    }
  }

  listPublic(nowMs = Date.now()): { enabled: boolean; reports: PublicCitizenReport[] } {
    this.pruneExpired(nowMs);
    const enabled = this.isEnabled();
    if (!enabled) {
      return { enabled: false, reports: [] };
    }
    const active = Array.from(this.reports.values())
      .filter((r) => !r.quarantined && r.expiresAtMs > nowMs)
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .map(toPublicReport);
    return { enabled: true, reports: active };
  }

  listAdmin(nowMs = Date.now()): StoredCitizenReport[] {
    this.pruneExpired(nowMs);
    return Array.from(this.reports.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }

  exportCsv(nowMs = Date.now()): string {
    const rows = this.listAdmin(nowMs);
    const header = [
      "id",
      "created_at",
      "expires_at",
      "lat",
      "lng",
      "cell_key",
      "type",
      "depth_bucket",
      "vehicle_stuck",
      "confirm_count",
      "clear_count",
      "confirmed",
      "quarantined",
    ].join(",");
    const lines = rows.map((r) =>
      [
        r.id,
        new Date(r.createdAtMs).toISOString(),
        new Date(r.expiresAtMs).toISOString(),
        r.lat,
        r.lng,
        r.cellKey,
        r.type,
        r.depthBucket,
        r.vehicleStuck,
        r.confirmCount,
        r.clearCount,
        r.confirmed,
        r.quarantined,
      ]
        .map(csvEscape)
        .join(","),
    );
    return [header, ...lines].join("\n");
  }

  async handleWrite(params: {
    body: unknown;
    ip: string;
    headers: Record<string, string | string[] | undefined>;
    nowMs?: number;
  }): Promise<ApiResult> {
    const nowMs = params.nowMs ?? Date.now();
    this.pruneExpired(nowMs);

    const devCtx = this.resolveDeviceContext(params.headers);
    const wrap = (status: number, body: Record<string, unknown>): ApiResult => ({
      status,
      body,
      ...(devCtx.setCookie ? { setCookie: devCtx.setCookie } : {}),
    });

    if (!this.isEnabled()) {
      return wrap(503, { error: "Community reports are paused." });
    }

    if (!params.body || typeof params.body !== "object" || Array.isArray(params.body)) {
      return wrap(400, { error: "Invalid JSON payload." });
    }
    const payload = params.body as Record<string, unknown>;

    // Honeypot check
    if (
      (typeof payload.website === "string" && payload.website.trim() !== "") ||
      (typeof payload.company === "string" && payload.company.trim() !== "")
    ) {
      return wrap(400, { error: "Invalid submission." });
    }

    const action = typeof payload.action === "string" ? payload.action : "create";
    if (action !== "create" && action !== "confirm" && action !== "clear") {
      return wrap(400, { error: "Unsupported report action." });
    }

    // Strict schema check: reject unknown fields
    const allowedKeys = action === "create" ? ALLOWED_CREATE_KEYS : ALLOWED_VOTE_KEYS;
    for (const k of Object.keys(payload)) {
      if (!allowedKeys.has(k)) {
        return wrap(400, { error: `Unexpected field '${k}'.` });
      }
    }

    // Enforce IP rate limit across all writes (max 20/hr)
    const ipRes = this.ipLimiter.check(
      `ip:${params.ip}`,
      REPORT_LIMITS.ipMaxPerHour,
      60 * 60 * 1000,
      nowMs,
    );
    if (!ipRes.allowed) {
      return wrap(429, {
        error: "Rate limit reached for this network (20/hour). Please wait.",
        retryAfterSec: ipRes.retryAfterSec,
      });
    }

    if (action === "create") {
      const lat = Number(payload.lat);
      const lng = Number(payload.lng);
      if (!isWithinBengaluruBbox(lng, lat)) {
        return wrap(400, { error: "Coordinates must fall within Greater Bengaluru bounds." });
      }

      const type = payload.type as AllowedReportKind;
      if (!ALLOWED_REPORT_KINDS.includes(type)) {
        return wrap(400, { error: "Invalid report type." });
      }

      const depthBucket = payload.depthBucket as AllowedDepthBucket;
      if (!ALLOWED_DEPTH_BUCKETS.includes(depthBucket)) {
        return wrap(400, { error: "Invalid water depth selection." });
      }

      if (typeof payload.vehicleStuck !== "boolean") {
        return wrap(400, { error: "vehicleStuck must be boolean." });
      }

      if (payload.userLat != null && payload.userLng != null) {
        const uLat = Number(payload.userLat);
        const uLng = Number(payload.userLng);
        if (
          !Number.isFinite(uLat) ||
          !Number.isFinite(uLng) ||
          haversineMeters(lng, lat, uLng, uLat) > REPORT_LIMITS.proximityRadiusM
        ) {
          return wrap(403, {
            error: `Pin must be within ${REPORT_LIMITS.proximityRadiusM} m of your GPS position.`,
          });
        }
      }

      // Per-device hourly and daily limits
      const devHr = this.deviceLimiter.check(
        `dev-hr:${devCtx.deviceHash}`,
        REPORT_LIMITS.deviceMaxPerHour,
        60 * 60 * 1000,
        nowMs,
      );
      if (!devHr.allowed) {
        return wrap(429, {
          error: "Device hourly limit reached (max 3 reports/hour).",
          retryAfterSec: devHr.retryAfterSec,
        });
      }

      const devDay = this.deviceLimiter.check(
        `dev-day:${devCtx.deviceHash}`,
        REPORT_LIMITS.deviceMaxPerDay,
        24 * 60 * 60 * 1000,
        nowMs,
      );
      if (!devDay.allowed) {
        return wrap(429, {
          error: "Device daily limit reached (max 10 reports/day).",
          retryAfterSec: devDay.retryAfterSec,
        });
      }

      // Citywide active cap
      const activeList = Array.from(this.reports.values()).filter(
        (r) => !r.quarantined && r.expiresAtMs > nowMs,
      );
      if (activeList.length >= REPORT_LIMITS.cityMaxActivePins) {
        return wrap(429, { error: "Citywide active report cap reached. Try confirming an existing pin." });
      }

      // Cell cooldown & per-cell active cap
      const cellKey = getCellKey(lng, lat);
      const lastCellAt = this.cellCooldown.get(cellKey);
      if (lastCellAt != null && nowMs - lastCellAt < REPORT_LIMITS.cellCooldownMs) {
        return wrap(429, {
          error: "A pin was already added near this street recently. Confirm an existing nearby pin instead.",
          retryAfterSec: Math.ceil((REPORT_LIMITS.cellCooldownMs - (nowMs - lastCellAt)) / 1000),
        });
      }

      const cellActiveCount = activeList.filter((r) => r.cellKey === cellKey).length;
      if (cellActiveCount >= REPORT_LIMITS.cellMaxActivePins) {
        return wrap(429, {
          error: "Too many active pins in this 300 m area. Please confirm or clear an existing pin.",
        });
      }

      const id = `rep_${crypto.randomBytes(6).toString("hex")}`;
      const record: StoredCitizenReport = {
        id,
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
        cellKey,
        type,
        depthBucket,
        vehicleStuck: payload.vehicleStuck,
        deviceHash: devCtx.deviceHash,
        confirmers: [devCtx.deviceHash],
        clearers: [],
        confirmCount: 1,
        clearCount: 0,
        confirmed: false,
        quarantined: false,
        createdAtMs: nowMs,
        expiresAtMs: nowMs + REPORT_LIMITS.ttlMs,
      };
      this.reports.set(id, record);
      this.cellCooldown.set(cellKey, nowMs);

      await this.mirrorToSupabase("citizen_reports", "POST", {
        id: record.id,
        lat: record.lat,
        lng: record.lng,
        cell_key: record.cellKey,
        report_type: record.type,
        depth_bucket: record.depthBucket,
        vehicle_stuck: record.vehicleStuck,
        device_hash: record.deviceHash,
        confirm_count: 1,
        clear_count: 0,
        confirmed: false,
        quarantined: false,
        created_at: new Date(record.createdAtMs).toISOString(),
        expires_at: new Date(record.expiresAtMs).toISOString(),
      });

      return wrap(201, { report: toPublicReport(record) });
    }

    // confirm / clear action
    const reportId = typeof payload.reportId === "string" ? payload.reportId : "";
    const existing = this.reports.get(reportId);
    if (!existing || existing.quarantined || existing.expiresAtMs <= nowMs) {
      return wrap(404, { error: "Report not found or already expired." });
    }

    if (payload.userLat != null && payload.userLng != null) {
      const uLat = Number(payload.userLat);
      const uLng = Number(payload.userLng);
      if (
        !Number.isFinite(uLat) ||
        !Number.isFinite(uLng) ||
        haversineMeters(existing.lng, existing.lat, uLng, uLat) > REPORT_LIMITS.proximityRadiusM
      ) {
        return wrap(403, {
          error: `You must be within ${REPORT_LIMITS.proximityRadiusM} m of this report to ${action}.`,
        });
      }
    }

    if (action === "confirm") {
      if (existing.confirmers.includes(devCtx.deviceHash)) {
        return wrap(409, {
          error: "A separate device must confirm this report.",
        });
      }
      existing.confirmers.push(devCtx.deviceHash);
      existing.confirmCount = existing.confirmers.length;
      existing.confirmed = existing.confirmCount >= REPORT_LIMITS.confirmationsRequired;

      await this.mirrorToSupabase(
        `citizen_reports?id=eq.${encodeURIComponent(existing.id)}`,
        "PATCH",
        {
          confirm_count: existing.confirmCount,
          confirmed: existing.confirmed,
        },
      );
      return wrap(200, { report: toPublicReport(existing) });
    }

    // action === "clear"
    if (existing.clearers.includes(devCtx.deviceHash)) {
      return wrap(409, { error: "Already marked cleared from this device." });
    }
    existing.clearers.push(devCtx.deviceHash);
    existing.clearCount = existing.clearers.length;

    if (existing.clearCount >= REPORT_LIMITS.clearsRequired) {
      this.reports.delete(existing.id);
      await this.mirrorToSupabase(
        `citizen_reports?id=eq.${encodeURIComponent(existing.id)}`,
        "DELETE",
      );
      return wrap(200, { removed: true, reportId: existing.id });
    }

    await this.mirrorToSupabase(
      `citizen_reports?id=eq.${encodeURIComponent(existing.id)}`,
      "PATCH",
      { clear_count: existing.clearCount },
    );
    return wrap(200, { removed: false, report: toPublicReport(existing) });
  }

  quarantineReport(reportId: string, quarantined = true): StoredCitizenReport | null {
    const r = this.reports.get(reportId);
    if (!r) return null;
    r.quarantined = quarantined;
    void this.mirrorToSupabase(
      `citizen_reports?id=eq.${encodeURIComponent(reportId)}`,
      "PATCH",
      { quarantined },
    );
    return r;
  }
}

export const defaultReportsStore = new CitizenReportsStore();
