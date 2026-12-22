import { bindings } from "@/lib/bindings";
export const runtime = "edge";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  const env = bindings();
  let body: BodyInit | null = null;
  if (/^[a-f0-9]{64}\.webp$/.test(key) && env?.DB) {
    const row = await env.DB.prepare(
      "SELECT payload FROM preview_media WHERE id=?",
    )
      .bind(key)
      .first<{ payload: ArrayBuffer | number[] }>();
    if (row)
      body = Array.isArray(row.payload)
        ? new Uint8Array(row.payload)
        : row.payload;
  } else if (/^[a-f0-9-]{36}\.webp$/.test(key)) {
    body = (await env?.MEDIA?.get(key))?.body ?? null;
  }
  if (!body) return new Response(null, { status: 404 });
  return new Response(body, {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
