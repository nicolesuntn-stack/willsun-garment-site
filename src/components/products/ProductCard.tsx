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
  return (
    <article className="flex min-w-0 flex-col bg-white [overflow-wrap:anywhere]">
      <Link href={`/${locale}/products/${product.slug}`}>
        {product.image && !product.image.includes("product-placeholder") ? (
          <img
            className="mb-4 aspect-[3/4] w-full rounded-lg object-contain"
            src={product.image}
            alt={
              (locale === "en" && product.catalog?.alt[product.image]) ||
              product.name
            }
            loading="lazy"
          />
        ) : (
          <div className="mb-4 aspect-[3/4] rounded-lg bg-soft" />
        )}
      </Link>
      {product.catalog?.sku && <p className="mb-1 text-xs tracking-wider text-primary">{product.catalog.sku}</p>}
      <h3 className="line-clamp-2 text-sm sm:text-lg font-semibold text-ink">{product.name}</h3>
      <p className="mb-4 mt-2 line-clamp-2 text-sm text-slate-600">{product.summary}</p>
      <div className="mt-auto flex flex-wrap gap-2 [&>*]:grow [&>*]:text-center [&>*]:min-h-11">
        <Link
          href={`/${locale}/products/${product.slug}`}
          className="rounded-full border border-primary px-4 py-2 text-xs font-semibold text-primary"
        >
          {viewLabel}
        </Link>
        <Link
          href={`/${locale}/products/${product.slug}#inquiry`}
          className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white"
        >
          {quickInquiryLabel}
        </Link>
        <AddToCartButton
          item={{
            slug: product.slug,
            name: product.name,
            category: product.category,
          }}
          addLabel={locale === "zh" ? "加入购物车" : "Add to Cart"}
          addedLabel={locale === "zh" ? "已加入采购车" : "Added to cart"}
          existsLabel={locale === "zh" ? "采购车中已存在" : "Already in cart"}
        />
      </div>
    </article>
  );
}
