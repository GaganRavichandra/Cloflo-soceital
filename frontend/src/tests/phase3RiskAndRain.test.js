import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { RainProxyService, RAIN_PROXY_CONFIG } from "../../api/rain.ts";
import {
  computeRainMultiplier,
  computeCellScore,
  evaluateAreaNext3Hours,
} from "../engine/riskEngine.ts";
import { RISK_MODEL_CONFIG, classifyRiskScore } from "../config/risk.config.ts";
import { runValidation } from "../../scripts/validate.mjs";

const MOCK_OPEN_METEO = {
  hourly: {
    time: [
      "2026-12-02T00:00",
      "2026-12-02T01:00",
      "2026-12-02T02:00",
      "2026-12-02T03:00",
    ],
    precipitation: [2.5, 18.0, 42.0, 10.0],
    precipitation_probability: [40, 80, 95, 60],
  },
  minutely_15: {
    time: ["2026-12-02T00:00", "2026-12-02T00:15"],
    precipitation: [0.6, 1.2],
  },
};

function makeTinyGrid() {
  const cols = 4;
  const rows = 4;
  const n = cols * rows;
  const hotspot = new Array(n).fill(0);
  hotspot[5] = 1;
  const lownessDm = new Array(n).fill(0);
  lownessDm[5] = -25;
  lownessDm[6] = -18;
  return {
    version: 1,
    bounds: { minLng: 77.5, maxLng: 77.7, minLat: 12.9, maxLat: 13.0 },
    cols,
    rows,
    cellSizeM: 115,
    sources: { dem: "test", drains: "test", water: "test", hotspots: "test" },
    zones: ["Test Zone"],
    elev: new Array(n).fill(890),
    lownessDm,
    drainDist: new Array(n).fill(400),
    drainDensity: new Array(n).fill(0),
    waterDist: new Array(n).fill(800),
    hotspot,
    zoneIdx: new Array(n).fill(0),
  };
}

describe("Phase 3: /api/rain Proxy Quota Guard & Risk Engine", () => {
  it("caches cell responses within TTL and prevents repeat Open-Meteo calls", async () => {
    let fetchCount = 0;
    const mockFetch = async () => {
      fetchCount++;
      return new Response(JSON.stringify(MOCK_OPEN_METEO), { status: 200 });
    };
    const svc = new RainProxyService(mockFetch);
    const t0 = Date.UTC(2026, 11, 2, 0, 10, 0);

    const first = await svc.queryCell({ cellId: "r4_c4", nowMs: t0 });
    expect(first.status).toBe(200);
    if ("hourly" in first.body) {
      expect(first.body.cached).toBe(false);
      expect(first.body.forecastLabel).toBe("Forecast (model)");
      expect(first.body.attribution).toContain("Open-Meteo");
      expect(first.body.hourly).toHaveLength(3);
    }

    const second = await svc.queryCell({ cellId: "r4_c4", nowMs: t0 + 5 * 60 * 1000 });
    expect(fetchCount).toBe(1);
    if ("cached" in second.body) {
      expect(second.body.cached).toBe(true);
    }
  });

  it("extends TTL at 80% daily budget and serves stale cache (delayed) at 95%", async () => {
    let fetchCount = 0;
    const mockFetch = async () => {
      fetchCount++;
      return new Response(JSON.stringify(MOCK_OPEN_METEO), { status: 200 });
    };
    const svc = new RainProxyService(mockFetch);
    const t0 = Date.UTC(2026, 11, 2, 0, 10, 0);

    await svc.queryCell({ cellId: "r4_c4", nowMs: t0 });
    expect(fetchCount).toBe(1);

    svc.setDailyCallsForTest(Math.floor(RAIN_PROXY_CONFIG.dailyBudget * 0.82), t0);
    const at82 = await svc.queryCell({ cellId: "r4_c4", nowMs: t0 + 30 * 60 * 1000 });
    expect(fetchCount).toBe(1);
    if ("cacheTtlMinutes" in at82.body) {
      expect(at82.body.cacheTtlMinutes).toBe(45);
      expect(at82.body.cached).toBe(true);
    }

    svc.setDailyCallsForTest(Math.floor(RAIN_PROXY_CONFIG.dailyBudget * 0.96), t0);
    const at96 = await svc.queryCell({ cellId: "r4_c4", nowMs: t0 + 60 * 60 * 1000 });
    expect(fetchCount).toBe(1);
    if ("delayed" in at96.body) {
      expect(at96.body.delayed).toBe(true);
      expect(at96.body.cached).toBe(true);
    }
  });

  it("scores zero risk when rain is 0 and increases monotonically with rainfall", () => {
    const grid = makeTinyGrid();
    expect(computeRainMultiplier(0)).toBe(0);
    expect(computeCellScore(grid, 5, 0)).toBe(0);
    expect(classifyRiskScore(0)).toBe("Low");

    const light = computeCellScore(grid, 5, 10);
    const heavy = computeCellScore(grid, 5, 40);
    const extreme = computeCellScore(grid, 5, 85);
    expect(light).toBeGreaterThan(0);
    expect(heavy).toBeGreaterThan(light);
    expect(extreme).toBeGreaterThan(heavy);
    expect(classifyRiskScore(heavy)).toBe("Severe");
  });

  it("evaluates 3-hour area forecast, peak window, top 3 spots, and what-if override", () => {
    const grid = makeTinyGrid();
    const hotspots = [
      {
        id: "h1",
        name: "Test Underpass",
        lat: 12.9375,
        lng: 77.575,
        sourceUrl: "https://example.org",
        date: "2022",
        approximate: false,
      },
    ];
    const summary = evaluateAreaNext3Hours({
      grid,
      hotspots,
      lng: 77.575,
      lat: 12.9375,
      hourlyMmHr: [
        { timeIso: "2026-12-02T17:00", mmHr: 5 },
        { timeIso: "2026-12-02T18:00", mmHr: 45 },
        { timeIso: "2026-12-02T19:00", mmHr: 10 },
      ],
    });
    expect(summary.peakWindow).toBe("18:00–19:00");
    expect(summary.overallLevel).toBe("Severe");
    expect(summary.topSpots[0].name).toBe("Test Underpass");
    expect(summary.actionLine).toContain("Test Underpass");

    const dryOverride = evaluateAreaNext3Hours({
      grid,
      hotspots,
      lng: 77.575,
      lat: 12.9375,
      hourlyMmHr: [{ timeIso: "2026-12-02T18:00", mmHr: 45 }],
      overrideMmHr: 0,
    });
    expect(dryOverride.overallLevel).toBe("Low");
  });

  it("validates committed public/data/risk-grid.json and hotspots.json stay within budget", () => {
    const dataDir = path.resolve(process.cwd(), "public/data");
    const grid = JSON.parse(fs.readFileSync(path.join(dataDir, "risk-grid.json"), "utf8"));
    const hotspots = JSON.parse(fs.readFileSync(path.join(dataDir, "hotspots.json"), "utf8"));
    const res = runValidation(grid, hotspots, RISK_MODEL_CONFIG.rainIntensity.standardHeavyRainMmHr);
    expect(res.hotspotsEvaluated).toBeGreaterThan(300);
    expect(res.hotspotCapturePct).toBeGreaterThan(40);
    expect(res.cityHighSeverePct).toBeLessThan(20);
  });
});
