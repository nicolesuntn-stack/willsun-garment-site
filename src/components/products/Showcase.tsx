"use client";
import { AddToCartButton } from "../shared/AddToCartButton";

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
  const desc = (url: string) =>
    (!zh && (c.alt[url] || c.captions[photos.indexOf(url)])) || p.name;
  const basic: string[][] = [
    [zh ? "面料成分" : "Composition", p.fabric],
    [zh ? "颜色" : "Color", p.colors],
    [zh ? "尺码" : "Sizes", p.sizes],
  ].filter((r) => r[1]);
  const ordering: string[][] = [],
    details: string[][] = [];
  for (const row of c.specs) {
    const pair = zh ? row.slice(0, 2) : row.slice(2);
    if (!pair[0] || !pair[1]) continue;
    const key = row[0] + " " + row[2];
    if (
      /起订|品牌|打样|交期|定制|包装|付款|MOQ|branding|lead time|packaging|payment|minimum order|delivery|private label/i.test(
        key,
      )
    )
      ordering.push(pair);
    else if (
      basic.length < 6 &&
      /季节|面料|里布|品类|season|fabric|lining|product type/i.test(key)
    )
      basic.push(pair);
    else details.push(pair);
  }
  const service = zh ? c.zhService : c.enService;
  const features = zh ? c.zhFeatures : c.enFeatures;
  const quote = zh ? "获取报价" : "Request a Quote";
  const rows = (items: string[][]) => (
    <dl className="divide-y divide-slate-200 text-sm">
      {items.map(([label, value], i) => (
        <div key={i} className="grid grid-cols-[2fr_3fr] gap-3 py-2">
          <dt className="text-slate-500">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
  // Only pair photos with a matching description. Never infer a detail from position.
  const tiles = [
    [/collar|throat tab|领型|领袢/i, "领部", "Collar"],
    [/cuff|袖袢|袖口/i, "袖口", "Cuff"],
    [/lining|里布/i, "里布", "Lining"],
    [/pocket|口袋|外袋|内袋/i, "口袋", "Pocket"],
    [/storm flap|back vent|挡风片|后衩/i, "后背", "Back"],
  ] as const;
  const used = new Set<string>();
  const gallery = tiles
    .flatMap(([pattern, cn, en]) => {
      const url = photos.find(
        (u, i) =>
          i > 0 &&
          !used.has(u) &&
          !/\b(model|walking|street|wearing|side view|front view)\b|街拍|模特/i.test(
            c.alt[u] || c.captions[i] || "",
          ) &&
          pattern.test(c.alt[u] || c.captions[i] || ""),
      );
      if (!url) return [];
      used.add(url);
      return [
        {
          url,
          label: zh ? cn : en,
          caption: zh
            ? c.specs.find((r) => pattern.test(r[0]) && r[1])?.[1]
            : desc(url),
        },
      ];
    })
    .slice(0, 3);
  return (
    <div className="space-y-8 [overflow-wrap:anywhere]">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
        <div className="min-w-0">
          {pic && (
            <a href={pic} target="_blank" rel="noreferrer">
              <img
                className="aspect-[3/4] max-h-[65vh] w-full rounded-xl bg-white object-contain"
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
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
            {p.name}
          </h1>
          <p>{p.summary}</p>
          <div className="grid grid-cols-2 items-start gap-3">
            <a
              className="flex min-h-14 items-center justify-center rounded-lg bg-[#c94d08] px-2 py-2 text-center text-sm font-semibold text-white hover:brightness-110 sm:text-base"
              href={`/${l}/contact?product=${encodeURIComponent(p.slug)}#quote-form`}
            >
              {quote} ↗
            </a>
            <AddToCartButton prominent
              item={{slug:p.slug,name:p.name,category:p.category,sku:c.sku}}
              addLabel={zh?"加入采购车":"Add to Inquiry List"}
              addedLabel={zh?"已加入采购车":"Added to list"}
              existsLabel={zh?"采购车中已存在":"Already on list"}
            />
          </div>
          {rows(basic)}
          {(ordering.length > 0 || service) && (
            <section className="rounded-xl bg-soft p-4">
              <h2 className="text-lg font-semibold text-ink">
                {zh ? "采购与定制" : "Ordering & Customization"}
              </h2>
              {rows(ordering)}
              {service && <p className="mt-2">{service}</p>}
            </section>
          )}
        </section>
      </div>
      <section className="space-y-4 border-t pt-6">
        <h2 className="text-xl font-semibold">
          {zh ? "工艺细节" : "Product Details"}
        </h2>
        {gallery.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-3">
            {gallery.map(({ url, label, caption }) => (
              <figure key={url}>
                <a href={url} target="_blank" rel="noreferrer">
                  <img
                    loading="lazy"
                    src={url}
                    alt={caption || label}
                    className="aspect-[4/3] w-full rounded-lg bg-soft object-contain"
                  />
                </a>
                <figcaption className="mt-2 text-sm">
                  <strong>{label}</strong>
                  {caption && <p className="text-slate-600">{caption}</p>}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        <p className="max-w-3xl whitespace-pre-line leading-7 text-slate-700">
          {p.overview}
        </p>
        {(features || details.length > 0) && (
          <details className="border-y py-3">
            <summary className="cursor-pointer font-medium text-primary">
              {zh ? "查看全部工艺参数" : "View construction & features"}
            </summary>
            <p className="my-3 whitespace-pre-line text-sm">{features}</p>
            {rows(details)}
          </details>
        )}
      </section>
    </div>
  );
}
