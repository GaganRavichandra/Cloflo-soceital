import type {
  CommunityReportItem,
  DepthBucket,
  ReportKind,
} from "../components/screens/ReportScreen.tsx";
import type { ConfirmedReportSignal } from "../engine/riskEngine.ts";

export interface ReportsListResponse {
  enabled: boolean;
  reports: CommunityReportItem[];
}

export async function fetchActiveReports(): Promise<ReportsListResponse> {
  const res = await fetch("/api/reports", { credentials: "include" });
  if (!res.ok) {
    throw new Error(`Reports fetch failed (${res.status})`);
  }
  return (await res.json()) as ReportsListResponse;
}

export async function submitCitizenReport(params: {
  lat: number;
  lng: number;
  type: ReportKind;
  depthBucket: DepthBucket;
  vehicleStuck: boolean;
  userLat?: number;
  userLng?: number;
}): Promise<CommunityReportItem> {
  const res = await fetch("/api/reports", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "create",
      lat: params.lat,
      lng: params.lng,
      type: params.type,
      depthBucket: params.depthBucket,
      vehicleStuck: params.vehicleStuck,
      ...(params.userLat != null && params.userLng != null
        ? { userLat: params.userLat, userLng: params.userLng }
        : {}),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Could not submit report (${res.status})`);
  }
  return data.report as CommunityReportItem;
}

export async function confirmCitizenReport(
  reportId: string,
  userCoords?: [number, number] | null,
): Promise<CommunityReportItem> {
  const res = await fetch("/api/reports", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "confirm",
      reportId,
      ...(userCoords ? { userLng: userCoords[0], userLat: userCoords[1] } : {}),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Could not confirm report (${res.status})`);
  }
  return data.report as CommunityReportItem;
}

export async function clearCitizenReport(
  reportId: string,
  userCoords?: [number, number] | null,
): Promise<{ removed: boolean; report?: CommunityReportItem }> {
  const res = await fetch("/api/reports", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "clear",
      reportId,
      ...(userCoords ? { userLng: userCoords[0], userLat: userCoords[1] } : {}),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Could not mark report cleared (${res.status})`);
  }
  return data as { removed: boolean; report?: CommunityReportItem };
}

export function toConfirmedReportSignals(reports: CommunityReportItem[]): ConfirmedReportSignal[] {
  return reports
    .filter((r) => r.confirmed)
    .map((r) => ({
      id: r.id,
      lng: r.lng,
      lat: r.lat,
      depthBucket: r.depthBucket,
      type: r.type,
      vehicleStuck: r.vehicleStuck,
      confirmed: true,
    }));
}
