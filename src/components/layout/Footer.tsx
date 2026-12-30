"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Rss, Send } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAppAuth } from "@/contexts/AuthContext";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { canonicalUrl } from "@/lib/seo";
import { adminPath } from "@/lib/admin-path";
import { BrandWordmark } from "@/components/layout/BrandWordmark";
import {
  getPublicNavItems,
  READER_NAV_ITEMS,
  type PublicNavItem,
} from "@/components/layout/navigation-data";
import { ManagedContent } from "@/components/public/ManagedContent";
import { AdSlot } from "@/components/ads/AdSlot";

const FOOTER_SECTIONS = {
  news: [
    { key: "samachar", href: "/categories/samachar" },
    { key: "rajniti", href: "/categories/rajniti" },
    { key: "bichar", href: "/categories/bichar" },
    { key: "antarvaarta", href: "/categories/antarvaarta" },
    { key: "antarrashtriya", href: "/categories/antarrashtriya" },
  ],
  business: [
    { key: "arthatantra", href: "/categories/arthatantra" },
    { key: "prabidhi", href: "/categories/prabidhi" },
    { key: "finance", href: "/finance" },
  ],
  lifestyle: [
    { key: "feature", href: "/categories/feature" },
    { key: "entertainment", href: "/categories/manoranjan" },
    { key: "sahitya", href: "/categories/sahitya" },
    { key: "khelkud", href: "/categories/khelkud" },
  ],
  special: [
    { key: "coverStory", href: "/categories/cover-story" },
    { key: "video", href: "/categories/video" },
    { key: "photoGallery", href: "/galleries" },
    { key: "patro", href: "/patro" },
    { key: "horoscope", href: "/rashifal" },
  ],
} as const;

const FACEBOOK_ICON = (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);
const X_ICON = (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932zM17.61 20.644h2.039L6.486 3.24H4.298z" />
  </svg>
);
const YOUTUBE_ICON = (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12z" />
  </svg>
);
const INSTAGRAM_ICON = (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
  </svg>
);
const TIKTOK_ICON = (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
  </svg>
);

const SOCIAL_LINKS: Array<{
  key: "social_facebook" | "social_twitter" | "social_youtube" | "social_instagram" | "social_tiktok";
  label: string;
  icon: ReactNode;
}> = [
  { key: "social_facebook", label: "Facebook", icon: FACEBOOK_ICON },
  { key: "social_twitter", label: "X (Twitter)", icon: X_ICON },
  { key: "social_youtube", label: "YouTube", icon: YOUTUBE_ICON },
  { key: "social_instagram", label: "Instagram", icon: INSTAGRAM_ICON },
  { key: "social_tiktok", label: "TikTok", icon: TIKTOK_ICON },
];

