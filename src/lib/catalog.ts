import type { ProductRecord } from "./productStore";
export const groups: Record<string, string[]> = {
  outerwear: [
    "Overcoats",
    "Casual Jackets",
    "Workwear Jackets",
    "Windbreakers",
    "Padded Jackets",
    "Trench Coats",
    "Bomber Jackets",
    "Vests",
  ],
  pants: ["Casual Trousers", "Cargo Pants", "Chinos", "Shorts"],
  shirts: ["Casual Shirts", "Formal Shirts", "Overshirts"],
};
export const blank = {
  sku: "",
  sub: "",
  enTitle: "",
  zhTitle: "",
  enMeta: "",
  zhMeta: "",
  enFeatures: "",
  zhFeatures: "",
  enService: "",
  zhService: "",
  specs: [] as string[][],
  alt: {} as Record<string, string>,
  captions: [] as string[],
};
export type Catalog = typeof blank;
export function catalog(value: unknown): Catalog {
  const result = { ...blank };
  if (!value || typeof value !== "object") return result;
  const v = value as Catalog;
  for (const key of Object.keys(blank) as (keyof Catalog)[]) {
    if (typeof blank[key] === "string" && typeof v[key] === "string")
      Object.assign(result, { [key]: String(v[key]).trim() });
  }
  if (Array.isArray(v.specs))
    result.specs = v.specs.filter(
      (r) =>
        Array.isArray(r) &&
        r.length === 4 &&
        r.every((s) => typeof s === "string"),
    );
  if (Array.isArray(v.captions))
    result.captions = v.captions.filter((s) => typeof s === "string");
  if (v.alt && typeof v.alt === "object")
    result.alt = Object.fromEntries(
      Object.entries(v.alt).filter(([, s]) => typeof s === "string"),
    );
  return result;
}
export function validURL(s: string) {
  return /^(https?:\/\/[^/]|\/(?![\/\\]))/i.test(s);
}
export function issue(p: ProductRecord) {
  const c = catalog(p.catalog);
  if (!/^[a-z0-9_-]+$/i.test(p.slug)) return "请填写有效的英文 Slug";
  if (c.sub && !groups[p.category]?.includes(c.sub)) return "二级分类不匹配";
  if (![...p.images, ...p.videos].every(validURL)) return "媒体地址无效";
  if (!p.en.name.trim() && !p.zh.name.trim()) return "请至少填写一个产品名称";
  if (p.isActive) {
    const missing = (["zh", "en"] as const).flatMap(lang =>
      (["name","summary","overview"] as const).filter(key => !p[lang][key].trim())
        .map(key => (lang === "zh" ? "中文" : "英文") + ({name:"名称",summary:"简介",overview:"产品介绍"})[key])
    );
    if (missing.length) return "上架需补齐 " + missing.join("、");
    if (
      !p.images.length ||
      p.images.some((x) => x.includes("product-placeholder"))
    )
      return "请先上传正式产品图";
  }
}
