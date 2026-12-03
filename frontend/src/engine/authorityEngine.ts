import { classifyRiskScore } from "../config/risk.config.ts";
import { computeCellScore, coordToCellIndex, type RiskGridData } from "./riskEngine.ts";
import type { CommunityReportItem } from "../components/screens/ReportScreen.tsx";
import type { WardRankingRow } from "../components/screens/AuthorityScreen.tsx";

export interface AuthorityZoneRow extends WardRankingRow {
  highSevereCells: number;
  totalCells: number;
}

/**
 * Aggregates precomputed grid risk + live citizen reports into zone rankings
 * sorted highest-to-lowest priority for Authority / NGO response planning.
 */
export function rankZonesForAuthority(params: {
  grid: RiskGridData | null;
  whatIfMmHr: number;
  reports: CommunityReportItem[];
  limit?: number;
}): AuthorityZoneRow[] {
  const { grid, whatIfMmHr, reports, limit } = params;
  if (!grid || !Array.isArray(grid.zones) || grid.zones.length === 0) {
    return [];
  }
  const effectiveLimit = limit ?? grid.zones.length;

  const acc = grid.zones.map((name) => ({
    wardName: name,
    maxScore: 0,
    topScoresSum: 0,
    cellCount: 0,
    highSevereCells: 0,
    confirmedReports: 0,
    drainReports: 0,
  }));

  for (let i = 0; i < grid.elev.length; i++) {
    const zIdx = grid.zoneIdx[i] ?? 0;
    const bucket = acc[zIdx];
    if (!bucket) continue;
    bucket.cellCount++;
    const sc = computeCellScore(grid, i, whatIfMmHr);
    if (sc > bucket.maxScore) bucket.maxScore = sc;
    const lvl = classifyRiskScore(sc);
    if (lvl === "High" || lvl === "Severe") {
      bucket.highSevereCells++;
      bucket.topScoresSum += sc;
    }
  }

  for (const rep of reports) {
    const idx = coordToCellIndex(grid, rep.lng, rep.lat);
    if (idx === null) continue;
    const zIdx = grid.zoneIdx[idx] ?? 0;
    const bucket = acc[zIdx];
    if (!bucket) continue;
    if (rep.confirmed) bucket.confirmedReports++;
    if (rep.type === "blocked_drain") bucket.drainReports++;
  }

  return acc
    .filter((b) => b.cellCount > 0)
    .map((b) => {
      const composite =
        b.maxScore +
        Math.min(0.25, (b.highSevereCells / Math.max(1, b.cellCount)) * 0.4) +
        b.confirmedReports * 0.08 +
        b.drainReports * 0.04;
      const riskLevel = classifyRiskScore(b.maxScore);
      return {
        wardName: b.wardName,
        riskLevel,
        riskScore: Number(composite.toFixed(3)),
        confirmedReports: b.confirmedReports,
        drainReports: b.drainReports,
        highSevereCells: b.highSevereCells,
        totalCells: b.cellCount,
      };
    })
    .sort(
      (a, b) =>
        b.riskScore - a.riskScore ||
        b.highSevereCells - a.highSevereCells ||
        b.confirmedReports - a.confirmedReports,
    )
    .slice(0, effectiveLimit);
}

function csvCell(v: unknown): string {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

export function formatAuthorityCsv(rows: AuthorityZoneRow[], whatIfMmHr: number): string {
  const header = [
    "rank",
    "zone_cluster",
    "scenario_mm_hr",
    "estimated_risk_level",
    "priority_score",
    "high_severe_cells",
    "total_cells",
    "confirmed_reports",
    "drain_blockage_reports",
    "disclaimer",
  ].join(",");

  const note = "Estimated risk (terrain + drains + scenario), not an official warning";
  const lines = rows.map((r, idx) =>
    [
      idx + 1,
      r.wardName,
      whatIfMmHr,
      r.riskLevel,
      r.riskScore,
      r.highSevereCells,
      r.totalCells,
      r.confirmedReports,
      r.drainReports,
      note,
    ]
      .map(csvCell)
      .join(","),
  );

  return [header, ...lines].join("\n");
}
