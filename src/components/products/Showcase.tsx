"use client";
import { useState } from "react";
import type { ProductItem } from "@/lib/products";
import type { Locale } from "@/lib/i18n";
import { catalog, validURL } from "@/lib/catalog";
export function Showcase({
  product: p,
  locale: l,
}: {
  product: ProductItem;
  locale: Locale;
}) {
  const [chosen, choose] = useState("");
  const c = catalog(p.catalog),
    zh = l === "zh";
  const photos = p.images.filter(validURL);
  const pic = photos.includes(chosen) ? chosen : photos[0];
  const desc = (url: string) => (!zh && c.alt[url]) || p.name;
  const specs = [
    [zh ? "面料成分" : "Composition", p.fabric],
    [zh ? "尺码" : "Sizes", p.sizes],
    [zh ? "颜色" : "Color", p.colors],
    ...c.specs.map((r) => (zh ? r.slice(0, 2) : r.slice(2))),
  ];
  return (
    <div className="grid gap-7 lg:grid-cols-2">
      <div>
        {pic && (
          <a href={pic} target="_blank" rel="noreferrer">
            <img
              className="aspect-[4/5] w-full rounded-xl bg-white object-contain"
              src={pic}
              alt={desc(pic)}
            />
          </a>
        )}
        <div className="flex gap-2 overflow-auto py-3">
          {photos.map((url, i) => (
            <button
              type="button"
              aria-pressed={url === pic}
              key={i}
              onClick={() => choose(url)}
              className="shrink-0 rounded border aria-pressed:border-primary"
            >
              <img
                loading="lazy"
                className="h-20 w-16 object-contain"
                src={url}
                alt={desc(url)}
              />
            </button>
          ))}
        </div>
        {p.videos.filter(validURL).map((url, i) => (
          <a
            key={i}
            className="block underline"
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            {zh ? "产品视频" : "Product video"} {i + 1}
          </a>
        ))}
      </div>
      <section className="space-y-5 whitespace-pre-line text-sm leading-6 text-slate-700">
        <p className="tracking-wide text-primary">
          {[c.sku, c.sub].filter(Boolean).join(" · ")}
        </p>
        <h1 className="text-3xl font-semibold text-ink">{p.name}</h1>
        <p>{p.summary}</p>
        <p>{c[(l + "Features") as "enFeatures" | "zhFeatures"]}</p>
        <dl>
          {specs
            .filter(([a, b]) => a && b)
            .map(([a, b], i) => (
              <div
                className="grid grid-cols-[2fr_3fr] gap-2 border-b py-2"
                key={i}
              >
                <dt className="font-semibold">{a}</dt>
                <dd>{b}</dd>
              </div>
            ))}
        </dl>
        <p>{p.overview}</p>
        <p>{zh ? c.zhService : c.enService}</p>
      </section>
    </div>
  );
}
