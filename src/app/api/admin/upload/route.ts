import { bindings } from "@/lib/bindings";
export const runtime = "edge";
export async function POST(req: Request) {
  if (
    !process.env.ADMIN_PASSWORD ||
    req.headers.get("x-admin-password") !== process.env.ADMIN_PASSWORD
  )
    return new Response(null, { status: 401 });
  const bucket = bindings()?.MEDIA;
  if (!bucket) return new Response("请先绑定 R2 MEDIA", { status: 503 });
  const limit = 5 * 1024 * 1024;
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
  const key = crypto.randomUUID() + ".webp";
  await bucket.put(key, bytes, { httpMetadata: { contentType: "image/webp" } });
  return Response.json({ url: "/api/media/" + key });
}
