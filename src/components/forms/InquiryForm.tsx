"use client";

import { useRef, useEffect, useState, type FormEvent } from "react";

import { CONTACT_EMAIL, getWhatsappLink } from "@/lib/contact";
import { clearCart, readCart, removeFromCart, type CartItem } from "@/lib/cart";

type InquiryFormProps = {
  single?: CartItem;
  locale?: string;
  labels: {
    companyName: string;
    managerContact: string;
    category: string;
    quantity: string;
    targetPrice: string;
    selectedProducts: string;
    emptyCart: string;
    removeItem: string;
    clearCart: string;
    submit: string;
    success: string;
  };
};

type FormState = {
  companyName: string;
  managerContact: string;
  category: string;
  quantity: string;
  targetPrice: string;
};

const initialState: FormState = {
  companyName: "",
  managerContact: "",
  category: "",
  quantity: "",
  targetPrice: "",
};

export function InquiryForm({ labels, single, locale }: InquiryFormProps) {
  const [form, setForm] = useState<FormState>({...initialState,category:single ? (locale==="zh"?({outerwear:"外套",shirts:"衬衫",pants:"裤装"} as Record<string,string>)[single.category]||single.category:single.category):""});
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if(!single)setCartItems(readCart());
  }, [single]);

  const zh = labels.companyName === "公司名称";
  const selected=single?[single]:cartItems;
  const products = selected.map(({ slug, name, category, sku }) => ({
    slug,
    name,
    category,
    sku: sku || slug,
    url:
      (typeof window==="undefined"?process.env.NEXT_PUBLIC_SITE_URL || "":window.location.origin) +
      "/" +
      (zh ? "zh" : "en") +
      "/products/" +
      encodeURIComponent(slug),
  }));
  const heading = zh ? (single?"产品询价":"多款产品询价") : "Request for quotation";
  const note = [
    heading,
    ...products.map((p) => p.name + " · " + p.sku + "\n" + p.url),
    ...Object.entries(form)
      .filter(([, v]) => v.trim())
      .map(([k, v]) => labels[k as keyof FormState] + " — " + v),
  ].join("\n");
  const attempt = useRef({ data: "", id: "" });
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const data = JSON.stringify({ ...form, selectedProducts: products });
    if (attempt.current.data !== data)
      attempt.current = { data, id: crypto.randomUUID() };
    const response = await fetch("/api/inquiry", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-inquiry-id": attempt.current.id,
      },
      body: data,
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    setLoading(false);
    if (
      response?.ok &&
      (result?.status === "forwarded" ||
        (result?.status === "stored" && result.receipt))
    ) {
      attempt.current = { data: "", id: "" };
      setForm({...initialState,category:single?form.category:""});
      if(!single)clearCart();
      setCartItems([]);
      setMessage(
        (result.status === "stored"
          ? zh
            ? "询盘已保存至工厂后台。"
            : "Inquiry saved in the supplier inbox."
          : labels.success) +
          (result.receipt
            ? (zh ? " 询盘编号 " : " Reference ") + result.receipt.slice(0, 8)
            : ""),
      );
      return;
    }

    if (response?.status === 400 || response?.status === 413) {
      setMessage(
        response.status === 413
          ? zh
            ? "内容过长，请分批提交。"
            : "Please submit fewer items at once."
          : zh
            ? "请检查公司、联系方式、品类和数量，不能仅填空格。"
            : "Check company, contact, category and quantity.",
      );
      return;
    }
    setMessage(
      zh
        ? "询盘未确认送达，资料已保留。请重试或使用邮件、WhatsApp 联系。"
        : "Delivery unconfirmed. Your entries are retained. Retry or use email or WhatsApp.",
    );
  }

  function onRemove(slug: string) {
    setCartItems(removeFromCart(slug));
  }

  function onClearCart() {
    clearCart();
    setCartItems([]);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <section className="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">
            {labels.selectedProducts}
          </h3>
          {!single && cartItems.length > 0 ? (
            <button
              type="button"
              onClick={onClearCart}
              className="text-xs font-semibold text-primary underline"
            >
              {labels.clearCart}
            </button>
          ) : null}
        </div>
        {selected.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">{labels.emptyCart}</p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm text-slate-700">
            {selected.map((item) => (
              <li
                key={item.slug}
                className="flex items-center justify-between gap-3 rounded bg-white px-3 py-2"
              >
                <span>
                  {item.name} ({item.sku || item.slug})
                </span>
                {!single && <button
                  type="button"
                  onClick={() => onRemove(item.slug)}
                  className="text-xs font-semibold text-primary underline"
                >
                  {labels.removeItem}
                </button>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <label className="block text-sm font-medium text-ink">
        {labels.companyName}
        <input
          required
          value={form.companyName}
          onChange={(event) =>
            setForm({ ...form, companyName: event.target.value })
          }
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <label className="block text-sm font-medium text-ink">
        {labels.managerContact}
        <input
          required
          value={form.managerContact}
          onChange={(event) =>
            setForm({ ...form, managerContact: event.target.value })
          }
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <label className="block text-sm font-medium text-ink">
        {labels.category}
        <input
          required
          value={form.category}
          onChange={(event) =>
            setForm({ ...form, category: event.target.value })
          }
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <label className="block text-sm font-medium text-ink">
        {labels.quantity}
        <input
          required
          value={form.quantity}
          onChange={(event) =>
            setForm({ ...form, quantity: event.target.value })
          }
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <label className="block text-sm font-medium text-ink">
        {labels.targetPrice}
        {zh ? "（选填）" : " (optional)"}
        <input
          value={form.targetPrice}
          onChange={(event) =>
            setForm({ ...form, targetPrice: event.target.value })
          }
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <button
        disabled={loading}
        type="submit"
        className="rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {loading ? "Submitting..." : labels.submit}
      </button>

      <div className="flex flex-wrap gap-3 text-sm font-semibold">
        <a
          className="rounded-full bg-[#c94d08] px-4 py-3 text-white"
          href={
            "mailto:" +
            CONTACT_EMAIL +
            "?subject=" +
            encodeURIComponent(heading) +
            "&body=" +
            encodeURIComponent(note)
          }
        >
          {zh ? "邮件询价" : "Email inquiry"}
        </a>
        <a
          className="rounded-full border border-primary px-4 py-3 text-primary"
          target="_blank"
          rel="noreferrer"
          href={getWhatsappLink(note)}
        >
          WhatsApp ↗
        </a>
      </div>
      {message ? (
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
      ) : null}
    </form>
  );
}
