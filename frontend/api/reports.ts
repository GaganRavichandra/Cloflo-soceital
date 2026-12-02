import { getClientIp } from "./_lib/rateLimit.ts";
import { defaultReportsStore } from "./_lib/reportsStore.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  const method = String(req.method || "GET").toUpperCase();

  if (method === "GET") {
    const data = defaultReportsStore.listPublic();
    res.setHeader?.("Cache-Control", "no-store");
    res.status?.(200).json?.(data);
    return;
  }

  if (method === "POST") {
    const ip = getClientIp(req.headers || {});
    const out = await defaultReportsStore.handleWrite({
      body: req.body,
      ip,
      headers: req.headers || {},
    });
    if (out.setCookie) {
      res.setHeader?.("Set-Cookie", out.setCookie);
    }
    if (out.body.retryAfterSec) {
      res.setHeader?.("Retry-After", String(out.body.retryAfterSec));
    }
    res.setHeader?.("Cache-Control", "no-store");
    res.status?.(out.status).json?.(out.body);
    return;
  }

  res.status?.(405).json?.({ error: "Method not allowed" });
}
