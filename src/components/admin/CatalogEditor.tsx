"use client";
import { useState } from "react";
import { catalog, groups, validURL, type Catalog } from "@/lib/catalog";
import type { ProductRecord } from "@/lib/productStore";
import { Showcase } from "../products/Showcase";

async function upload(file: File, password: string) {
  if (
    file.size > 20e6 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error(file.name + " 格式或大小不支持");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const k = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let blob: Blob | null = null;
  for (const quality of [0.88, 0.8, 0.7, 0.58, 0.45]) {
    blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/webp", quality),
    );
    if (blob && blob.size <= 900000) break;
  }
  if (blob && blob.size > 900000) throw Error("压缩后仍过大，请缩小原图");
  if (!blob || blob.type !== "image/webp")
    throw Error("浏览器暂不支持 WebP 转换");
  const res = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "x-admin-password": password },
    body: blob,
  });
  if (!res.ok) throw Error((await res.text()).slice(0, 100));
  return (await res.json()).url as string;
}
type Props = {
  record: ProductRecord;
  password: string;
  change: (c: Catalog, urls: string[]) => void;
  busy: (b: boolean) => void;
};
export function CatalogEditor({ record, password, change, busy }: Props) {
  const c = catalog(record.catalog),
    urls = record.images;
  const [status, say] = useState(""),
    [preview, show] = useState<"zh" | "en" | null>(null);
  const update = (patch: Partial<Catalog>) => change({ ...c, ...patch }, urls);
  function reorder(from: number, to: number) {
    if (from < 0 || from >= urls.length || to < 0 || to >= urls.length) return;
    const next = urls.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    change(
      {
        ...c,
        alt: Object.fromEntries(
          urls.map((u, i) => [u, c.alt[u] ?? c.captions[i] ?? ""]),
        ),
      },
      next,
    );
  }
  async function add(files: File[]) {
    if (!files.length) return;
    busy(true);
    const next = urls.filter((x) => !x.includes("product-placeholder")),
      alt = { ...c.alt };
    const failed: string[] = [];
    let added = 0;
    try {
      for (const file of files.sort((a, b) =>
        a.name.localeCompare(b.name, "en", { numeric: true }),
      )) {
        try {
          say("上传中 " + file.name);
          const url = await upload(file, password);
          const id =
            Number(file.name.match(/^(\d+)[-_. ]/)?.[1]) || next.length + 1;
          if (next.includes(url)) continue;
          alt[url] = c.captions[id - 1] || "";
          next.push(url);
          added++;
        } catch (e) {
          failed.push(file.name + " " + String(e));
        }
      }
      say(
        "新增 " +
          added +
          " 张，重复 " +
          (files.length - added - failed.length) +
          " 张。请核对后保存。" +
          failed.join(" / "),
      );
    } catch (e) {
      say(String(e));
    } finally {
      if (added) change({ ...c, alt }, next);
      busy(false);
    }
  }
  return (
    <div className="catalog space-y-4 rounded-xl border bg-slate-50 p-4 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          款号 SKU
          <input
            value={c.sku}
            onChange={(e) => update({ sku: e.target.value })}
          />
        </label>
        <label>
          二级分类
          <select
            value={c.sub}
            onChange={(e) => update({ sub: e.target.value })}
          >
            <option value="">—</option>
            {groups[record.category].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>
      <label
        className="block rounded-lg border border-dashed border-teal-700 bg-white p-4"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!e.currentTarget.closest("fieldset")?.disabled)
            void add(Array.from(e.dataTransfer.files));
        }}
      >
        选择或拖入图片，可多次追加 · JPG / PNG / WebP · 单张 ≤20 MB · 自动压缩 ·
        首张为主图 · 按文件名开头的数字匹配
        ALT。也可粘贴图片链接。移除只解除关联。
        <input
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            void add(Array.from(e.target.files || []));
            e.target.value = "";
          }}
        />
      </label>
      <p role="status">{status}</p>
      {urls.map((u, i) => (
        <div
          className="flex items-center gap-3"
          key={u + i}
          draggable
          onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            reorder(Number(e.dataTransfer.getData("text/plain")), i);
          }}
        >
          {validURL(u) && (
            <img
              src={u}
              alt={"图 " + (i + 1)}
              className="h-20 w-16 object-contain"
            />
          )}
          <div className="flex-1">
            <input
              aria-label={"ALT " + (i + 1)}
              placeholder="English ALT"
              value={c.alt[u] ?? c.captions[i] ?? ""}
              onChange={(e) =>
                update({ alt: { ...c.alt, [u]: e.target.value } })
              }
            />
            <button type="button" onClick={() => reorder(i, 0)}>
              {i ? "设主图" : "主图"}
            </button>
            <button type="button" onClick={() => reorder(i, i - 1)}>
              ↑
            </button>
            <button type="button" onClick={() => reorder(i, i + 1)}>
              ↓
            </button>
            <button
              type="button"
              onClick={() =>
                change(
                  {
                    ...c,
                    alt: Object.fromEntries(
                      urls
                        .map((u, j) => [u, c.alt[u] ?? c.captions[j] ?? ""])
                        .filter(([url]) => url !== u),
                    ),
                  },
                  urls.filter((_, j) => j !== i),
                )
              }
            >
              移除
            </button>
          </div>
        </div>
      ))}
      <h3 className="font-semibold">服装及采购参数 · 空值不展示</h3>
      {c.specs.map((r, i) => (
        <div
          key={i}
          className="grid grid-cols-2 items-center gap-1 lg:grid-cols-[1fr_2fr_1fr_2fr_auto]"
        >
          {r.map((v, j) => (
            <input
              key={j}
              value={v}
              placeholder={["中文参数", "中文内容", "Field", "Value"][j]}
              onChange={(e) =>
                update({
                  specs: c.specs.map((row, k) =>
                    i === k
                      ? row.map((s, m) => (m === j ? e.target.value : s))
                      : row,
                  ),
                })
              }
            />
          ))}
          <button
            type="button"
            onClick={() => update({ specs: c.specs.filter((_, n) => n !== i) })}
          >
            移除
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => update({ specs: [...c.specs, ["", "", "", ""]] })}
      >
        ＋ 自定义参数
      </button>
      <button
        type="button"
        onClick={() =>
          update({
            specs: [
              ...c.specs,
              ...[
                ["面料类型", "Fabric"],
                ["克重", "GSM"],
                ["版型", "Fit"],
                ["领型", "Collar"],
                ["袖型", "Sleeves"],
                ["里布", "Lining"],
                ["起订量", "MOQ"],
                ["打样时间", "Sample Lead Time"],
                ["大货交期", "Production Lead Time"],
              ]
                .filter(([a]) => !c.specs.some((r) => r[0] === a))
                .map(([a, b]) => [a, "", b, ""]),
            ],
          })
        }
      >
        ＋ 常用参数
      </button>
      <div className="grid gap-4 md:grid-cols-2">
        {(["zh", "en"] as const).map((l) => (
          <div key={l}>
            {(["Features", "Service", "Title", "Meta"] as const).map(
              (field, i) => {
                const key = `${l}${field}` as const;
                return (
                  <label key={key}>
                    {l.toUpperCase()} ·{" "}
                    {
                      [
                        "核心卖点",
                        "OEM / ODM",
                        "SEO Title",
                        "Meta Description",
                      ][i]
                    }
                    <textarea
                      rows={i === 0 ? 4 : 2}
                      value={c[key]}
                      onChange={(e) => update({ [key]: e.target.value })}
                    />
                  </label>
                );
              },
            )}
            <button type="button" onClick={() => show(l)}>
              {l === "zh" ? "中文预览" : "English preview"}
            </button>
          </div>
        ))}
      </div>
      {preview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-white p-6">
          <div className="mx-auto max-w-6xl">
            <button
              className="sticky top-0"
              type="button"
              onClick={() => show(null)}
            >
              关闭预览 ×
            </button>
            <Showcase
              product={{ ...record, ...record[preview] }}
              locale={preview}
            />
          </div>
        </div>
      )}
    </div>
  );
}
