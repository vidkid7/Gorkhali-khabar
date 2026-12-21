import { findManagedPage } from "@/lib/public-content-pages";
import { ManagedPage } from "@/components/public/ManagedPage";
import type { Metadata } from "next";
import { ServicesCards } from "@/components/public/ReaderSections";
import { SitePage } from "@/components/public/SitePage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "सेवा | Services", description: "Explore Gorkhali Khabar’s reader tools, advertising enquiries, and content permissions." };

export default async function ServicesPage() {
  const managedPage = await findManagedPage("/services");
  if (managedPage) return <ManagedPage page={managedPage} />;

  return (
    <SitePage title={{ ne: "पाठक सेवा र सहकार्य", en: "Reader services & partnerships" }} description={{
      ne: "समाचार, पात्रो, विज्ञापन र सामग्री प्रयोगका लागि उपलब्ध विकल्पहरू।",
      en: "Find reader tools and information about advertising, partnerships, and permissions.",
    }}>
      <ServicesCards />
    </SitePage>
  );
}
