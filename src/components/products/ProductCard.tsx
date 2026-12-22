import Link from "next/link";

import { AddToCartButton } from "@/components/shared/AddToCartButton";
import type { ProductItem } from "@/lib/products";
import type { Locale } from "@/lib/i18n";

type ProductCardProps = {
  locale: Locale;
  product: ProductItem;
  viewLabel: string;
  quickInquiryLabel: string;
};

export function ProductCard({
  locale,
  product,
  viewLabel,
  quickInquiryLabel,
}: ProductCardProps) {
  const href = "/" + locale + "/products/" + product.slug;
  const model = product.images.find(
    (u, i) =>
      u !== product.image &&
      /\b(model|wearing|worn|on body|walking|lifestyle)\b|模特|上身/i.test(
        product.catalog?.alt?.[u] || product.catalog?.captions?.[i] || "",
      ),
  );
  return (
    <article className="flex min-w-0 flex-col bg-white [overflow-wrap:anywhere]">
      <Link
        href={href}
        className="group relative mb-4 block aspect-[3/4] overflow-hidden rounded-lg bg-soft"
      >
        {product.image && !product.image.includes("product-placeholder") ? (
          <img
            className="aspect-[3/4] w-full rounded-lg object-contain"
            src={product.image}
            alt={
              (locale === "en" && product.catalog?.alt[product.image]) ||
              product.name
            }
            loading="lazy"
          />
        ) : (
          <div className="aspect-[3/4] rounded-lg bg-soft" />
        )}
        {model && (
          <img
            alt=""
            src={model}
            loading="lazy"
            className="absolute inset-0 h-full w-full bg-white object-contain opacity-0 motion-safe:transition-opacity sm:group-hover:opacity-100 group-focus-visible:opacity-100"
          />
        )}
      </Link>
      {product.catalog?.sku && (
        <p className="mb-1 text-xs tracking-wider text-primary">
          {product.catalog.sku}
        </p>
      )}
      <h3 className="line-clamp-2 text-sm sm:text-lg font-semibold text-ink">
        <Link href={href}>{product.name}</Link>
      </h3>
      <p className="mb-4 mt-2 line-clamp-2 text-sm text-slate-600">
        {product.summary}
      </p>
      <div className="mt-auto grid grid-cols-[1fr_auto] gap-1 sm:flex sm:flex-wrap sm:gap-2 sm:[&>*]:grow [&>*]:text-center [&>*]:min-h-11">
        <Link
          href={`/${locale}/products/${product.slug}`}
          className="hidden sm:block rounded-full border border-primary px-2 py-2 text-xs font-semibold text-primary"
        >
          {viewLabel}
        </Link>
        <Link
          href={`/${locale}/products/${product.slug}#inquiry`}
          className="flex items-center justify-center rounded-full bg-[#c94d08] hover:bg-[#ad4105] px-1 py-2 text-xs font-semibold text-white"
        >
          {quickInquiryLabel}
        </Link>
        <AddToCartButton
          compact
          item={{
            slug: product.slug,
            sku: product.catalog?.sku,
            name: product.name,
            category: product.category,
          }}
          addLabel={locale === "zh" ? "加入采购车" : "Add to Inquiry List"}
          addedLabel={locale === "zh" ? "已加入采购车" : "Added to list"}
          existsLabel={locale === "zh" ? "采购车中已存在" : "Already on list"}
        />
      </div>
    </article>
  );
}
