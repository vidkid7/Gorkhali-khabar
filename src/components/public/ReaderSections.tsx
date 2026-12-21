"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Mail, Megaphone, Quote, ChevronDown } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const services = [
  {
    icon: BookOpen,
    title: { ne: "समाचार र सार्वजनिक साधन", en: "News and reader tools" },
    body: { ne: "पछिल्ला लेखहरू, विषयगत समाचार र नेपाली पात्रो एउटै ठाउँबाट हेर्नुहोस्।", en: "Explore recent coverage by topic and use the Nepali calendar and date converter." },
    href: "/news",
    action: { ne: "समाचार पढ्नुहोस्", en: "Browse news" },
  },
  {
    icon: Megaphone,
    title: { ne: "विज्ञापन र सहकार्य", en: "Advertising and partnerships" },
    body: { ne: "आफ्नो अभियान, लक्षित पाठक र चाहेको समयबारे हामीलाई बताउनुहोस्। उपलब्ध स्थान र ढाँचा सोध्न सक्नुहुन्छ।", en: "Tell us about your project, its audience, and timing. Ask about placement and format options for your campaign." },
    href: "/contact?topic=advertising",
    action: { ne: "विज्ञापनबारे सोध्नुहोस्", en: "Enquire about advertising" },
  },
  {
    icon: Mail,
    title: { ne: "सामग्री प्रयोगको अनुमति", en: "Content permissions" },
    body: { ne: "लेख वा तस्बिर प्रयोग गर्नुअघि सामग्रीको लिंक र प्रयोगको उद्देश्यसहित अनुमति माग्नुहोस्।", en: "To request permission to reuse an article or image, send its link and explain where you would like to use it." },
    href: "/contact?topic=permissions",
    action: { ne: "अनुमति माग्नुहोस्", en: "Request permission" },
  },
];

export function ServicesCards() {
  const { language } = useLanguage();
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {services.map(({ icon: Icon, title, body, href, action }) => (
        <article key={href} className="editorial-card flex flex-col items-start gap-4 p-5 sm:p-6">
          <span className="rounded-lg bg-surface-alt p-3 text-primary"><Icon size={22} aria-hidden="true" /></span>
          <h2 className="font-editorial text-xl font-bold leading-[1.5]">{title[language]}</h2>
          <p className="text-sm leading-7 text-muted">{body[language]}</p>
          <Link href={href} className="mt-auto inline-flex items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline">
            {action[language]} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </article>
      ))}
    </div>
  );
}

const questions = [
  {
    question: { ne: "विषयअनुसार समाचार कसरी खोज्ने?", en: "How do I find news by topic?" },
    answer: { ne: "समाचार पृष्ठमा विषय छान्नुहोस् वा नेपाली र अंग्रेजीमा शब्द लेखेर खोज्नुहोस्।", en: "Choose a category on the news page, or search for a term in Nepali or English." },
    href: "/news", action: { ne: "समाचार पृष्ठ", en: "Open News" },
  },
  {
    question: { ne: "समाचारमा त्रुटि भेटे के गर्ने?", en: "How can I report an error in a story?" },
    answer: { ne: "सम्पर्क फारममा सच्याउने विषय छान्नुहोस्। लेखको लिंक, सच्याउनुपर्ने विवरण र पुष्टि गर्ने स्रोत भए समावेश गर्नुहोस्।", en: "Choose Correction in the contact form. Include the article link, the detail in question, and a source we can check if you have one." },
    href: "/contact?topic=correction", action: { ne: "सच्याउन अनुरोध गर्नुहोस्", en: "Request a correction" },
  },
  {
    question: { ne: "समाचारको सुझाव कसरी पठाउने?", en: "How do I send a news tip?" },
    answer: { ne: "समाचार सुझाव छानेर के भयो, कहाँ र कहिले भयो भन्ने लेख्नुहोस्।", en: "Select News tip and tell us what happened, where it happened, and when." },
    href: "/contact?topic=tip", action: { ne: "सुझाव पठाउनुहोस्", en: "Send a tip" },
  },
  {
    question: { ne: "पत्रिका सदस्यता कसरी लिने?", en: "How can I sign up for the newsletter?" },
    answer: { ne: "तलको सदस्यता फारममा इमेल राख्नुहोस्। पत्रिका सुरु भएपछि अपडेट प्राप्त गर्न नाम दर्ता हुन्छ।", en: "Enter your email in the signup form below to register for updates when the newsletter starts." },
    href: "#newsletter", action: { ne: "सदस्यता फारम", en: "Go to newsletter signup" },
  },
  {
    question: { ne: "विज्ञापन वा सामग्री प्रयोगबारे कहाँ सोध्ने?", en: "Who handles advertising and reuse enquiries?" },
    answer: { ne: "सेवा पृष्ठबाट सम्बन्धित विषय छानेर हाम्रो सम्पर्क फारम प्रयोग गर्नुहोस्।", en: "The Services page explains what to include for an advertising or reuse enquiry." },
    href: "/services", action: { ne: "सेवा पृष्ठ", en: "View services" },
  },
];

