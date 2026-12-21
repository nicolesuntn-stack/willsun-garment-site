import { unzipSync, strFromU8 } from "fflate";
import { blank, groups } from "./catalog";
import type { ProductRecord } from "./productStore";
export async function readCatalog(file: File): Promise<ProductRecord[]> {
  if (file.size > 8e6) throw Error("Excel 文件超过 8 MB");
  let size = 0;
  const zip = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) => {
      if (
        !/^xl\/(workbook|sharedStrings|_rels\/workbook\.xml\.rels|worksheets\/sheet\d+)(\.xml)?$/.test(
          f.name,
        )
      )
        return false;
      if ((size += f.originalSize) > 16e6) throw Error("Excel 数据过大");
      return true;
    },
  });
  function xml(path: string, tag: string) {
    if (!zip[path]) return [];
    const doc = new DOMParser().parseFromString(
      strFromU8(zip[path]),
      "application/xml",
    );
    return Array.from(doc.getElementsByTagNameNS("*", tag));
  }
  const strings = xml("xl/sharedStrings.xml", "si").map(
    (e) => e.textContent || "",
  );
  const rels = xml("xl/_rels/workbook.xml.rels", "Relationship");
  function rows(name: string) {
    const id = xml("xl/workbook.xml", "sheet")
      .find((x) => x.getAttribute("name") === name)
      ?.getAttribute("r:id");
    const path =
      rels.find((x) => x.getAttribute("Id") === id)?.getAttribute("Target") ||
      "";
    return xml(path.startsWith("/") ? path.slice(1) : "xl/" + path, "row").map(
      (row) => {
        const a: string[] = [];
        for (const c of Array.from(row.children)) {
          const col = c.getAttribute("r")?.match(/^([A-Z])\d+$/)?.[1];
          if (!col) continue;
          const v = c.textContent || "";
          a[col.charCodeAt(0) - 65] = (
            c.getAttribute("t") === "s" ? strings[Number(v)] || "" : v
          ).trim();
        }
        return a;
      },
    );
  }
  const empty = {
    name: "",
    summary: "",
    overview: "",
    fabric: "",
    sizes: "",
    colors: "",
  };
  const [headers, ...batch] = rows("Products");
  if (headers) {
    return batch
      .filter((r) => r.some(Boolean))
      .map((r) => {
        const v = Object.fromEntries(headers.map((k, i) => [k, r[i] || ""]));
        const lang = (l: string) =>
          Object.fromEntries(
            Object.keys(empty).map((k) => [k, v[l + "_" + k] || ""]),
          ) as typeof empty;
        if (!Object.hasOwn(groups, v.category) || !v.slug || !v.sku)
          throw Error("Products 需要 sku、slug 和有效 category");
        const images = (v.images || "")
          .split("\n")
          .map((s: string) => s.trim())
          .filter(Boolean);
        return {
          slug: v.slug,
          category: v.category as ProductRecord["category"],
          image: images[0] || "",
          images,
          videos: [],
          isActive: false,
          zh: lang("zh"),
          en: lang("en"),
          catalog: {
            ...blank,
            sku: v.sku,
            sub: v.sub || "",
            enTitle: v.enTitle || "",
            enMeta: v.enMeta || "",
            zhTitle: v.zhTitle || "",
            zhMeta: v.zhMeta || "",
            captions: (v.alt || "").split("\n"),
            alt: Object.fromEntries(
              images.map((url: string, i: number) => [
                url,
                (v.alt || "").split("\n")[i] || "",
              ]),
            ),
          },
        };
      });
  }
  const copy = rows("英文上架文案"),
    params = rows("中英文参数").slice(2),
    seo = rows("SEO资料");
  const get = (key: string) => copy.find((r) => r[1] === key)?.[2] || "";
  const param = (key: string) => params.find((r) => r[0] === key)?.[2] || "";
  const meta = (key: string) => seo.find((r) => r[0] === key)?.[1] || "";
  if (!get("Product Name") || !meta("URL Slug")) throw Error("未识别上架模板");
  const category = /Outerwear/i.test(get("Category"))
    ? "outerwear"
    : /Pants/i.test(get("Category"))
      ? "pants"
      : /Shirts/i.test(get("Category"))
        ? "shirts"
        : null;
  if (!category) throw Error("请核对 Category");
  const captions: string[] = [];
  for (const [n, , , alt] of rows("图片ALT").slice(2))
    if (+n > 0 && +n <= 100) captions[+n - 1] = alt || "";
  return [
    {
      slug: meta("URL Slug"),
      category,
      isActive: false,
      image: "",
      images: [],
      videos: [],
      zh: empty,
      en: {
        name: get("Product Name"),
        summary: get("Short Description"),
        overview: get("Product Description"),
        colors: param("颜色"),
        sizes: param("尺码"),
        fabric: param("面料成分"),
      },
      catalog: {
        ...blank,
        sku: param("款号"),
        sub: groups[category].find((s) => get("Category").endsWith(s)) || "",
        enFeatures: get("Key Features"),
        enTitle: meta("SEO Title"),
        enMeta: meta("Meta Description"),
        captions,
        enService:
          rows("定制与询盘").find((r) => r[1] === "OEM / ODM")?.[2] || "",
        specs: params
          .filter(
            ([k, , v, n]) =>
              v &&
              !["款号", "颜色", "尺码", "面料成分"].includes(k) &&
              (!n?.includes("待确认") || ["打样时间", "大货交期"].includes(k)),
          )
          .map(([k, label, v]) => [k, "", label, v]),
      },
    },
  ];
}
