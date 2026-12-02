import crypto from "node:crypto";
import { defaultReportsStore } from "../_lib/reportsStore.ts";

function checkAdminSecret(headers: Record<string, string | string[] | undefined>): {
  ok: boolean;
  status: number;
  error?: string;
} {
  const configured = process.env.ADMIN_SECRET;
  if (!configured || configured.length < 8) {
    return { ok: false, status: 503, error: "ADMIN_SECRET is not configured on server." };
  }
  const headerSecret =
    typeof headers["x-admin-secret"] === "string"
      ? headers["x-admin-secret"]
      : typeof headers.authorization === "string" && headers.authorization.startsWith("Bearer ")
        ? headers.authorization.slice(7).trim()
        : "";

  const a = Buffer.from(headerSecret);
  const b = Buffer.from(configured);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: "Unauthorized." };
  }
  return { ok: true, status: 200 };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  const auth = checkAdminSecret(req.headers || {});
  if (!auth.ok) {
    res.status?.(auth.status).json?.({ error: auth.error });
    return;
  }

  const method = String(req.method || "GET").toUpperCase();
  if (method === "GET") {
    const fmt = String(req.query?.format || "json").toLowerCase();
    if (fmt === "csv") {
      const csv = defaultReportsStore.exportCsv();
      res.setHeader?.("Content-Type", "text/csv; charset=utf-8");
      res.setHeader?.("Content-Disposition", 'attachment; filename="bits2wave-reports.csv"');
      if (typeof res.send === "function") {
        res.status?.(200).send(csv);
      } else {
        res.status?.(200).json?.({ csv });
      }
      return;
    }

    res.status?.(200).json?.({
      enabled: defaultReportsStore.isEnabled(),
      reports: defaultReportsStore.listAdmin(),
    });
    return;
  }

  if (method === "POST") {
    const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<
      string,
      unknown
    >;
    const action = String(body.action || "");

    if (action === "kill_switch") {
      const enabled = Boolean(body.enabled);
      defaultReportsStore.setKillSwitch(enabled);
      res.status?.(200).json?.({ enabled: defaultReportsStore.isEnabled() });
      return;
    }

    if (action === "quarantine" || action === "unquarantine") {
      const reportId = String(body.reportId || "");
      const updated = defaultReportsStore.quarantineReport(reportId, action === "quarantine");
      if (!updated) {
        res.status?.(404).json?.({ error: "Report not found." });
        return;
      }
      res.status?.(200).json?.({ report: updated });
      return;
    }

    if (action === "prune_expired") {
      const removed = defaultReportsStore.pruneExpired();
      res.status?.(200).json?.({ removed });
      return;
    }

    res.status?.(400).json?.({ error: "Unknown admin action." });
    return;
  }

  res.status?.(405).json?.({ error: "Method not allowed" });
}