export function ReaderFaq() {
  const { language } = useLanguage();
  return (
    <div className="mx-auto grid max-w-3xl gap-3">
      {questions.map(({ question, answer, action, href }) => (
        <details className="utility-panel group p-4 sm:p-5" key={href}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-foreground">
            {question[language]} <ChevronDown size={18} aria-hidden="true" className="shrink-0 group-open:rotate-180" />
          </summary>
          <p className="mt-3 text-sm leading-7 text-muted">{answer[language]}</p>
          <Link href={href} className="mt-2 inline-block text-sm font-semibold text-primary underline underline-offset-4">{action[language]}</Link>
        </details>
      ))}
    </div>
  );
}

export function NewsroomLinks({ lead = false }: { lead?: boolean }) {
  const { language } = useLanguage();
  const ne = language === "ne";
  const Heading = lead ? "h1" : "h2";
  return (
    <section className="newsroom-links" aria-labelledby="newsroom-links-title">
      <div className="min-w-0">
        <Heading id="newsroom-links-title" className="font-editorial text-2xl font-bold">
          {ne ? "समाचार पढ्नुहोस्, आफ्नो सुझाव दिनुहोस्" : "Read the news. Share what’s missing."}
        </Heading>
        <p className="mt-2 max-w-xl text-sm leading-7 text-muted">
          {ne ? "सबै लेख हेर्नुहोस्, समाचार सुझाव पठाउनुहोस् वा पत्रिकाका लागि नाम दर्ता गर्नुहोस्।" : "Browse our stories, send a news tip, or sign up for newsletter updates."}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/news" className="btn-primary">{ne ? "सबै लेख" : "Browse news"}</Link>
        <Link href="/contact?topic=tip" className="btn-secondary">{ne ? "सुझाव पठाउनुहोस्" : "Send a tip"}</Link>
        <Link href="#newsletter" className="btn-secondary">{ne ? "सदस्यता" : "Newsletter"}</Link>
      </div>
    </section>
  );
}

const feedback = [
  { label: { ne: "उदाहरण · दैनिक पाठक", en: "Example · Daily reader" }, quote: {
    ne: "विषय छानेर पढ्न मिल्दा बिहान आफूलाई चाहिने समाचार भेट्न सजिलो हुन्छ।",
    en: "I can pick a topic and find what I want to read before work.",
  } },
  { label: { ne: "उदाहरण · विद्यार्थी", en: "Example · Student" }, quote: {
    ne: "छोटो सारांश पढेर कुन लेख विस्तारमा पढ्ने भनेर छान्न सक्छु।",
    en: "The short summaries help me choose which articles to read in full.",
  } },
];

export function SampleReaderFeedback() {
  const { language } = useLanguage();
  const ne = language === "ne";
  return (
    <section aria-labelledby="reader-feedback-title" className="space-y-3">
      <h2 id="reader-feedback-title" className="font-editorial text-2xl font-bold">{ne ? "पाठक प्रतिक्रियाका नमुना" : "Sample reader feedback"}</h2>
      <p className="text-sm text-muted">{ne ? "यी प्रतिक्रिया उदाहरणका लागि लेखिएका हुन्।" : "Illustrative testimonials for the demo."}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {feedback.map(({ label, quote }) => (
          <figure key={label.en} className="editorial-card space-y-3 p-5 sm:p-6">
            <Quote size={24} className="text-primary" aria-hidden="true" />
            <blockquote className="text-base leading-8">{quote[language]}</blockquote>
            <figcaption className="text-sm font-semibold text-muted">{label[language]}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
