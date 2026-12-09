interface Env {
  DB: D1Database;
  SNAPSHOTS: R2Bucket;
}
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60",
      "x-content-type-options": "nosniff",
    },
  });
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== "GET") return json({ error: "read-only API" }, 405);
    if (url.pathname === "/healthz") return json({ status: "ok" });
    if (url.pathname === "/v1/snapshot") {
      try {
        const rows = await env.DB.prepare(
          "SELECT key,value FROM snapshot_meta",
        ).all();
        return json({ metadata: rows.results });
      } catch {
        return json(
          { error: "No published intelligence snapshot is available." },
          503,
        );
      }
    }
    if (url.pathname === "/v1/awards") {
      const query = (url.searchParams.get("q") || "").trim().slice(0, 120),
        naics = (url.searchParams.get("naics") || "").trim().slice(0, 6);
      const limit = Math.max(
          1,
          Math.min(Number(url.searchParams.get("limit") || 25) || 25, 100),
        ),
        offset = Math.max(0, Number(url.searchParams.get("offset") || 0) || 0);
      try {
        const stmt = env.DB.prepare(
          "SELECT award_id,agency,recipient,naics,description,obligations_cents,period_end,history_complete,source_url,snapshot_id FROM awards_public WHERE (? = '' OR naics LIKE ? || '%') AND (? = '' OR description LIKE '%' || ? || '%' OR recipient LIKE '%' || ? || '%') ORDER BY period_end LIMIT ? OFFSET ?",
        );
        const result = await stmt
          .bind(naics, naics, query, query, query, limit, offset)
          .all();
        return json({
          items: result.results,
          limit,
          offset,
          source: "published public snapshot",
        });
      } catch {
        return json(
          { error: "No published intelligence snapshot is available." },
          503,
        );
      }
    }
    if (url.pathname === "/v1/reports") {
      const listed = await env.SNAPSHOTS.list({
        prefix: "reports/",
        limit: 50,
      });
      return json({
        items: listed.objects.map((o) => ({
          key: o.key,
          size: o.size,
          uploaded: o.uploaded.toISOString(),
        })),
      });
    }
    return json({ error: "not found" }, 404);
  },
};
