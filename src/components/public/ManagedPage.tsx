import { SitePage } from "@/components/public/SitePage";
import { ManagedPageBody } from "@/components/public/ManagedContent";
import type { findManagedPage } from "@/lib/public-content-pages";

type Page = NonNullable<Awaited<ReturnType<typeof findManagedPage>>>;

export function ManagedPage({ page }: { page: Page }) {
  return (
    <SitePage title={{ ne: page.title, en: page.title_en || page.title }}>
      <article className="utility-panel editorial-document reading-copy mx-auto max-w-4xl">
        <ManagedPageBody body={page.body} bodyEn={page.body_en} />
      </article>
    </SitePage>
  );
}
