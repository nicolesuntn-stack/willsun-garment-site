import { bindings } from "@/lib/bindings";
export const runtime = "edge";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  const item =
    /^[a-f0-9-]{36}\.webp$/.test(key) && (await bindings()?.MEDIA?.get(key));
  if (!item) return new Response(null, { status: 404 });
  return new Response(item.body, {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
