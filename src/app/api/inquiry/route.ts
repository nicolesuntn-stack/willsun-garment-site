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
  const body = (await request.json()) as InquiryPayload;

  if (
    !body.companyName ||
    !body.managerContact ||
    !body.category ||
    !body.quantity ||
    !body.targetPrice
  ) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 },
    );
  }

  const webhookUrl = process.env.INQUIRY_WEBHOOK_URL;
  if (!webhookUrl) {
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
    return NextResponse.json(
      { ok: false, error: "Failed to forward inquiry payload to webhook." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, status: "forwarded" });
}
