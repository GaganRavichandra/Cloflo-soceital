import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { planAndRankRoutes } from "../engine/routeRiskEngine.ts";

describe("Phase 4: Vehicle-Aware Lower-Risk Routing", () => {
  it("picks identical fastest/lower-risk route at 0 rain and diverges to avoid hotspots at high rain", async () => {
    const dataDir = path.resolve(process.cwd(), "public/data");
    const grid = JSON.parse(fs.readFileSync(path.join(dataDir, "risk-grid.json"), "utf8"));

    const origin = { name: "Silk Board Junction", coordinates: [77.6238, 12.9177] };
    const destination = { name: "Marathahalli Bridge", coordinates: [77.7011, 12.9562] };

    // 1. At 0 mm/hr rain: fastest === lower-predicted-risk (1 unified recommendation)
    const dryRoutes = await planAndRankRoutes({
      origin,
      destination,
      vehicle: "car",
      rainfallMmHr: 0,
      grid,
      useExternalDirections: false,
    });
    expect(dryRoutes).toHaveLength(1);
    expect(dryRoutes[0].label).toContain("Fastest & lower predicted risk");
    expect(dryRoutes[0].zonesCrossed).toBe(0);
    expect(dryRoutes[0].label.toLowerCase()).not.toContain("safe");

    // 2. At high what-if rain (80 mm/hr): lower-predicted-risk route differs from fastest route
    const stormRoutes = await planAndRankRoutes({
      origin,
      destination,
      vehicle: "two_wheeler",
      rainfallMmHr: 80,
      grid,
      useExternalDirections: false,
    });
    expect(stormRoutes.length).toBeGreaterThanOrEqual(2);
    expect(stormRoutes[0].role).toBe("lower_risk");
    expect(stormRoutes[1].role).toBe("fastest");
    expect(stormRoutes[0].id).not.toBe(stormRoutes[1].id);
    expect(stormRoutes[0].riskPenalty).toBeLessThan(stormRoutes[1].riskPenalty);
    expect(stormRoutes[0].reason.toLowerCase()).toContain("avoids");

    // 3. Confirmed citizen report directly on Bellandur ORR junction triggers detour
    const reportedRoutes = await planAndRankRoutes({
      origin,
      destination,
      vehicle: "two_wheeler",
      rainfallMmHr: 40,
      grid,
      confirmedReports: [
        { lng: 77.674, lat: 12.925, confirmed: true, level: "Severe" },
      ],
      useExternalDirections: false,
    });
    expect(reportedRoutes.length).toBeGreaterThanOrEqual(2);
    expect(reportedRoutes[0].riskPenalty).toBeLessThan(reportedRoutes[1].riskPenalty);
  });
});
