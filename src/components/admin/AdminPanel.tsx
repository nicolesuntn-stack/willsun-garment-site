"use client";

import { CatalogEditor } from "./CatalogEditor";
import { catalog } from "@/lib/catalog";
import { useMemo, useState, type FormEvent } from "react";

import type { ProductCategory, ProductRecord } from "@/lib/productStore";
import type { Locale } from "@/lib/i18n";

type AdminPanelProps = {
  locale: Locale;
};

type FormState = ProductRecord;
const initialForm: FormState = {
  slug: "",
  category: "shirts",
  image: "",
  images: [],
  videos: [],
  isActive: false,
  zh: {
    name: "",
    summary: "",
    overview: "",
    fabric: "",
    sizes: "",
    colors: "",
  },
  en: {
    name: "",
    summary: "",
    overview: "",
    fabric: "",
    sizes: "",
    colors: "",
  },
};

function toMultiline(items: string[]): string {
  return items.join("\n");
}

function parseMultiline(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function AdminPanel({ locale }: AdminPanelProps) {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [form, setForm] = useState<FormState>(initialForm);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [imagesInput, setImagesInput] = useState(
    toMultiline(initialForm.images),
  );
  const [videosInput, setVideosInput] = useState("");

  const t = useMemo(
    () =>
      locale === "zh"
        ? {
            loginTip:
              "输入后台密码后可查看、新增、编辑、上下架产品，并支持多图/视频",
            password: "后台密码",
            login: "进入后台",
            current: "当前产品",
            add: "新增产品",
            edit: "编辑产品",
            submitCreate: "保存产品",
            submitEdit: "更新产品",
            cancelEdit: "取消编辑",
            category: "品类",
            slug: "Slug（新增可留空自动生成）",
            image: "主图URL（可留空，自动取首张图片）",
            images: "图片URL（每行一条，不限数量）",
            videos: "视频URL（每行一条，可为空）",
            autoTranslate: "中文自动翻译英文",
            status: "状态",
            onShelf: "已上架",
            offShelf: "已下架",
            setOn: "设为上架",
            setOff: "设为下架",
            editBtn: "编辑",
            zhBlock: "中文内容",
            enBlock: "英文内容（可手动改）",
            fieldName: "名称",
            fieldSummary: "简介",
            fieldOverview: "产品介绍",
            fieldFabric: "面料成分",
            fieldSizes: "尺码",
            fieldColors: "颜色",
          }
        : {
            loginTip:
              "Enter admin password to create/edit/publish products with multiple images and videos",
            password: "Admin Password",
            login: "Enter",
            current: "Current Products",
            add: "Create Product",
            edit: "Edit Product",
            submitCreate: "Save Product",
            submitEdit: "Update Product",
            cancelEdit: "Cancel Edit",
            category: "Category",
            slug: "Slug (optional for create)",
            image: "Primary image URL (optional)",
            images: "Image URLs (one per line, unlimited)",
            videos: "Video URLs (one per line, optional)",
            autoTranslate: "Auto-translate Chinese to English",
            status: "Status",
            onShelf: "Published",
            offShelf: "Unpublished",
            setOn: "Publish",
            setOff: "Unpublish",
            editBtn: "Edit",
            zhBlock: "Chinese Content",
            enBlock: "English Content (editable)",
            fieldName: "Name",
            fieldSummary: "Summary",
            fieldOverview: "Overview",
            fieldFabric: "Fabric",
            fieldSizes: "Sizes",
            fieldColors: "Colors",
          },
    [locale],
  );

  async function fetchProducts(pwd: string) {
    const response = await fetch("/api/admin/products", {
      cache: "no-store",
      headers: { "x-admin-password": pwd },
    });

    if (!response.ok) {
      throw new Error("Unauthorized");
    }

    const data = (await response.json()) as { items: ProductRecord[] };
    setProducts(data.items);
    return data.items;
  }

  async function onLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await fetchProducts(password);
      setAuthed(true);
      setMessage(locale === "zh" ? "登录成功" : "Logged in");
    } catch {
      setMessage(
        locale === "zh"
          ? "密码错误或未配置ADMIN_PASSWORD"
          : "Invalid password or missing ADMIN_PASSWORD",
      );
    } finally {
      setLoading(false);
    }
  }

  function updateLocaleField(
    lang: "zh" | "en",
    key: keyof FormState["zh"],
    value: string,
  ) {
    setForm((prev) => ({
      ...prev,
      [lang]: {
        ...prev[lang],
        [key]: value,
      },
    }));
  }

  async function translateZhToEn() {
    setLoading(true);
    setMessage("");

    const response = await fetch("/api/admin/translate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": password,
      },
      body: JSON.stringify({ zh: form.zh }),
    });

    const data = (await response.json()) as {
      en?: FormState["en"];
      warning?: string;
      error?: string;
      fallback?: FormState["en"];
    };

    if (response.ok && data.en) {
      setForm((prev) => ({ ...prev, en: data.en as FormState["en"] }));
      setMessage(
        data.warning ??
          (locale === "zh"
            ? "已自动翻译，可手动修改。"
            : "Translated. You can edit manually."),
      );
      setLoading(false);
      return;
    }

    if (data.fallback) {
      setForm((prev) => ({ ...prev, en: data.fallback as FormState["en"] }));
    }

    setMessage(
      data.error ?? (locale === "zh" ? "翻译失败" : "Translation failed"),
    );
    setLoading(false);
  }

  const [queue, setQueue] = useState<ProductRecord[]>([]);
  async function importFiles(files: File[]) {
    setQueue([]);
    setLoading(true);
    try {
      const { readCatalog } = await import("@/lib/importCatalog");
      const rows = (await Promise.all(files.map(readCatalog))).flat();
      if (!rows.length) throw Error("Excel 无数据");
      setQueue(rows);
      setMessage("文件已读取，点击「载入」预览，或批量保存为草稿");
    } catch (e) {
      setMessage(String(e));
    } finally {
      setLoading(false);
    }
  }
  async function saveBatch() {
    setLoading(true);
    const failed: ProductRecord[] = [];
    const errors: string[] = [];
    for (const row of queue) {
      try {
        const res = await fetch("/api/admin/products", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-password": password,
          },
          body: JSON.stringify({ ...row, isActive: false }),
        });
        if (!res.ok) throw Error((await res.json()).error);
      } catch (e) {
        failed.push(row);
        errors.push(row.slug + " " + String(e));
      }
    }
    setMessage(
      "保存草稿 " +
        (queue.length - failed.length) +
        " 款 " +
        errors.join(" / "),
    );
    setQueue(failed);
    try {
      await fetchProducts(password);
    } finally {
      setLoading(false);
    }
  }
  function startEdit(item: ProductRecord, create = false) {
    setMode(create ? "create" : "edit");
    setForm({
      catalog: catalog(item.catalog),
      slug: item.slug,
      category: item.category,
      image: item.image,
      images: item.images?.length ? item.images : [item.image],
      videos: item.videos ?? [],
      isActive: item.isActive,
      zh: { ...item.zh },
      en: { ...item.en },
    });
    setImagesInput(
      toMultiline(
        (item.images?.length ? item.images : [item.image]).filter(
          (x) => x && !x.includes("product-placeholder"),
        ),
      ),
    );
    setVideosInput(toMultiline(item.videos ?? []));
    setMessage("");
  }

  function cancelEdit() {
    setMode("create");
    setForm(initialForm);
    setImagesInput(toMultiline(initialForm.images));
    setVideosInput("");
    setMessage("");
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const parsedImages = parseMultiline(imagesInput);
    const parsedVideos = parseMultiline(videosInput);
    const payload: FormState = {
      ...form,
      images: parsedImages,
      videos: parsedVideos,
      image: parsedImages[0] || "/images/products/product-placeholder.jpg",
    };

    const method = mode === "create" ? "POST" : "PUT";
    const response = await fetch("/api/admin/products", {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": password,
      },
      body: JSON.stringify(payload),
    });

    const data = (await response
      .json()
      .catch(() => ({ error: "保存失败" }))) as { error?: string };

    if (!response.ok) {
      setMessage(data.error ?? "Failed");
      setLoading(false);
      return;
    }

    await fetchProducts(password);
    if (mode === "create") {
      cancelEdit();
    }
    setMessage(locale === "zh" ? "保存成功" : "Saved");
    setLoading(false);
  }

  async function toggleShelf(item: ProductRecord, isActive: boolean) {
    const editing = mode === "edit" && form.slug === item.slug;
    const images = parseMultiline(imagesInput);
    const draft = {
      ...form, images, image: images[0] || "/images/products/product-placeholder.jpg",
      videos: parseMultiline(videosInput), isActive,
    };
    const changed = editing && (
      JSON.stringify([draft.zh,draft.en,draft.catalog,draft.category,images,draft.videos]) !==
      JSON.stringify([item.zh,item.en,item.catalog,item.category,item.images,item.videos])
    );
    const action = isActive ? t.setOn : t.setOff;
    const label = item.catalog?.sku || item.slug;
    if (changed && !window.confirm(label + " · " + (locale === "zh"
      ? "同时保存当前编辑内容并" : "Save current edits and ") + action + "?")) return;
    setLoading(true);
    setMessage(label + " · " + action + "…");
    try {
      const response = await fetch("/api/admin/products", {
        method: changed ? "PUT" : "PATCH",
        headers: {"Content-Type": "application/json", "x-admin-password": password},
        body: JSON.stringify(changed ? draft : {slug: item.slug, isActive}),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw Error(data?.error || "状态更新失败 " + response.status);
      }
      const latest = (await fetchProducts(password)).find(p => p.slug === item.slug);
      if (!latest || latest.isActive !== isActive)
        throw Error("未确认状态变更，请刷新核对");
      if (editing) setForm(prev => prev.slug === item.slug ? {...prev, isActive} : prev);
      setMessage(label + " · " + (isActive ? t.onShelf : t.offShelf) + " ✓");
    } catch (error) {
      setMessage(label + " · " + String(error));
    } finally {
      setLoading(false);
    }
  }

  const fields: Array<{ key: keyof FormState["zh"]; label: string }> = [
    { key: "name", label: t.fieldName },
    { key: "summary", label: t.fieldSummary },
    { key: "overview", label: t.fieldOverview },
    { key: "fabric", label: t.fieldFabric },
    { key: "sizes", label: t.fieldSizes },
    { key: "colors", label: t.fieldColors },
  ];

  return (
    <div className="space-y-6">
      {!authed ? (
        <form
          onSubmit={onLogin}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="mb-3 text-sm text-slate-600">{t.loginTip}</p>
          <label className="block text-sm font-medium text-ink">
            {t.password}
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <button
            className="mt-4 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white"
            disabled={loading}
          >
            {loading ? "..." : t.login}
          </button>
          {message ? (
            <p className="mt-3 text-sm text-primary">{message}</p>
          ) : null}
        </form>
      ) : (
        <>
          <Inbox password={password}/>
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-ink">{t.current}</h2>
            {message && <p role="status" className="my-3 rounded-lg bg-amber-50 p-3 font-medium text-ink">{message}</p>}
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {products.map((item) => (
                <li key={item.slug} className="rounded-lg bg-soft [overflow-wrap:anywhere] px-3 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span>
                      {item.catalog?.sku} · {item.slug} · {item.category} ·{" "}
                      {item.zh.name} / {item.en.name}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          item.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {item.isActive ? t.onShelf : t.offShelf}
                      </span>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => startEdit(item)}
                        className="rounded-full border border-primary px-3 py-1 text-xs font-semibold text-primary"
                      >
                        {t.editBtn}
                      </button>
                      <button
                        type="button"
                        className="catalog-action"
                        disabled={loading}
                        onClick={() =>
                          startEdit(
                            {
                              ...item,
                              slug: "",
                              isActive: false,
                              catalog: { ...catalog(item.catalog), sku: "" },
                            },
                            true,
                          )
                        }
                      >
                        复制
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => toggleShelf(item, !item.isActive)}
                        className="rounded-full border border-ink px-3 py-1 text-xs font-semibold text-ink"
                      >
                        {item.isActive ? t.setOff : t.setOn}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="catalog rounded-xl border bg-white p-5">
            <b>Excel 导入 · 仅新增草稿</b>
            <p>
              选择单款上架资料或 Products
              批量表。载入会替换当前未保存的表单。请核对图片、款号及双语内容。
            </p>
            <details className="my-2 text-sm">
              <summary className="cursor-pointer text-primary">V2.1 双语 Excel 填写说明</summary>
              <p>单款表保留原有英文列。英文上架文案、SEO资料、定制与询盘的 D 列表头填「中文内容」，中英文参数的 E 列填中文值，图片ALT 的 E 列填图片链接。内部备注留在参数表 D 列。</p>
              <p>Products 批量表支持 zh_name、zh_summary、zh_overview、zh_fabric、zh_sizes、zh_colors、zhFeatures、zhService、zhTitle、zhMeta 和对应 en 字段。specs 每行填写 中文名|中文值|英文名|英文值。images 与 alt 按行对应。</p>
            </details>
            <input
              type="file"
              disabled={loading}
              accept=".xlsx"
              multiple
              onChange={(e) => {
                void importFiles(Array.from(e.target.files || []));
                e.target.value = "";
              }}
            />
            {queue.map((r, i) => (
              <div key={i}>
                {r.catalog?.sku} · {r.en.name}
                <button disabled={loading} onClick={() => startEdit(r, true)}>
                  载入
                </button>
              </div>
            ))}
            {queue.length > 0 && (
              <button disabled={loading} onClick={saveBatch}>
                批量保存为草稿
              </button>
            )}
            
          </section>
          <form
            onSubmit={(e) =>
              onSubmit(e).catch(() => {
                setLoading(false);
                setMessage("保存结果未知，请刷新核对");
              })
            }
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-ink">
                {mode === "create" ? t.add + " · 独立表单" : t.edit + " · " + (form.catalog?.sku || form.slug)}
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={translateZhToEn}
                  disabled={loading}
                  className="rounded-full border border-primary px-3 py-1 text-xs font-semibold text-primary"
                >
                  {t.autoTranslate}
                </button>
                {mode === "edit" ? (
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="rounded-full border border-slate-400 px-3 py-1 text-xs font-semibold text-slate-700"
                  >
                    {t.cancelEdit}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-4">
              <label className="text-sm font-medium text-ink md:col-span-2">
                {t.slug}
                <input
                  required={mode === "edit"}
                  disabled={mode === "edit"}
                  value={form.slug}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, slug: event.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100"
                />
              </label>
              <label className="text-sm font-medium text-ink">
                {t.category}
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      category: event.target.value as ProductCategory,
                      catalog: { ...catalog(prev.catalog), sub: "" },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="shirts">shirts</option>
                  <option value="pants">pants</option>
                  <option value="outerwear">outerwear</option>
                </select>
              </label>
              <label className="text-sm font-medium text-ink">
                {t.status}
                <select
                  disabled={loading}
                  value={form.isActive ? "active" : "inactive"}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      isActive: event.target.value === "active",
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="active">{t.onShelf}</option>
                  <option value="inactive">{t.offShelf} / Draft</option>
                </select>
              </label>
            </div>

            <fieldset disabled={loading}>
              <CatalogEditor
                key={mode + form.slug}
                password={password}
                busy={setLoading}
                record={{
                  ...form,
                  images: parseMultiline(imagesInput),
                  videos: parseMultiline(videosInput),
                }}
                change={(catalog, urls) => {
                  setImagesInput(toMultiline(urls));
                  setForm((old) => ({ ...old, catalog, image: urls[0] || "" }));
                }}
              />
            </fieldset>
            <label className="mt-4 block text-sm font-medium text-ink">
              {t.images}
              <textarea
                value={imagesInput}
                onChange={(event) => {
                  setImagesInput(event.target.value);
                  setForm({ ...form, image: "" });
                }}
                rows={5}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="mt-4 block text-sm font-medium text-ink">
              {t.videos}
              <textarea
                value={videosInput}
                onChange={(event) => setVideosInput(event.target.value)}
                rows={4}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="mb-3 text-sm font-semibold text-ink">
                  {t.zhBlock}
                </h3>
                <div className="space-y-3">
                  {fields.map((field) => (
                    <label
                      key={`zh-${field.key}`}
                      className="block text-sm font-medium text-ink"
                    >
                      {field.label}
                      <textarea
                        rows={field.key === "overview" ? 6 : 2}
                        value={form.zh[field.key]}
                        onChange={(event) =>
                          updateLocaleField("zh", field.key, event.target.value)
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-ink">
                  {t.enBlock}
                </h3>
                <div className="space-y-3">
                  {fields.map((field) => (
                    <label
                      key={`en-${field.key}`}
                      className="block text-sm font-medium text-ink"
                    >
                      {field.label}
                      <textarea
                        rows={field.key === "overview" ? 6 : 2}
                        value={form.en[field.key]}
                        onChange={(event) =>
                          updateLocaleField("en", field.key, event.target.value)
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <button
              disabled={loading}
              className="mt-6 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white"
            >
              {loading
                ? "..."
                : mode === "create"
                  ? t.submitCreate
                  : t.submitEdit}
            </button>
            {message ? (
              <p className="mt-3 text-sm text-primary">{message}</p>
            ) : null}
          </form>
        </>
      )}
    </div>
  );
}


type Entry={id:string;created:string;companyName:string;managerContact:string;category:string;quantity:string;targetPrice?:string;selectedProducts?:{name:string;sku?:string;slug:string}[]};
function Inbox({password}:{password:string}){
  const [rows,setRows]=useState<Entry[]>([]);
  const [notice,setNotice]=useState("");
  async function refresh(){
    setNotice("读取中…");
    try{
      const res=await fetch("/api/admin/inquiries",{cache:"no-store",headers:{"x-admin-password":password}});
      if(!res.ok)throw Error();
      const data:Entry[]=await res.json();setRows(data);setNotice(data.length?"":"暂无询盘");
    }catch{setNotice("读取失败，请检查登录状态和预览库绑定")}
  }
  return <details className="my-4 rounded-xl border p-4" onToggle={e=>{if(e.currentTarget.open)void refresh()}}>
    <summary className="cursor-pointer font-semibold">采购询盘 · 最近 50 条</summary>
    <button type="button" className="my-3 text-primary underline" onClick={refresh}>刷新询盘</button>
    <span role="status">{notice}</span>
    {rows.map(r=><article key={r.id} className="border-t py-4 text-sm [overflow-wrap:anywhere]">
      <p>{r.created} UTC · 编号 {r.id.slice(0,8)}</p>
      <strong>{r.companyName} · {r.managerContact}</strong>
      <p>品类 {r.category} · 数量 {r.quantity} · 目标价 {r.targetPrice||"未填"}</p>
      {r.selectedProducts?.map((item,i)=><p key={i}>{item.sku||item.slug} · {item.name}</p>)}
    </article>)}
  </details>
}
