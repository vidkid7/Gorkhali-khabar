import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export type PublicPageHeaderProps = {
  title: string;
  eyebrow?: string;
  description?: string | null;
  countLabel?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  actions?: ReactNode;
  accentColor?: string;
};

export function PublicPageHeader({
  title,
  eyebrow,
  description,
  countLabel,
  breadcrumbs,
  actions,
  accentColor = "var(--primary)",
}: PublicPageHeaderProps) {
  return (
    <header className="public-page-header" style={{ "--page-accent": accentColor } as CSSProperties}>
      {breadcrumbs?.length ? (
        <nav aria-label="Breadcrumb" className="page-breadcrumbs">
          <ol className="flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((breadcrumb, index) => (
              <li key={`${breadcrumb.label}-${index}`} className="flex items-center gap-1.5">
                {index > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                {breadcrumb.href ? <Link href={breadcrumb.href} className="hover:text-primary">{breadcrumb.label}</Link> : <span aria-current={index === breadcrumbs.length - 1 ? "page" : undefined} className="font-medium text-foreground">{breadcrumb.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <div className="page-heading-row">
        <div className="page-heading-copy">
          {eyebrow ? <p className="editorial-kicker mb-2" style={{ color: "var(--page-accent)" }}>{eyebrow}</p> : null}
          <h1 className="page-title">{title}</h1>
          {description ? <p className="page-description">{description}</p> : null}
          {countLabel ? <p className="page-count">{countLabel}</p> : null}
        </div>
        {actions ? <div className="page-actions">{actions}</div> : null}
      </div>
    </header>
  );
}
