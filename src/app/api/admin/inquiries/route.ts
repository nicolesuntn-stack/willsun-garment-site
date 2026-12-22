import { bindings } from "@/lib/bindings";
export const runtime = "edge";
export async function GET(request: Request) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || request.headers.get("x-admin-password") !== password)
    return new Response(null, { status: 401 });
  const db = bindings()?.DB;
  if (
    !db ||
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") !==
      "https://dev-willsun-v2.willsun-garment-site.pages.dev"
  )
    return new Response(null, { status: 503 });
  const exists = await db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='preview_inquiries'",
    )
    .all();
  const rows = exists.results.length
    ? (
        await db
          .prepare(
            "SELECT id,created,payload FROM preview_inquiries ORDER BY rowid DESC LIMIT 50",
          )
          .all<{ id: string; created: string; payload: string }>()
      ).results
    : [];
  return Response.json(
    rows.map((r) => ({
      ...JSON.parse(r.payload),
      id: r.id,
      created: r.created,
    })),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
