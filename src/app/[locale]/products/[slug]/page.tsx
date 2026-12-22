import { Showcase } from "@/components/products/Showcase";
import { getAllProducts } from "@/lib/products";
import { CONTACT_EMAIL } from "@/lib/contact";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddToCartButton } from "@/components/shared/AddToCartButton";
import { CTAButtons } from "@/components/shared/CTAButtons";
import { getCopy } from "@/lib/copy";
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

  const related = (await getAllProducts(locale))
    .filter((p) => p.slug !== slug && p.category === product.category)
    .slice(0, 3);
  const copy = getCopy(locale);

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
        <aside id="inquiry" className="rounded-2xl border border-slate-200 bg-white p-6">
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
                  className="rounded-full bg-primary px-4 py-2 text-white"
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
                    )
                  }
                >
                  {label}
                </a>
              ))}
            </div>
            <CTAButtons
              whatsappLabel={copy.common.cta.whatsapp}
              emailLabel={copy.common.cta.email}
            />
          </div>
          <div className="mt-4">
            <AddToCartButton
              item={{
                slug: product.slug,
                name: product.name,
                category: product.category,
              }}
              addLabel={locale === "zh" ? "加入购物车" : "Add to Cart"}
              addedLabel={locale === "zh" ? "已加入采购车" : "Added to cart"}
              existsLabel={
                locale === "zh" ? "采购车中已存在" : "Already in cart"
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
