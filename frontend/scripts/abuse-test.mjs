import { CitizenReportsStore } from "../api/_lib/reportsStore.ts";
import { REPORT_LIMITS } from "../src/config/limits.config.ts";

async function main() {
  const store = new CitizenReportsStore(() => ({ REPORT_HMAC_SECRET: "abuse-test-secret" }));
  const t0 = Date.now();
  let devCookie = "";
  let passed429Device = false;
  let passed429Ip = false;
  let passed429Cell = false;

  // 1. Hammer from 1 device across different locations -> expects 429 on 4th submission
  for (let i = 0; i < 5; i++) {
    const res = await store.handleWrite({
      body: {
        action: "create",
        lat: 12.85 + i * 0.03,
        lng: 77.5 + i * 0.03,
        type: "waterlogging",
        depthBucket: "10_30",
        vehicleStuck: false,
      },
      ip: "198.51.100.42",
      headers: devCookie ? { cookie: devCookie } : {},
      nowMs: t0 + i * 1000,
    });
    if (res.setCookie) devCookie = res.setCookie.split(";")[0];
    if (i >= REPORT_LIMITS.deviceMaxPerHour && res.status === 429) passed429Device = true;
  }

  // 2. Hammer same ~300m cell from fresh devices -> expects 429 cooldown
  const cellRes = await store.handleWrite({
    body: {
      action: "create",
      lat: 12.85,
      lng: 77.5,
      type: "blocked_drain",
      depthBucket: "gt_30",
      vehicleStuck: true,
    },
    ip: "198.51.100.99",
    headers: {},
    nowMs: t0 + 10_000,
  });
  if (cellRes.status === 429) passed429Cell = true;

  // 3. Hammer from 1 IP rotating devices across city -> expects 429 after ipMaxPerHour
  for (let i = 0; i < 25; i++) {
    const res = await store.handleWrite({
      body: {
        action: "create",
        lat: 12.8 + (i % 8) * 0.035,
        lng: 77.45 + Math.floor(i / 8) * 0.04,
        type: "waterlogging",
        depthBucket: "lt_10",
        vehicleStuck: false,
      },
      ip: "203.0.113.88",
      headers: {},
      nowMs: t0 + 20_000 + i * 500,
    });
    if (res.status === 429) {
      passed429Ip = true;
      break;
    }
  }

  // 4. Test kill-switch & CSV export
  store.setKillSwitch(false);
  const paused = await store.handleWrite({
    body: { action: "create", lat: 12.95, lng: 77.65, type: "waterlogging", depthBucket: "lt_10", vehicleStuck: false },
    ip: "10.1.1.1",
    headers: {},
  });
  store.setKillSwitch(true);
  const csvRows = store.exportCsv().trim().split("\n").length;

  const summary = { passed429Device, passed429Cell, passed429Ip, killSwitchStatus: paused.status, csvRows };
  console.log(JSON.stringify(summary, null, 2));
  if (!passed429Device || !passed429Cell || !passed429Ip || paused.status !== 503) {
    process.exit(1);
  }
}

main();
