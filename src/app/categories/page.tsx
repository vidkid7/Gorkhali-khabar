import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { EditorialEmptyState } from "@/components/ui/EditorialEmptyState";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { canonicalUrl } from "@/lib/seo";
import { getPublicCategories } from "@/lib/category-archive";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "सबै वर्गहरू | गोर्खाली खबर",
  description: "विषय अनुसार समाचार र लेखहरू हेर्नुहोस्।",
  alternates: { canonical: canonicalUrl("/categories") },
};

export default async function CategoriesPage() {
  const categories = await getPublicCategories();

  return (
    <>
      <Header />
      <main className="public-page-shell mx-auto max-w-7xl px-4 py-8 pb-safe">
        <PublicPageHeader
          title="सबै वर्गहरू"
          description="आफ्नो रुचिको विषय छानेर समाचार र लेखहरू हेर्नुहोस्।"
          breadcrumbs={[{ label: "गृहपृष्ठ", href: "/" }, { label: "वर्गहरू" }]}
        />

        <div className="mt-8">
          {categories.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={`/categories/${category.slug}`}
                    className="group flex h-full min-h-32 items-start justify-between gap-4 rounded-lg border border-border bg-surface p-5 transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    style={{ borderTopColor: category.color ?? "#07579B", borderTopWidth: 3 }}
                  >
                    <span>
                      <span className="block text-xl font-bold text-foreground">{category.name}</span>
                      {category.name_en ? <span className="mt-1 block text-sm text-muted">{category.name_en}</span> : null}
                      {category.description ? <span className="mt-3 block text-sm leading-relaxed text-muted">{category.description}</span> : null}
                    </span>
                    <ArrowRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EditorialEmptyState
              title="कुनै वर्ग भेटिएन"
              description="कृपया पछि फेरि प्रयास गर्नुहोस्।"
              action={{ label: "गृहपृष्ठमा फर्कनुहोस्", href: "/" }}
            />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
