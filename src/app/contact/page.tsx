import type { Metadata } from "next";
import { ContactForm } from "@/components/public/ContactForm";
import { SitePage } from "@/components/public/SitePage";
import { isContactTopic } from "@/lib/contact-topics";

export const metadata: Metadata = { title: "सम्पर्क | Contact", description: "Send the Gorkhali Khabar newsroom a tip, correction, advertising enquiry, or general message." };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;

  return (
    <SitePage title={{ ne: "सम्पर्क", en: "Contact the newsroom" }} description={{
      ne: "समाचार सुझाव, सच्याउनुपर्ने विवरण वा सहकार्यको जिज्ञासा पठाउनुहोस्।",
      en: "Send us a news tip, request a correction, or ask about working with us.",
    }}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ContactForm topic={isContactTopic(topic) ? topic : "general"} />
        <aside className="utility-panel self-start p-5 text-sm leading-7 text-muted sm:p-6">
          <div className="language-ne space-y-2" lang="ne">
            <h2 className="font-editorial text-lg font-bold text-foreground">सम्पादकीय टोलीलाई के पठाउने?</h2>
            <p>समाचार सच्याउन लेखको लिंक र सच्याउनुपर्ने विवरण राख्नुहोस्। सुझावमा स्थान, समय र पुष्टि गर्न मिल्ने स्रोत उल्लेख गर्नुहोस्।</p>
          </div>
          <div className="language-en space-y-2" lang="en">
            <h2 className="font-editorial text-lg font-bold text-foreground">What to include</h2>
            <p>For a correction, include the article link and the detail you think is wrong. For a tip, tell us when and where it happened and how we can verify it.</p>
          </div>
        </aside>
      </div>
    </SitePage>
  );
}
