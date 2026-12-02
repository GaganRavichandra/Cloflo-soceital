export const BENGALURU_BOUNDS = {
  minLng: 77.35,
  maxLng: 77.88,
  minLat: 12.75,
  maxLat: 13.22,
} as const;

export const REPORT_LIMITS = {
  /** Feature flag default (can be overridden by REPORTS_ENABLED=false or admin kill switch) */
  reportsEnabledDefault: true,
  /** Device rate limits */
  deviceMaxPerHour: 3,
  deviceMaxPerDay: 10,
  /** IP rate limits */
  ipMaxPerHour: 20,
  /** Spatial deduplication (~300 m grid cell in Bengaluru ~0.003 deg) */
  cellSizeDeg: 0.003,
  cellCooldownMs: 5 * 60 * 1000,
  cellMaxActivePins: 5,
  /** Global active pin cap */
  cityMaxActivePins: 2000,
  /** Proximity gate (meters) for confirming/clearing an existing pin when GPS is provided */
  proximityRadiusM: 300,
  /** Distinct device-token thresholds */
  confirmationsRequired: 2,
  clearsRequired: 2,
  /** Auto-expiry window */
  ttlMs: 6 * 60 * 60 * 1000,
  /** Cookie signing fallback dev secret (override via REPORT_HMAC_SECRET in prod) */
  maxNoteLength: 0,
} as const;

export type AllowedReportKind = "waterlogging" | "blocked_drain";
export type AllowedDepthBucket = "lt_10" | "10_30" | "gt_30";

export const ALLOWED_REPORT_KINDS: readonly AllowedReportKind[] = [
  "waterlogging",
  "blocked_drain",
] as const;

export const ALLOWED_DEPTH_BUCKETS: readonly AllowedDepthBucket[] = [
  "lt_10",
  "10_30",
  "gt_30",
] as const;

export function isReportsFeatureEnabled(env: Record<string, string | undefined> = {}): boolean {
  const flag = env.REPORTS_ENABLED ?? env.VITE_REPORTS_ENABLED;
  if (typeof flag === "string") {
    return flag.toLowerCase() !== "false" && flag !== "0";
  }
  return REPORT_LIMITS.reportsEnabledDefault;
}

export function isWithinBengaluruBbox(lng: number, lat: number): boolean {
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= BENGALURU_BOUNDS.minLng &&
    lng <= BENGALURU_BOUNDS.maxLng &&
    lat >= BENGALURU_BOUNDS.minLat &&
    lat <= BENGALURU_BOUNDS.maxLat
  );
}