export function Footer() {
  const { language, t } = useLanguage();
  const { data: session } = useAppAuth();
  const { config } = useSiteConfig();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [footerMenus, setFooterMenus] = useState<PublicNavItem[]>([]);

  const isNe = language === "ne";
  const canManage = Boolean(session?.user?.role && ["ADMIN", "EDITOR", "AUTHOR"].includes(session.user.role));
  const siteName = isNe ? config.site_name.ne : config.site_name.en;
  const tagline = isNe ? config.site_tagline.ne : config.site_tagline.en;
  const address = isNe ? config.contact_address.ne : config.contact_address.en;
  const copyrightRaw = isNe ? config.copyright_text.ne : config.copyright_text.en;
  const copyright = copyrightRaw.replace(
    "{year}",
    new Date().getFullYear().toString(),
  );
  const sectionTitle = (ne: string, en: string) => (isNe ? ne : en);

  const profiles = SOCIAL_LINKS.flatMap(({ key, label, icon }) => {
    const href = config[key]?.trim();
    return href && /^https?:\/\//i.test(href) ? [{ href, label, icon }] : [];
  });
  const home = encodeURIComponent(canonicalUrl("/"));
  const socials = profiles.length ? profiles : [
    { label: sectionTitle("Facebook मा सेयर", "Share on Facebook"), icon: FACEBOOK_ICON, href: `https://www.facebook.com/sharer/sharer.php?u=${home}` },
    { label: sectionTitle("X मा सेयर", "Share on X"), icon: X_ICON, href: `https://x.com/intent/post?url=${home}` },
  ];
  const topics = [...FOOTER_SECTIONS.news, ...FOOTER_SECTIONS.business, ...FOOTER_SECTIONS.lifestyle];
  const builtIn = new Set([...topics, ...FOOTER_SECTIONS.special, ...READER_NAV_ITEMS].map(item => item.href));
  const readerLinks = [
    ...READER_NAV_ITEMS.filter(item => item.href !== "/contact"),
    ...footerMenus.filter(item => !builtIn.has(item.href) && !item.href.startsWith("/page/demo-")),
  ];

  useEffect(() => {
    let active = true;

    getPublicNavItems(undefined, "footer")
      .then((items) => {
        if (active && items.length) setFooterMenus(items);
      })
      .catch(() => {
        // Keep the bundled links available if the API is temporarily unavailable.
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    setStatus("submitting");
    setMessage("");

    try {
      const res = await fetch("/api/v1/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, language }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Subscribe failed");
      }

      setStatus("success");
      setEmail("");
      setMessage(isNe ? "सदस्यता सुरक्षित भयो।" : "Subscription saved.");
    } catch {
      setStatus("error");
      setMessage(
        isNe
          ? "अहिले सदस्यता लिन सकिएन।"
          : "Could not subscribe right now.",
      );
    }
  }

  return (
    <>
      <ManagedContent placement="after" />
      <div className="site-container empty:hidden">
        <AdSlot position="FOOTER" className="mx-auto max-w-[728px]" compactLabel />
      </div>
      <footer className="site-footer mt-2 bg-footer-bg text-footer-text">
        <div className="site-container">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-footer-border py-4">
            <Link href="/" aria-label={siteName} className="inline-flex max-w-full rounded-md bg-white px-3 py-2">
              <BrandWordmark className="!w-[18.35rem] sm:!w-[20.4rem]" />
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <span className="me-1 font-medium">{profiles.length ? sectionTitle("हामीसँग जोडिनुहोस्", "Follow us") : sectionTitle("साइट सेयर गर्नुहोस्", "Share this site")}</span>
              {socials.map(({ href, label, icon }) => (
                <a key={label} className="footer-icon" href={href} aria-label={label} title={label} target="_blank" rel="noopener noreferrer">{icon}</a>
              ))}
              <a className="footer-icon" href="/rss.xml" aria-label="RSS Feed" title="RSS Feed"><Rss size={17} /></a>
            </div>
          </div>

          <div className="site-footer__main bg-footer-bg">
            <section className="footer-info">
              <h2>{siteName}</h2>
              {tagline && <p>{tagline}</p>}
              {config.registration_number && <p>{sectionTitle("दर्ता नं.", "Registration no.")} {config.registration_number}</p>}
              {config.editor_name && <p>{sectionTitle("सम्पादक", "Editor")} — {config.editor_name}</p>}
              <address className="not-italic">
                {address && <p>{address}</p>}
                {config.contact_phone && <a href={`tel:${config.contact_phone.replace(/[^+\d]/g, "")}`}>{config.contact_phone}</a>}
                {config.contact_email && <a href={`mailto:${config.contact_email}`}>{config.contact_email}</a>}
              </address>
              <div className="flex flex-wrap gap-x-4 min-[44rem]:block">
                <Link href="/about">{t("footer.about")}</Link>
                <Link href="/contact">{sectionTitle("सम्पर्क", "Contact")}</Link>
                <Link href="/contact?topic=advertising" className="font-bold">{sectionTitle("विज्ञापन", "Advertising")} <ArrowUpRight size={15} aria-hidden="true" /></Link>
              </div>
            </section>

            <nav className="footer-topics" aria-label={sectionTitle("समाचारका विषय", "News topics")}>
              <h2>{sectionTitle("समाचार", "News")}</h2>
              <button type="button" aria-expanded={expanded} aria-controls="footer-topics" onClick={() => setExpanded(!expanded)}>
                {sectionTitle("समाचारका विषय", "News topics")} <ChevronDown size={18} aria-hidden="true" />
              </button>
              <ul id="footer-topics">
                {topics.map(item => (
                  <li key={item.href}><Link href={item.href}>{t(`nav.${item.key}`)}</Link></li>
                ))}
              </ul>
            </nav>

            <nav aria-label={sectionTitle("विशेष", "Special")}>
              <h2>{sectionTitle("विशेष", "Special")}</h2>
              {FOOTER_SECTIONS.special.map(item => <Link key={item.key} href={item.href}>{t(`nav.${item.key}`)}</Link>)}
            </nav>

            <nav aria-label={sectionTitle("पाठक सेवा", "Reader services")}>
              <h2>{sectionTitle("पाठक सेवा", "Reader services")}</h2>
              {readerLinks.map(item => (
                <Link key={item.href} href={item.href}>{(!isNe && item.label_en) || item.label || t(`nav.${item.key}`)}</Link>
              ))}
              {canManage && <Link href={adminPath()}>{sectionTitle("एडमिन प्यानल", "Admin panel")}</Link>}
            </nav>

            <section id="newsletter" className="site-footer__newsletter scroll-mt-24 bg-footer-bg" aria-label={sectionTitle("समाचार अलर्ट", "News alerts")}>
              <h2>{sectionTitle("न्यूजलेटर", "Newsletter")}</h2>
              <p id="footer-newsletter-hint">{sectionTitle("इमेल सेवा सुरु भएपछि समाचार पाउन दर्ता गर्नुहोस्।", "Sign up for updates when our newsletter launches.")}</p>
              <form onSubmit={handleSubscribe} className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] rounded-md bg-white p-1" aria-label={sectionTitle("न्यूजलेटर सदस्यता", "Newsletter subscription")}>
                <label className="sr-only" htmlFor="footer-newsletter-email">{sectionTitle("इमेल", "Email")}</label>
                <input id="footer-newsletter-email" type="email" autoComplete="email" value={email}
                  onChange={event => setEmail(event.target.value)} required aria-describedby="footer-newsletter-hint"
                  className="min-w-0 flex-1 rounded-sm px-2 text-base text-slate-900 placeholder:text-slate-600"
                  placeholder={sectionTitle("इमेल ठेगाना", "Email address")} />
                <button type="submit" disabled={status === "submitting"} className="grid size-10 shrink-0 place-items-center rounded bg-[#c81120] text-white hover:bg-[#a40814] disabled:opacity-70"
                  aria-label={status === "submitting" ? sectionTitle("सुरक्षित गर्दै", "Saving") : sectionTitle("सदस्यता लिनुहोस्", "Subscribe")}>
                  <Send size={18} aria-hidden="true" />
                </button>
              </form>
              <p role="status" className="font-semibold">{message}</p>
            </section>
          </div>
          <ManagedContent placement="footer" />
          <div className="grid items-center gap-3 border-t border-footer-border py-5 text-base leading-relaxed text-white md:grid-cols-2 lg:grid-cols-[1fr_1.45fr_auto]">
            <p lang="ne" className="text-xl font-bold leading-relaxed">गोर्खाली मिडिया एन.पी. प्रा. लि द्वारा सञ्चालित</p>
            <div lang="ne">
              <p>सूचना तथा प्रसारण विभागा दर्ता नं. : १९१६/०७६-७७</p>
              <p>प्रेस काउन्सिल सूचिकृत : १२७५/०७६-०७७</p>
              <p>कम्पनी रजिष्टार दर्ता नं.: १४१७१४/०७२-०७३</p>
            </div>
            <address lang="en" className="grid justify-items-start not-italic md:col-span-2 lg:col-span-1">
              <p>Koteshwor, Kathmandu</p>
              <a href="tel:014102603">01-4102603</a>
              <a href="mailto:gorkhalimedianp@gmail.com">gorkhalimedianp@gmail.com</a>
            </address>
          </div>
          <div className="site-footer__legal flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-footer-border py-4 text-[0.8125rem]">
            <p>{copyright}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-1">
              <Link href="/privacy-policy">{t("footer.privacyPolicy")}</Link>
              <Link href="/terms-of-service">{t("footer.termsOfService")}</Link>
              <Link href="/cookie-policy">{t("footer.cookiePolicy")}</Link>
            </div>
            <a href="https://aashatech.com/" className="inline-flex items-center gap-2" lang="en" target="_blank" rel="noopener noreferrer">
              Developed by AashaTech
              <Image src="/icons/aashatech-logo.png" alt="" width={106} height={52} className="h-auto w-24 rounded bg-white px-1" />
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
