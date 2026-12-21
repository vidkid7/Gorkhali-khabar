import { notFound } from "next/navigation";
import { findPublicLiveBlog } from "@/lib/public-detail-data";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";

export const dynamic = "force-dynamic";

export default async function LiveBlogPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const blog = await findPublicLiveBlog(slug);
  if (!blog) notFound();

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
