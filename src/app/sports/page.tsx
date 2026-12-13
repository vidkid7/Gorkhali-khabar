"use client";

import { useState, useEffect, useRef } from "react";
import { Calendar, CheckCircle2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MatchCard } from "@/components/sports/MatchCard";
import { TournamentTabs } from "@/components/sports/TournamentTabs";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { EditorialEmptyState } from "@/components/ui/EditorialEmptyState";

interface Tournament {
  id: string;
  name: string;
  slug: string;
  sport_type: string;
}

interface MatchData {
  id: string;
  home_team: { name: string; logo?: string | null };
  away_team: { name: string; logo?: string | null };
  home_score: number | null;
  away_score: number | null;
  status: "UPCOMING" | "LIVE" | "COMPLETED" | "CANCELLED";
  match_date: string;
  venue?: string | null;
  tournament: { name: string };
}

export default function SportsPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [activeTournament, setActiveTournament] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUpdatingMatches, setIsUpdatingMatches] = useState(false);
  const [tournamentsLoading, setTournamentsLoading] = useState(true);
  const [tournamentError, setTournamentError] = useState<string | null>(null);
  const [matchesError, setMatchesError] = useState<string | null>(null);
  const [tournamentReload, setTournamentReload] = useState(0);
  const [matchesReload, setMatchesReload] = useState(0);
  const hasLoadedMatches = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setTournamentsLoading(true);
    setTournamentError(null);

    async function loadTournaments() {
      try {
        const response = await fetch("/api/v1/sports/tournaments?active=true", { signal: controller.signal });
        if (!response.ok) throw new Error(`प्रतियोगिता लोड भएन (${response.status})। फेरि प्रयास गर्नुहोस्।`);
        const json = await response.json();
        if (controller.signal.aborted) return;
        if (!json.success || !Array.isArray(json.data)) {
          throw new Error(json.error || "प्रतियोगिता लोड भएन। फेरि प्रयास गर्नुहोस्।");
        }
        setTournaments(json.data);
      } catch (cause) {
        if (controller.signal.aborted) return;
        setTournaments([]);
        setTournamentError(cause instanceof Error ? cause.message : "प्रतियोगिता लोड गर्दा त्रुटि भयो।");
      } finally {
        if (!controller.signal.aborted) setTournamentsLoading(false);
      }
    }

    void loadTournaments();
    return () => controller.abort();
  }, [tournamentReload]);

  useEffect(() => {
    const controller = new AbortController();
    const initialLoad = !hasLoadedMatches.current;
    if (initialLoad) setLoading(true);
    else setIsUpdatingMatches(true);
    setMatchesError(null);
    const url = activeTournament
      ? `/api/v1/sports/matches?tournament_id=${activeTournament}&pageSize=50`
      : "/api/v1/sports/matches?pageSize=50";

    async function loadMatches() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`खेलहरू लोड भएन (${response.status})। फेरि प्रयास गर्नुहोस्।`);
        const json = await response.json();
        if (controller.signal.aborted) return;
        if (!json.success || !Array.isArray(json.data?.data)) {
          throw new Error(json.error || "खेलहरू लोड भएनन्। फेरि प्रयास गर्नुहोस्।");
        }
        hasLoadedMatches.current = true;
        setMatches(json.data.data);
      } catch (cause) {
        if (controller.signal.aborted) return;
        setMatches([]);
        setMatchesError(cause instanceof Error ? cause.message : "खेलहरू लोड गर्दा त्रुटि भयो।");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setIsUpdatingMatches(false);
        }
      }
    }

    void loadMatches();
    return () => controller.abort();
  }, [activeTournament, matchesReload]);

  const liveMatches = matches.filter((m) => m.status === "LIVE");
  const upcomingMatches = matches.filter((m) => m.status === "UPCOMING");
  const completedMatches = matches.filter((m) => m.status === "COMPLETED");

  return (
    <>
      <Header />
      <main className="public-page-shell mx-auto max-w-6xl px-4 py-8 space-y-8">
        <PublicPageHeader title="खेलकुद" eyebrow="Sports" description="लाइभ स्कोर, आगामी खेल र पछिल्ला नतिजा एकै ठाउँमा।" breadcrumbs={[{ label: "गृहपृष्ठ", href: "/" }, { label: "खेलकुद" }]} />

        {tournamentsLoading ? (
          <p className="py-3 text-sm" style={{ color: "var(--muted)" }} aria-live="polite">प्रतियोगिता लोड हुँदैछ...</p>
        ) : tournamentError ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800" role="alert">
            <span>{tournamentError}</span>
            <button type="button" className="underline" onClick={() => setTournamentReload((n) => n + 1)}>फेरि प्रयास गर्नुहोस्</button>
          </div>
        ) : (
          <TournamentTabs
            tournaments={tournaments}
            activeId={activeTournament}
            onSelect={setActiveTournament}
          />
        )}

        {loading ? (
          <div className="text-center py-12" style={{ color: "var(--muted)" }}>
            लोड हुँदैछ...
          </div>
        ) : matchesError ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800" role="alert">
            <span>{matchesError}</span>
            <button type="button" className="underline" onClick={() => setMatchesReload((n) => n + 1)}>फेरि प्रयास गर्नुहोस्</button>
          </div>
        ) : (
          <>
            <div
              key={`${activeTournament ?? "all"}-${matches.length}-${matches[0]?.id ?? "empty"}`}
              className="tab-panel-enter space-y-8"
              aria-busy={isUpdatingMatches}
            >
            {isUpdatingMatches && matches.length > 0 && (
              <p className="text-xs font-medium text-muted" role="status">खेल सूची अद्यावधिक हुँदैछ…</p>
            )}
            {/* Live Matches */}
            {liveMatches.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: "var(--foreground)", fontFamily: "var(--font-nepali-serif)" }}>
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  लाइभ खेलहरू
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {liveMatches.map((m) => (
                    <MatchCard
                      key={m.id}
                      id={m.id}
                      homeTeam={m.home_team}
                      awayTeam={m.away_team}
                      homeScore={m.home_score}
                      awayScore={m.away_score}
                      status={m.status}
                      matchDate={m.match_date}
                      venue={m.venue}
                      tournament={m.tournament}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Upcoming Matches */}
            {upcomingMatches.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: "var(--foreground)", fontFamily: "var(--font-nepali-serif)" }}>
                  <Calendar className="h-5 w-5" />
                  आगामी खेलहरू
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {upcomingMatches.map((m) => (
                    <MatchCard
                      key={m.id}
                      id={m.id}
                      homeTeam={m.home_team}
                      awayTeam={m.away_team}
                      homeScore={m.home_score}
                      awayScore={m.away_score}
                      status={m.status}
                      matchDate={m.match_date}
                      venue={m.venue}
                      tournament={m.tournament}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Completed Matches */}
            {completedMatches.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: "var(--foreground)", fontFamily: "var(--font-nepali-serif)" }}>
                  <CheckCircle2 className="h-5 w-5" />
                  सकिएका खेलहरू
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {completedMatches.map((m) => (
                    <MatchCard
                      key={m.id}
                      id={m.id}
                      homeTeam={m.home_team}
                      awayTeam={m.away_team}
                      homeScore={m.home_score}
                      awayScore={m.away_score}
                      status={m.status}
                      matchDate={m.match_date}
                      venue={m.venue}
                      tournament={m.tournament}
                    />
                  ))}
                </div>
              </section>
            )}

            {matches.length === 0 && (
              <EditorialEmptyState title="कुनै खेल भेटिएन" description="यस प्रतियोगिताका लागि खेल विवरण उपलब्ध छैन।" action={{ label: "गृहपृष्ठमा फर्कनुहोस्", href: "/" }} />
            )}
            </div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
