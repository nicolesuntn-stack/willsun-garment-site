import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/products/ProductCard";
import { ProductFilters } from "@/components/products/ProductFilters";
import { isLocale } from "@/lib/i18n";
import { getAllProducts, type ProductCategory } from "@/lib/products";
import { buildPageMetadata } from "@/lib/seo";

type ProductsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; sub?: string }>;
};

export const runtime = "edge";
export const dynamic = "force-dynamic";

const allowedCategories: ProductCategory[] = ["shirts", "pants", "outerwear"];

export async function generateMetadata({
  params,
}: ProductsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    return {};
  }

  return buildPageMetadata({
    title:
      locale === "zh"
        ? "服装产品中心｜衬衫/裤装/外套｜Willsun"
        : "Woven Clothing Products | Shirts Pants Outerwear | Willsun",
    description:
      locale === "zh"
        ? "按品类浏览服装并快速发起询盘。"
        : "Browse woven clothing categories and start your inquiry.",
    canonicalPath: `/${locale}/products`,
  });
}

export default async function ProductsPage({
  params,
  searchParams,
}: ProductsPageProps) {
  const { locale } = await params;
  const { category, sub } = await searchParams;

  if (!isLocale(locale)) {
    notFound();
  }

  const allProducts = await getAllProducts(locale);
  const activeCategory =
    category && allowedCategories.includes(category as ProductCategory)
      ? (category as ProductCategory)
      : "all";

  const filtered =
    activeCategory === "all"
      ? allProducts
      : allProducts.filter((item) => item.category === activeCategory);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-ink">
        {locale === "zh" ? "产品中心" : "Products"}
      </h1>
      <p className="mt-3 text-slate-600">
        {locale === "zh"
          ? "按品类浏览服装，选择目标款式后可直接发起询盘。"
          : "Browse garments by category and start your inquiry directly from each product."}
      </p>

      <div className="mt-6">
        <ProductFilters
          options={[
            { value: "all", label: locale === "zh" ? "全部" : "All" },
            { value: "shirts", label: locale === "zh" ? "衬衫" : "Shirts" },
            { value: "pants", label: locale === "zh" ? "裤装" : "Pants" },
            {
              value: "outerwear",
              label: locale === "zh" ? "外套" : "Outerwear",
            },
          ]}
        />
      </div>

      <div className="my-4 flex flex-wrap gap-3 text-sm">
        {[...new Set(filtered.map((p) => p.catalog?.sub).filter(Boolean))].map(
          (g) => (
            <Link
              key={g}
              className="rounded-full border px-3 py-2 aria-current:bg-slate-200"
              aria-current={sub === g ? "page" : undefined}
              href={`/${locale}/products?category=${activeCategory}${g === sub ? "" : "&sub=" + encodeURIComponent(g!)}`}
            >
              {g} {sub === g ? "×" : ""}
            </Link>
          ),
        )}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
        {filtered
          .filter((p) => !sub || p.catalog?.sub === sub)
          .map((product) => (
            <ProductCard
              key={product.slug}
              locale={locale}
              product={product}
              viewLabel={locale === "zh" ? "查看详情" : "View Details"}
              quickInquiryLabel={locale === "zh" ? "快速询价" : "Quick Inquiry"}
            />
          ))}
      </div>
    </div>
  );
}
