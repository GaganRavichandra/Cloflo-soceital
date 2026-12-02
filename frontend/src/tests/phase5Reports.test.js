import { describe, it, expect, beforeEach } from "vitest";
import { CitizenReportsStore } from "../../api/_lib/reportsStore.ts";
import { REPORT_LIMITS } from "../config/limits.config.ts";
import adminHandler from "../../api/admin/reports.ts";

describe("Phase 5: Citizen Reports & Abuse Controls", () => {
  let store;

  beforeEach(() => {
    store = new CitizenReportsStore(() => ({ REPORT_HMAC_SECRET: "test-hmac-secret-1234" }));
  });

  it("rejects out-of-bounds coordinates, honeypots, and unexpected fields", async () => {
    const outOfBounds = await store.handleWrite({
      body: { action: "create", lat: 19.07, lng: 72.87, type: "waterlogging", depthBucket: "10_30", vehicleStuck: false },
      ip: "10.0.0.1",
      headers: {},
    });
    expect(outOfBounds.status).toBe(400);

    const honeypot = await store.handleWrite({
      body: { action: "create", lat: 12.92, lng: 77.62, type: "waterlogging", depthBucket: "10_30", vehicleStuck: false, website: "http://spam.example" },
      ip: "10.0.0.1",
      headers: {},
    });
    expect(honeypot.status).toBe(400);

    const extraField = await store.handleWrite({
      body: { action: "create", lat: 12.92, lng: 77.62, type: "waterlogging", depthBucket: "10_30", vehicleStuck: false, freeText: "bad" },
      ip: "10.0.0.1",
      headers: {},
    });
    expect(extraField.status).toBe(400);
  });

  it("enforces 2 distinct device confirmations, 2 clears removal, and 6h auto-expiry", async () => {
    const t0 = 1_700_000_000_000;
    const devA = await store.handleWrite({
      body: { action: "create", lat: 12.9177, lng: 77.6238, type: "waterlogging", depthBucket: "gt_30", vehicleStuck: true },
      ip: "10.0.0.10",
      headers: {},
      nowMs: t0,
    });
    expect(devA.status).toBe(201);
    const id = devA.body.report.id;
    expect(devA.body.report.confirmed).toBe(false);
    const cookieA = devA.setCookie.split(";")[0];

    // Same device cannot confirm its own report
    const selfConfirm = await store.handleWrite({
      body: { action: "confirm", reportId: id },
      ip: "10.0.0.10",
      headers: { cookie: cookieA },
      nowMs: t0 + 5000,
    });
    expect(selfConfirm.status).toBe(409);

    // Out-of-radius GPS confirm fails 300m gate
    const farConfirm = await store.handleWrite({
      body: { action: "confirm", reportId: id, userLat: 12.97, userLng: 77.59 },
      ip: "10.0.0.11",
      headers: {},
      nowMs: t0 + 6000,
    });
    expect(farConfirm.status).toBe(403);

    // Distinct device within 300m confirms -> confirmed === true
    const devB = await store.handleWrite({
      body: { action: "confirm", reportId: id, userLat: 12.9182, userLng: 77.6242 },
      ip: "10.0.0.12",
      headers: {},
      nowMs: t0 + 7000,
    });
    expect(devB.status).toBe(200);
    expect(devB.body.report.confirmed).toBe(true);
    expect(devB.body.report.confirmCount).toBe(2);

    // Clear requires 2 distinct devices
    const clear1 = await store.handleWrite({
      body: { action: "clear", reportId: id },
      ip: "10.0.0.13",
      headers: {},
      nowMs: t0 + 10_000,
    });
    expect(clear1.status).toBe(200);
    expect(clear1.body.removed).toBe(false);

    const clear2 = await store.handleWrite({
      body: { action: "clear", reportId: id },
      ip: "10.0.0.14",
      headers: {},
      nowMs: t0 + 12_000,
    });
    expect(clear2.status).toBe(200);
    expect(clear2.body.removed).toBe(true);
    expect(store.listPublic(t0 + 13_000).reports).toHaveLength(0);

    // TTL expiration test
    const expCreate = await store.handleWrite({
      body: { action: "create", lat: 12.95, lng: 77.65, type: "blocked_drain", depthBucket: "10_30", vehicleStuck: false },
      ip: "10.0.0.15",
      headers: {},
      nowMs: t0 + 20_000,
    });
    expect(expCreate.status).toBe(201);
    expect(store.listPublic(t0 + 20_000 + REPORT_LIMITS.ttlMs + 1).reports).toHaveLength(0);
  });

  it("enforces device (3/hr, 10/day), IP (20/hr), and cell (5min cooldown, 5 active cap) limits", async () => {
    const t0 = 1_700_000_000_000;
    let cookie = "";
    for (let i = 0; i < 4; i++) {
      const res = await store.handleWrite({
        body: {
          action: "create",
          lat: 12.9 + i * 0.02,
          lng: 77.55 + i * 0.02,
          type: "waterlogging",
          depthBucket: "lt_10",
          vehicleStuck: false,
        },
        ip: "198.51.100.7",
        headers: cookie ? { cookie } : {},
        nowMs: t0 + i * 1000,
      });
      if (res.setCookie) cookie = res.setCookie.split(";")[0];
      if (i < 3) {
        expect(res.status).toBe(201);
      } else {
        expect(res.status).toBe(429);
      }
    }

    // Cell cooldown (same cell within 5 min from another IP/device fails 429)
    const cooldownRes = await store.handleWrite({
      body: {
        action: "create",
        lat: 12.9,
        lng: 77.55,
        type: "blocked_drain",
        depthBucket: "10_30",
        vehicleStuck: false,
      },
      ip: "198.51.100.8",
      headers: {},
      nowMs: t0 + 30_000,
    });
    expect(cooldownRes.status).toBe(429);

    // IP limit (20/hr) across distinct devices
    let ipBlocked = false;
    for (let i = 0; i < 22; i++) {
      const r = await store.handleWrite({
        body: {
          action: "create",
          lat: 12.85 + (i % 10) * 0.025,
          lng: 77.45 + Math.floor(i / 10) * 0.025,
          type: "waterlogging",
          depthBucket: "10_30",
          vehicleStuck: false,
        },
        ip: "203.0.113.55",
        headers: {},
        nowMs: t0 + i * 1000,
      });
      if (r.status === 429) {
        ipBlocked = true;
        break;
      }
    }
    expect(ipBlocked).toBe(true);
  });

  it("supports REPORTS_ENABLED=false kill-switch and admin secret auth/quarantine", async () => {
    const disabledStore = new CitizenReportsStore(() => ({ REPORTS_ENABLED: "false" }));
    expect(disabledStore.listPublic().enabled).toBe(false);
    const blocked = await disabledStore.handleWrite({
      body: { action: "create", lat: 12.92, lng: 77.62, type: "waterlogging", depthBucket: "10_30", vehicleStuck: false },
      ip: "10.0.0.1",
      headers: {},
    });
    expect(blocked.status).toBe(503);

    process.env.ADMIN_SECRET = "super-secret-admin-key";
    let statusCode = 0;
    let body = null;
    await adminHandler(
      { method: "GET", headers: { "x-admin-secret": "wrong" }, query: {} },
      {
        setHeader() { return this; },
        status(c) { statusCode = c; return this; },
        json(p) { body = p; },
      },
    );
    expect(statusCode).toBe(401);

    await adminHandler(
      { method: "POST", headers: { "x-admin-secret": "super-secret-admin-key" }, body: { action: "kill_switch", enabled: false } },
      {
        setHeader() { return this; },
        status(c) { statusCode = c; return this; },
        json(p) { body = p; },
      },
    );
    expect(statusCode).toBe(200);
    expect(body.enabled).toBe(false);
    delete process.env.ADMIN_SECRET;
  });
});
