import Link from "next/link";
import { apiClient } from "@/lib/api/client";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { EditorialEmptyState } from "@/components/ui/EditorialEmptyState";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";

export const dynamic = "force-dynamic";

interface LiveBlog {
  slug: string;
  title: string;
  summary?: string | null;
  status: string;
  started_at?: string | null;
}

export default async function LivePage() {
  const blogs = await apiClient.get<LiveBlog[]>("/api/v1/live-blogs");

  return (
    <>
      <Header />
      <main className="public-page-shell mx-auto max-w-5xl">
        <PublicPageHeader title="लाइभ अपडेट" eyebrow="गोर्खाली खबर" />
        {blogs.length === 0 ? (
          <div className="mt-8"><EditorialEmptyState title="हाल कुनै लाइभ अपडेट छैन" description="नयाँ कार्यक्रम वा घटनाको लाइभ अपडेट प्रकाशित भएपछि यहाँ देखिन्छ।" action={{ label: "समाचार पढ्नुहोस्", href: "/news" }} /></div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {blogs.map((blog) => (
              <Link key={blog.slug} href={`/live/${blog.slug}`} className="editorial-card block p-5 sm:p-6">
                <span className="text-xs font-bold uppercase text-accent">{blog.status}</span>
                <h2 className="mt-2 text-xl font-bold">{blog.title}</h2>
                {blog.summary && <p className="mt-2 text-muted">{blog.summary}</p>}
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
