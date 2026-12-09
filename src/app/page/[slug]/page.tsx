import { notFound } from "next/navigation";
import { apiClient } from "@/lib/api/client";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";

export const dynamic = "force-dynamic";

interface ContentPage {
  title: string;
  title_en?: string | null;
  body: string;
  body_en?: string | null;
}

export default async function ContentPageRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let page: ContentPage;
  try {
    page = await apiClient.get<ContentPage>(`/api/v1/pages/${encodeURIComponent(slug)}`);
  } catch {
    notFound();
  }

  return (
    <>
      <Header />
      <main className="public-page-shell mx-auto max-w-4xl">
        <PublicPageHeader title={page.title} />
        <article className="utility-panel editorial-document reading-copy">
          <div className="prose-news" dangerouslySetInnerHTML={{ __html: page.body }} />
        </article>
      </main>
      <Footer />
    </>
  );
}
