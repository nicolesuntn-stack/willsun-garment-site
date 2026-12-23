// Cloudflare next-on-pages 1.x request-scoped bindings, shared by Edge routes.
export function bindings() {
  const key = Symbol.for("__cloudflare-request-context__");
  return (
    globalThis as unknown as Record<
      symbol,
      {
        env?: {
          CATALOG_D1_ENABLED?: string;
          DB?: import("./productStore").D1Database;
          MEDIA?: {
            put: (
              key: string,
              data: ArrayBuffer,
              opts: object,
            ) => Promise<unknown>;
            get: (key: string) => Promise<{ body: ReadableStream } | null>;
          };
        };
      }
    >
  )[key]?.env;
}

/** Both Pages projects must point to the same D1 within each environment. */
export function catalogD1Enabled() {
  return bindings()?.CATALOG_D1_ENABLED === "1" ||
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ===
      "https://dev-willsun-v2.willsun-garment-site.pages.dev";
}
