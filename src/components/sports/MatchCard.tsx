"use client";

import Image from "next/image";

interface MatchCardProps {
  id: string;
  homeTeam: { name: string; logo?: string | null };
  awayTeam: { name: string; logo?: string | null };
  homeScore: number | null;
  awayScore: number | null;
  status: "UPCOMING" | "LIVE" | "COMPLETED" | "CANCELLED";
  matchDate: string;
  venue?: string | null;
  tournament?: { name: string } | null;
}

const statusConfig = {
  LIVE: { label: "LIVE", bg: "#dc2626", textColor: "#fff", pulse: true },
  UPCOMING: { label: "UPCOMING", bg: "#2563eb", textColor: "#fff", pulse: false },
  COMPLETED: { label: "COMPLETED", bg: "#15803d", textColor: "#fff", pulse: false },
  CANCELLED: { label: "CANCELLED", bg: "#92400e", textColor: "#fff", pulse: false },
};

export function MatchCard({
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
  status,
  matchDate,
  venue,
  tournament,
}: MatchCardProps) {
  const cfg = statusConfig[status];
  const date = new Date(matchDate);

  return (
    <div
      className="utility-panel space-y-3 p-4"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
    >
      {/* Header: Tournament + Status */}
      <div className="flex items-center justify-between">
        {tournament && (
          <span className="text-xs font-medium" style={{ color: "var(--muted)" }}>
            {tournament.name}
          </span>
        )}
        <span
          className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-xs font-bold ${cfg.pulse ? "animate-pulse" : ""}`}
          style={{ background: cfg.bg, color: cfg.textColor }}
        >
          {cfg.pulse && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
          {cfg.label}
        </span>
      </div>

      {/* Teams + Scores */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 text-center">
          {homeTeam.logo && (
            <div className="w-10 h-10 mx-auto mb-1 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
              <Image src={homeTeam.logo} alt={homeTeam.name} width={40} height={40} unoptimized className="w-full h-full object-cover" />
            </div>
          )}
          <p className="text-sm font-semibold truncate" style={{ color: "var(--foreground)" }}>
            {homeTeam.name}
          </p>
        </div>

        <div className="flex items-center gap-2 px-3">
          <span className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
            {homeScore ?? "-"}
          </span>
          <span className="text-lg" style={{ color: "var(--muted)" }}>:</span>
          <span className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
            {awayScore ?? "-"}
          </span>
        </div>

        <div className="flex-1 text-center">
          {awayTeam.logo && (
            <div className="w-10 h-10 mx-auto mb-1 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
              <Image src={awayTeam.logo} alt={awayTeam.name} width={40} height={40} unoptimized className="w-full h-full object-cover" />
            </div>
          )}
          <p className="text-sm font-semibold truncate" style={{ color: "var(--foreground)" }}>
            {awayTeam.name}
          </p>
        </div>
      </div>

      {/* Footer: Date + Venue */}
      <div className="flex items-center justify-between gap-2 text-xs truncate" style={{ color: "var(--muted)" }}>
        <span suppressHydrationWarning>{date.toLocaleDateString("ne-NP")} {date.toLocaleTimeString("ne-NP", { hour: "2-digit", minute: "2-digit" })}</span>
        {venue && <span>{venue}</span>}
      </div>
    </div>
  );
}
