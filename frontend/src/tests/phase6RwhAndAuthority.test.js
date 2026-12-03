import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { calculatePropertyRwh, calculateWardRwhImpact } from "../engine/rwhCalculator.ts";
import { formatAuthorityCsv, rankZonesForAuthority } from "../engine/authorityEngine.ts";
import { matchLocalBengaluruPlaces } from "../services/locationiq.js";

describe("Phase 6: RWH Calculator & Authority Zone Ranking", () => {
  it("computes annual, storm yield, tank sizing, BWSSB rule, and ward mitigation correctly", () => {
    const rwh = calculatePropertyRwh({
      roofAreaSqM: 120, // ~1,292 sq.ft (>= 1,200 new build mandate)
      roofType: "rcc",
      stormMm: 50,
    });
    expect(rwh.stormLiters).toBe(Math.round(50 * 120 * 0.85 * 0.9)); // 4590
    expect(rwh.annualLiters).toBe(Math.round(970 * 120 * 0.85 * 0.9)); // 89046
    expect(rwh.bwssbApplicableNew).toBe(true);
    expect(rwh.bwssbApplicableExisting).toBe(false);
    expect(rwh.bwssbRuleSummary).toContain("Check BWSSB");

    const metal = calculatePropertyRwh({ roofAreaSqM: 250, roofType: "metal", stormMm: 40 });
    expect(metal.bwssbApplicableExisting).toBe(true);
    expect(metal.stormLiters).toBe(Math.round(40 * 250 * 0.9 * 0.9)); // 8100

    const ward = calculateWardRwhImpact({
      stormLitersPerProperty: rwh.stormLiters,
      adoptionPct: 25,
      householdsAssumed: 1200,
    });
    expect(ward.participatingProperties).toBe(300);
    expect(ward.wardHeldLiters).toBe(300 * rwh.stormLiters);
    expect(ward.tankerEquivalents6kL).toBeGreaterThan(200);
  });

  it("ranks Bengaluru zones by risk and merges confirmed & blocked-drain reports into CSV", () => {
    const grid = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "public/data/risk-grid.json"), "utf8"),
    );

    const rows = rankZonesForAuthority({
      grid,
      whatIfMmHr: 40,
      reports: [
        {
          id: "rep_test1",
          lat: 12.9177,
          lng: 77.6238,
          type: "blocked_drain",
          depthBucket: "gt_30",
          vehicleStuck: true,
          confirmCount: 3,
          clearCount: 0,
          confirmed: true,
          expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        },
      ],
    });

    expect(rows.length).toBe(grid.zones.length);
    expect(rows.some((r) => r.riskLevel === "High")).toBe(true);
    expect(rows.some((r) => r.riskLevel === "Moderate")).toBe(true);
    expect(rows[0].riskScore).toBeGreaterThanOrEqual(rows[1].riskScore);
    const totalConfirmed = rows.reduce((s, r) => s + r.confirmedReports, 0);
    const totalDrain = rows.reduce((s, r) => s + r.drainReports, 0);
    expect(totalConfirmed).toBe(1);
    expect(totalDrain).toBe(1);

    const csv = formatAuthorityCsv(rows, 40);
    const lines = csv.trim().split("\n");
    expect(lines.length).toBe(rows.length + 1);
    expect(lines[0]).toContain("zone_cluster,scenario_mm_hr,estimated_risk_level");
    expect(csv).toContain("not an official warning");
  });

  it("caps RWH storage at 50 mm and spills excess as flood runoff; suggests MG Road for 'mg'", () => {
    const floodRwh = calculatePropertyRwh({
      roofAreaSqM: 120,
      roofType: "rcc",
      stormMm: 80,
    });
    const cap50Rwh = calculatePropertyRwh({
      roofAreaSqM: 120,
      roofType: "rcc",
      stormMm: 50,
    });
    expect(floodRwh.isOverflowing).toBe(true);
    expect(floodRwh.stormLiters).toBe(cap50Rwh.stormLiters);
    expect(floodRwh.overflowRunoffLiters).toBe((80 - 50) * 120);

    const matches = matchLocalBengaluruPlaces("mg", 5);
    expect(matches.some((m) => m.name.toLowerCase().includes("mg road"))).toBe(true);
  });
});
