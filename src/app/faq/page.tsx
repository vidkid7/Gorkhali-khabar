import { findManagedPage } from "@/lib/public-content-pages";
import { ManagedPage } from "@/components/public/ManagedPage";
import type { Metadata } from "next";
import { ReaderFaq } from "@/components/public/ReaderSections";
import { SitePage } from "@/components/public/SitePage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "बारम्बार सोधिने प्रश्न | FAQ", description: "Find out how to browse news, request a correction, send a tip, or sign up for the newsletter." };

export default async function FaqPage() {
  const managedPage = await findManagedPage("/faq");
  if (managedPage) return <ManagedPage page={managedPage} />;

  return (
    <SitePage title={{ ne: "बारम्बार सोधिने प्रश्न", en: "Frequently asked questions" }} description={{
      ne: "समाचार खोज्न, सुझाव दिन र पत्रिकाका लागि नाम दर्ता गर्न सहयोग।",
      en: "Find help with browsing stories, contacting the newsroom, and signing up for the newsletter.",
    }}>
      <ReaderFaq />
    </SitePage>
  );
}
