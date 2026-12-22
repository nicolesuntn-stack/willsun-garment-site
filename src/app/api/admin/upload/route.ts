import { bindings } from "@/lib/bindings";
export const runtime = "edge";
export async function POST(req: Request) {
  if (
    !process.env.ADMIN_PASSWORD ||
    req.headers.get("x-admin-password") !== process.env.ADMIN_PASSWORD
  )
    return new Response(null, { status: 401 });
  const db = bindings()?.DB;
  const bucket = bindings()?.MEDIA;
  const preview =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ===
    "https://dev-willsun-v2.willsun-garment-site.pages.dev";
  if (!bucket && (!db || !preview))
    return new Response("未配置图片存储，请使用图片链接", { status: 503 });
  const limit = bucket ? 5242880 : 900000;
  if (Number(req.headers.get("content-length")) > limit)
    return new Response("图片过大", { status: 413 });
  const bytes = await req.arrayBuffer();
  const str = (n: number) => new TextDecoder().decode(bytes.slice(n, n + 4));
  if (
    bytes.byteLength > limit ||
    str(0) !== "RIFF" ||
    str(8) !== "WEBP" ||
    !str(12).startsWith("VP8")
  )
    return new Response("需要 WebP 图片", { status: 400 });
  // Content addressing avoids storing the same upload twice on retries.
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hash = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const key = (bucket ? crypto.randomUUID() : hash) + ".webp";
  try {
    if (bucket)
      await bucket.put(key, bytes, {
        httpMetadata: { contentType: "image/webp" },
      });
    else if (db) {
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS preview_media (id TEXT PRIMARY KEY, payload BLOB NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
        )
        .all();
      await db
        .prepare("INSERT OR IGNORE INTO preview_media(id,payload) VALUES(?,?)")
        .bind(key, bytes)
        .run();
    }
  } catch {
    return new Response("存储失败，请检查预览数据库容量和绑定", {
      status: 503,
    });
  }
  return Response.json({ url: "/api/media/" + key });
}
