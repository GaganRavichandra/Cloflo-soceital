import { useMemo, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { GlassPanel, GlassSlider, GlassTable, MetalButtonSecondary, RiskBadge, type RiskLevel } from "@/components/ui";

export interface WardRankingRow {
  wardName: string;
  riskLevel: RiskLevel;
  riskScore: number;
  confirmedReports: number;
  drainReports: number;
}

export interface AuthorityScreenProps {
  whatIfMmHr: number;
  liveRainMmHr?: number;
  asOfTime?: string;
  isDemoPreset?: boolean;
  onRevertToLive?: () => void;
  onWhatIfChange: (mmHr: number) => void;
  rows: WardRankingRow[];
  onExportCsv: () => void;
}

type RiskControlValue = "desc" | "asc" | "Severe" | "High" | "Moderate" | "Low";
type ReportsSortValue = "none" | "desc" | "asc";

const RISK_ORDER: Record<RiskLevel, number> = {
  Low: 0,
  Moderate: 1,
  High: 2,
  Severe: 3,
};

export function AuthorityScreen({
  whatIfMmHr,
  liveRainMmHr = 0,
  asOfTime = "",
  isDemoPreset = false,
  onRevertToLive,
  onWhatIfChange,
  rows,
  onExportCsv,
}: AuthorityScreenProps) {
  const [riskControl, setRiskControl] = useState<RiskControlValue>("desc");
  const [reportsSort, setReportsSort] = useState<ReportsSortValue>("none");

  const tierCounts = useMemo(() => {
    const c: Record<RiskLevel, number> = { Severe: 0, High: 0, Moderate: 0, Low: 0 };
    for (const r of rows) c[r.riskLevel] = (c[r.riskLevel] || 0) + 1;
    return c;
  }, [rows]);

  const displayedRows = useMemo(() => {
    const filtered =
      riskControl === "Severe" ||
      riskControl === "High" ||
      riskControl === "Moderate" ||
      riskControl === "Low"
        ? rows.filter((r) => r.riskLevel === riskControl)
        : [...rows];

    return filtered.sort((a, b) => {
      if (reportsSort !== "none") {
        const aTotal = a.confirmedReports * 10 + a.drainReports;
        const bTotal = b.confirmedReports * 10 + b.drainReports;
        const repDiff = reportsSort === "desc" ? bTotal - aTotal : aTotal - bTotal;
        if (repDiff !== 0) return repDiff;
      }

      const rankDiff =
        riskControl === "asc"
          ? RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel] || a.riskScore - b.riskScore
          : RISK_ORDER[b.riskLevel] - RISK_ORDER[a.riskLevel] || b.riskScore - a.riskScore;
      if (rankDiff !== 0) return rankDiff;
      return a.wardName.localeCompare(b.wardName);
    });
  }, [rows, riskControl, reportsSort]);

  return (
    <GlassPanel className="flex flex-col gap-3.5 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-[#f5f5f7]">
            Authority / NGO Priority Ranking
          </h2>
          <p className="text-[11px] text-[#d1d5db]">
            {isDemoPreset
              ? `Demo scenario: ${whatIfMmHr} mm/hr · `
              : `Live forecast: ${liveRainMmHr.toFixed(1)} mm/hr${asOfTime ? ` (as of ${asOfTime})` : ""} · `}
            {displayedRows.length} of {rows.length} zones ({tierCounts.Severe} Severe, {tierCounts.High} High, {tierCounts.Moderate} Moderate, {tierCounts.Low} Low).
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {isDemoPreset && onRevertToLive && (
            <button
              type="button"
              onClick={onRevertToLive}
              className="lm-focus-ring inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#64d2ff]/50 bg-[#142634] px-2.5 text-[11px] font-medium text-[#64d2ff] hover:bg-[#193346]"
            >
              <RotateCcw size={11} aria-hidden="true" />
              <span>Revert to live</span>
            </button>
          )}
          <MetalButtonSecondary onClick={onExportCsv} className="!min-h-[38px] !px-3 text-xs">
            <Download size={13} aria-hidden="true" />
            <span>CSV</span>
          </MetalButtonSecondary>
        </div>
      </div>

      <GlassSlider
        label="Planning rainfall scenario"
        value={whatIfMmHr}
        min={0}
        max={120}
        step={5}
        helperText="Sort ascending or descending by flood severity or citizen reports below."
        onChange={onWhatIfChange}
      />

      <GlassTable
        rows={displayedRows}
        rowKey={(r) => r.wardName}
        columns={[
          { key: "ward", header: "Zone / Cluster", render: (r) => r.wardName },
          {
            key: "risk",
            header: (
              <div className="flex flex-col gap-1">
                <span>Est. Risk</span>
                <select
                  aria-label="Sort or filter by Est. Risk"
                  value={riskControl}
                  onChange={(e) => {
                    setReportsSort("none");
                    setRiskControl(e.target.value as RiskControlValue);
                  }}
                  className="lm-focus-ring rounded-md border border-white/20 bg-[#16161d] px-1.5 py-0.5 text-[10px] font-normal normal-case tracking-normal text-[#f5f5f7]"
                >
                  <option value="desc" className="bg-[#141418] text-[#f5f5f7]">
                    Desc (Severe → Low)
                  </option>
                  <option value="asc" className="bg-[#141418] text-[#f5f5f7]">
                    Asc (Low → Severe)
                  </option>
                  <option value="Severe" className="bg-[#141418] text-[#f5f5f7]">
                    Severe only ({tierCounts.Severe})
                  </option>
                  <option value="High" className="bg-[#141418] text-[#f5f5f7]">
                    High only ({tierCounts.High})
                  </option>
                  <option value="Moderate" className="bg-[#141418] text-[#f5f5f7]">
                    Moderate only ({tierCounts.Moderate})
                  </option>
                  <option value="Low" className="bg-[#141418] text-[#f5f5f7]">
                    Low only ({tierCounts.Low})
                  </option>
                </select>
              </div>
            ),
            render: (r) => <RiskBadge level={r.riskLevel} compact />,
          },
          {
            key: "reports",
            align: "right",
            header: (
              <div className="flex flex-col items-end gap-1">
                <span>Reports</span>
                <select
                  aria-label="Sort by Reports"
                  value={reportsSort}
                  onChange={(e) => setReportsSort(e.target.value as ReportsSortValue)}
                  className="lm-focus-ring rounded-md border border-white/20 bg-[#16161d] px-1.5 py-0.5 text-[10px] font-normal normal-case tracking-normal text-[#f5f5f7]"
                >
                  <option value="none" className="bg-[#141418] text-[#f5f5f7]">
                    By severity
                  </option>
                  <option value="desc" className="bg-[#141418] text-[#f5f5f7]">
                    Desc (High → Low)
                  </option>
                  <option value="asc" className="bg-[#141418] text-[#f5f5f7]">
                    Asc (Low → High)
                  </option>
                </select>
              </div>
            ),
            render: (r) => `${r.confirmedReports} (${r.drainReports} drain)`,
          },
        ]}
      />
    </GlassPanel>
  );
}
