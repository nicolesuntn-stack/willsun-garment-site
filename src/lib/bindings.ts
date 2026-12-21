// Cloudflare next-on-pages 1.x request-scoped bindings, shared by Edge routes.
export function bindings() {
  const key = Symbol.for("__cloudflare-request-context__");
  return (
    globalThis as unknown as Record<
      symbol,
      {
        env?: {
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
