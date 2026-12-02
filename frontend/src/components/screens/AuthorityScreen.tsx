import { Download } from "lucide-react";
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
  onWhatIfChange: (mmHr: number) => void;
  rows: WardRankingRow[];
  onExportCsv: () => void;
}

export function AuthorityScreen({
  whatIfMmHr,
  onWhatIfChange,
  rows,
  onExportCsv,
}: AuthorityScreenProps) {
  return (
    <GlassPanel className="flex flex-col gap-3.5 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-[#f5f5f7]">
            Authority / NGO Priority Ranking
          </h2>
          <p className="text-[11px] text-[#d1d5db]">
            Read-only planning view ranking Bengaluru zones by predicted risk and confirmed citizen reports.
          </p>
        </div>
        <MetalButtonSecondary onClick={onExportCsv} className="!min-h-[38px] !px-3 text-xs">
          <Download size={13} aria-hidden="true" />
          <span>CSV</span>
        </MetalButtonSecondary>
      </div>

      <GlassSlider
        label="Planning rainfall scenario"
        value={whatIfMmHr}
        min={0}
        max={120}
        step={5}
        helperText="If rain hits this intensity, zones below are ranked highest-to-lowest priority."
        onChange={onWhatIfChange}
      />

      <GlassTable
        rows={rows}
        rowKey={(r) => r.wardName}
        columns={[
          { key: "ward", header: "Zone / Cluster", render: (r) => r.wardName },
          {
            key: "risk",
            header: "Est. Risk",
            render: (r) => <RiskBadge level={r.riskLevel} compact />,
          },
          {
            key: "reports",
            header: "Reports",
            align: "right",
            render: (r) => `${r.confirmedReports} (${r.drainReports} drain)`,
          },
        ]}
      />
    </GlassPanel>
  );
}
