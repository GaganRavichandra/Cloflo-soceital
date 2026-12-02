import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RISK_MODEL_CONFIG, classifyRiskScore } from "../src/config/risk.config.ts";
import { computeCellScore, coordToCellIndex } from "../src/engine/riskEngine.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../public/data");

export function runValidation(grid, hotspots, rainMmHr = RISK_MODEL_CONFIG.rainIntensity.standardHeavyRainMmHr) {
  const totalCells = grid.cols * grid.rows;
  let cityHighOrSevere = 0;
  let citySevere = 0;
  let cityHigh = 0;
  let cityModerate = 0;

  for (let i = 0; i < totalCells; i++) {
    const score = computeCellScore(grid, i, rainMmHr);
    const level = classifyRiskScore(score);
    if (level === "Severe") {
      citySevere++;
      cityHighOrSevere++;
    } else if (level === "High") {
      cityHigh++;
      cityHighOrSevere++;
    } else if (level === "Moderate") {
      cityModerate++;
    }
  }

  let hotspotsEvaluated = 0;
  let hotspotsHighOrSevere = 0;
  let hotspotsModeratePlus = 0;

  for (const h of hotspots) {
    const idx = coordToCellIndex(grid, h.lng, h.lat);
    if (idx === null) continue;
    hotspotsEvaluated++;
    const score = computeCellScore(grid, idx, rainMmHr);
    const level = classifyRiskScore(score);
    if (level === "High" || level === "Severe") hotspotsHighOrSevere++;
    if (level === "Moderate" || level === "High" || level === "Severe") hotspotsModeratePlus++;
  }

  const hotspotCapturePct =
    hotspotsEvaluated > 0 ? (hotspotsHighOrSevere / hotspotsEvaluated) * 100 : 0;
  const hotspotModeratePlusPct =
    hotspotsEvaluated > 0 ? (hotspotsModeratePlus / hotspotsEvaluated) * 100 : 0;
  const cityHighSeverePct = totalCells > 0 ? (cityHighOrSevere / totalCells) * 100 : 0;

  return {
    rainMmHr,
    totalCells,
    hotspotsEvaluated,
    hotspotsHighOrSevere,
    hotspotCapturePct: Number(hotspotCapturePct.toFixed(1)),
    hotspotModeratePlusPct: Number(hotspotModeratePlusPct.toFixed(1)),
    cityHighOrSevere,
    cityHighSeverePct: Number(cityHighSeverePct.toFixed(1)),
    breakdown: {
      severe: citySevere,
      high: cityHigh,
      moderate: cityModerate,
      low: totalCells - cityHighOrSevere - cityModerate,
    },
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const grid = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "risk-grid.json"), "utf8"));
  const hotspots = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "hotspots.json"), "utf8"));
  const result = runValidation(grid, hotspots);
  fs.writeFileSync(path.join(DATA_DIR, "validation-summary.json"), JSON.stringify(result, null, 2));

  console.log(`=== Validation at standard heavy rain (${result.rainMmHr} mm/hr) ===`);
  console.log(`Hotspots evaluated in bounds: ${result.hotspotsEvaluated}`);
  console.log(`Hotspots in High/Severe cells: ${result.hotspotsHighOrSevere}/${result.hotspotsEvaluated} (${result.hotspotCapturePct}%)`);
  console.log(`Hotspots in Moderate+ cells: ${result.hotspotModeratePlusPct}%`);
  console.log(`All grid cells in High/Severe: ${result.cityHighOrSevere}/${result.totalCells} (${result.cityHighSeverePct}%)`);
  console.log(`Breakdown:`, result.breakdown);
}
