"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useLanguage, toNepaliDigits } from "@/contexts/LanguageContext";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { publicArticlePath } from "@/lib/public-articles";
import { BS_MONTHS_NE, BS_MONTHS_EN, DAYS_NE, DAYS_EN } from "@/lib/nepali-date";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

type Story = {
  id: string;
  short_id: number;
  slug: string;
  title: string;
  title_en: string | null;
  featured_image: string | null;
  comments?: number;
};

export function SidebarListClient({ read, commented, calendar }: {
  read: Story[];
  commented: Story[];
  calendar: { year: number; month: number; day: number; first: number; days: number };
}) {
  const ne = useLanguage().language === "ne";
  const { config } = useSiteConfig();
  const number = (n: number) => ne ? toNepaliDigits(n) : String(n);
  const { year, month, day, first, days } = calendar;

  function list(title: string, stories: Story[]) {
    if (stories.length < 3) return null;
    return (
      <section aria-label={title}>
        <h2 className="flex items-center gap-3 text-xl font-bold leading-relaxed text-primary after:h-px after:flex-1 after:bg-border">
          {title}
        </h2>
        <ol className="divide-y divide-border">
          {stories.map((story, index) => {
            const headline = (!ne && story.title_en) || story.title;
            const image = story.featured_image;
            const hasPhoto = image && !image.includes("placeholder-news") && !image.includes("picsum.photos");
            return (
              <li key={story.id}>
                <Link href={publicArticlePath(story.slug, story.short_id)}
                  aria-label={story.comments === undefined ? headline : `${headline}, ${number(story.comments)} ${ne ? "टिप्पणी" : "comments"}`}
                  className="flex items-start gap-3 rounded-sm py-3.5 text-base font-bold leading-[1.55] transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
                  {story.comments !== undefined ? (
                    <span className="relative mt-1 grid h-8 min-w-10 shrink-0 place-items-center rounded-md bg-[#07579b] px-2 text-sm text-white after:absolute after:-bottom-1 after:left-1 after:border-[5px] after:border-transparent after:border-l-[#07579b]">
                      {number(story.comments)}
                    </span>
                  ) : hasPhoto ? (
                    <span className="relative mt-1 aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-md">
                      <ImageWithFallback src={image} alt="" fill sizes="80px" className="object-cover" />
                    </span>
                  ) : (
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-alt text-xl font-bold text-primary">{number(index + 1)}</span>
                  )}
                  <span className="min-w-0 [overflow-wrap:anywhere]">{headline}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-lg gap-6">
      {list(ne ? "धेरै पढिएका" : "Most read", read)}
      <Link href="/patro" className="mx-auto w-full max-w-sm overflow-hidden rounded-xl border border-border bg-surface focus-visible:outline-2 focus-visible:outline-primary">
        <span className="flex items-center justify-between bg-[#07579b] px-4 py-2.5 font-bold text-white">
          {(ne ? BS_MONTHS_NE : BS_MONTHS_EN)[month - 1]} {number(year)}
          <span className="flex items-center gap-1 text-sm">{ne ? "पात्रो" : "Calendar"} <ArrowUpRight size={16} /></span>
        </span>
        <span aria-hidden="true" className="grid grid-cols-7 gap-y-1 p-2 text-center text-sm tabular-nums leading-7">
          {(ne ? DAYS_NE : DAYS_EN).map(d => <span key={d} className="text-xs font-bold leading-7 text-muted">{d}</span>)}
          {Array.from({ length: days }, (_, i) => (
            <span key={i} style={i === 0 ? { gridColumnStart: first + 1 } : undefined}
              className={i + 1 === day ? "rounded-md bg-[#07579b] font-bold text-white" : (first + i) % 7 === 6 ? "text-accent" : ""}>
              {number(i + 1)}
            </span>
          ))}
        </span>
      </Link>
      {config.features_comments && list(ne ? "धेरै कमेन्ट गरिएका" : "Most commented", commented)}
    </div>
  );
}
