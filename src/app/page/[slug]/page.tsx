import { notFound } from "next/navigation";
import { ManagedPage } from "@/components/public/ManagedPage";
import { findPublishedContentPage } from "@/lib/public-content-pages";

export const dynamic = "force-dynamic";

export default async function ContentPageRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await findPublishedContentPage(slug);
  if (!page) notFound();

  return <ManagedPage page={page} />;
}
