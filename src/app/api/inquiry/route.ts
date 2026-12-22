import { bindings } from "@/lib/bindings";
import { NextResponse } from "next/server";

type InquiryPayload = {
  companyName: string;
  managerContact: string;
  category: string;
  quantity: string;
  targetPrice: string;
  selectedProducts?: Array<{
    sku?: string;
    url?: string;
    slug: string;
    name: string;
    category: string;
  }>;
};

export const runtime = "edge";

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 24000)
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  let body: InquiryPayload;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const valid = (v: unknown) =>
    typeof v === "string" && !!v.trim() && v.length <= 1000;
  if (
    !body ||
    ![
      body.companyName,
      body.managerContact,
      body.category,
      body.quantity,
    ].every(valid) ||
    (body.targetPrice != null && typeof body.targetPrice !== "string") ||
    (body.selectedProducts != null &&
      (!Array.isArray(body.selectedProducts) ||
        body.selectedProducts.some(
          (p) =>
            !p ||
            !valid(p.slug) ||
            !valid(p.name) ||
            (p.sku != null && typeof p.sku !== "string"),
        )))
  )
    return NextResponse.json({ error: "invalid_fields" }, { status: 400 });
  const db = bindings()?.DB;
  let receipt = "";
  if (
    db &&
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ===
      "https://dev-willsun-v2.willsun-garment-site.pages.dev"
  ) {
    const key = request.headers.get("x-inquiry-id");
    const id = key && /^[a-f0-9-]{36}$/.test(key) ? key : crypto.randomUUID();
    try {
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS preview_inquiries (id TEXT PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP, payload TEXT NOT NULL)",
        )
        .all();
      await db
        .prepare(
          "INSERT OR IGNORE INTO preview_inquiries(id,payload) VALUES(?,?)",
        )
        .bind(id, raw)
        .run();
      const row = await db
        .prepare("SELECT payload FROM preview_inquiries WHERE id=?")
        .bind(id)
        .first<{ payload: string }>();
      if (row?.payload === raw) receipt = id;
    } catch {
      /* A configured webhook can still deliver the request. */
    }
  }
  const saved = () =>
    NextResponse.json({ ok: true, status: "stored", receipt });
  const webhookUrl = process.env.INQUIRY_WEBHOOK_URL;
  if (!webhookUrl) {
    if (receipt) return saved();
    return NextResponse.json(
      { ok: false, error: "Delivery unavailable" },
      { status: 503 },
    );
  }
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  }).catch(() => null);

  if (!response?.ok) {
    if (receipt) return saved();
    return NextResponse.json(
      { ok: false, error: "Failed to forward inquiry payload to webhook." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, status: "forwarded", receipt });
}
