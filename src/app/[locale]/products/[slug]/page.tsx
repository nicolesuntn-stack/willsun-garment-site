import { Showcase } from "@/components/products/Showcase";
import { getAllProducts } from "@/lib/products";
import { CONTACT_EMAIL, getWhatsappLink } from "@/lib/contact";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddToCartButton } from "@/components/shared/AddToCartButton";

import { isLocale } from "@/lib/i18n";
import { getProductBySlug } from "@/lib/products";
import { buildPageMetadata } from "@/lib/seo";

type ProductDetailPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) {
    return {};
  }

  const product = await getProductBySlug(locale, slug);
  if (!product) {
    return {};
  }

  return buildPageMetadata({
    title:
      product.catalog?.[`${locale}Title`] ||
      `${product.name} | ${locale === "zh" ? "服装供应" : "Garment Supply"}`,
    description: product.catalog?.[`${locale}Meta`] || product.summary,
    canonicalPath: `/${locale}/products/${slug}`,
  });
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { locale, slug } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const product = await getProductBySlug(locale, slug);
  if (!product) {
    notFound();
  }

  const productUrl =
    (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "") +
    "/" +
    locale +
    "/products/" +
    slug;
  const summary = [product.name, product.catalog?.sku || slug, productUrl].join(
    "\n",
  );
  const related = (await getAllProducts(locale))
    .filter((p) => p.slug !== slug && p.category === product.category)
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 lg:px-8">
      <Link
        href={`/${locale}/products`}
        className="text-sm text-primary underline"
      >
        {locale === "zh" ? "返回产品中心" : "Back to Products"}
      </Link>

      <div className="mt-6 space-y-6">
        <Showcase product={product} locale={locale} />
        <aside
          id="inquiry"
          className="rounded-2xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-xl font-semibold text-ink">
            {locale === "zh" ? "询价此产品" : "Inquire About This Product"}
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            {locale === "zh"
              ? "告诉我们您的采购需求，我们将尽快回复报价与打样建议。"
              : "Share your sourcing requirements and we will reply with quotation and sampling suggestions."}
          </p>
          <div className="mt-4">
            <div className="mb-4 flex flex-wrap gap-3">
              {(locale === "zh"
                ? ["获取报价", "申请样衣"]
                : ["Request a Quote", "Request a Sample"]
              ).map((label) => (
                <a
                  key={label}
                  className="rounded-full bg-[#c94d08] px-4 py-2 text-white"
                  href={
                    "mailto:" +
                    CONTACT_EMAIL +
                    "?subject=" +
                    encodeURIComponent(
                      label +
                        " " +
                        (product.catalog?.sku || slug) +
                        " " +
                        product.name,
                    ) +
                    "&body=" +
                    encodeURIComponent(summary)
                  }
                >
                  {label}
                </a>
              ))}
            </div>
            <a
              className="inline-block rounded-full border border-primary px-4 py-2 text-primary"
              target="_blank"
              rel="noreferrer"
              href={getWhatsappLink(
                (locale === "zh"
                  ? "请提供以下款式的报价："
                  : "Please quote this style:") +
                  "\n" +
                  summary,
              )}
            >
              WhatsApp ↗
            </a>
          </div>
          <div className="mt-4">
            <AddToCartButton
              item={{
                slug: product.slug,
                sku: product.catalog?.sku,
                name: product.name,
                category: product.category,
              }}
              addLabel={locale === "zh" ? "加入采购车" : "Add to Inquiry List"}
              addedLabel={locale === "zh" ? "已加入采购车" : "Added to list"}
              existsLabel={
                locale === "zh" ? "采购车中已存在" : "Already on list"
              }
            />
          </div>
        </aside>
        {related.length > 0 && (
          <section>
            <h2 className="text-xl">
              {locale === "zh" ? "同类产品" : "Related styles"}
            </h2>
            {related.map((p) => (
              <Link
                className="block py-2 underline"
                key={p.slug}
                href={`/${locale}/products/${p.slug}`}
              >
                {p.name}
              </Link>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
