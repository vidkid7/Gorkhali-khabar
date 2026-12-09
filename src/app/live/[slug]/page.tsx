import { notFound } from "next/navigation";
import { apiClient } from "@/lib/api/client";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";

export const dynamic = "force-dynamic";

interface LiveBlog {
  title: string;
  summary?: string | null;
  posts: Array<{ id: string; title?: string | null; body: string; published_at?: string | null }>;
}

export default async function LiveBlogPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let blog: LiveBlog;
  try {
    blog = await apiClient.get<LiveBlog>(`/api/v1/live-blogs/${encodeURIComponent(slug)}`);
  } catch {
    notFound();
  }

  return (
    <>
      <Header />
      <main className="public-page-shell mx-auto max-w-4xl">
        <PublicPageHeader title={blog.title} description={blog.summary} />
        <div className="space-y-4">
          {blog.posts.map((post) => (
            <article key={post.id} className="utility-panel live-update reading-copy">
              {post.title && <h2 className="mb-2 text-xl">{post.title}</h2>}
              <div className="prose-news" dangerouslySetInnerHTML={{ __html: post.body }} />
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
