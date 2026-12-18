import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  tournamentFindUnique: vi.fn(),
  tournamentUpdate: vi.fn(),
  tournamentDelete: vi.fn(),
  tournamentCreate: vi.fn(),
  matchFindUnique: vi.fn(),
  matchUpdate: vi.fn(),
  matchDelete: vi.fn(),
  requireRole: vi.fn(),
  auditLog: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    tournament: { findUnique: mocks.tournamentFindUnique, update: mocks.tournamentUpdate, delete: mocks.tournamentDelete, create: mocks.tournamentCreate },
    match: { findUnique: mocks.matchFindUnique, update: mocks.matchUpdate, delete: mocks.matchDelete },
  },
}));
vi.mock("@/lib/auth-helpers", () => ({
  requireRole: mocks.requireRole,
  unauthorizedResponse: () => Response.json({ success: false }, { status: 401 }),
  forbiddenResponse: () => Response.json({ success: false }, { status: 403 }),
}));
vi.mock("@/lib/audit", () => ({ auditLog: mocks.auditLog }));

import { POST as createTournament } from "@/app/api/v1/sports/tournaments/route";
import { DELETE as deleteTournament, PUT as updateTournament } from "@/app/api/v1/sports/tournaments/[id]/route";
import { DELETE as deleteMatch, PUT as updateMatch } from "@/app/api/v1/sports/matches/[id]/route";

const admin = { error: null, session: { user: { id: "admin-test" } } };
const tournament = { id: "tournament-test", name: "Cup", slug: "cup", sport_type: "football", start_date: null, end_date: null };

function jsonRequest(url: string, method: string, body?: unknown) {
  return new NextRequest(url, {
    method,
    ...(body !== undefined ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
}

describe("sports admin write routes", () => {
  beforeEach(() => {
    mocks.requireRole.mockResolvedValue(admin);
    mocks.auditLog.mockResolvedValue(undefined);
  });

  afterEach(() => vi.clearAllMocks());

  it("validates tournament creation before writing", async () => {
    const response = await createTournament(jsonRequest("http://localhost/api/v1/sports/tournaments", "POST", {
      name: "Cup", slug: "Invalid Slug", sport_type: "football",
    }));
    expect(response.status).toBe(400);
    expect(mocks.tournamentCreate).not.toHaveBeenCalled();
  });

  it("updates a tournament and records an audit entry", async () => {
    mocks.tournamentFindUnique.mockResolvedValue(tournament);
    mocks.tournamentUpdate.mockResolvedValue({ ...tournament, name: "Updated Cup" });
    const response = await updateTournament(
      jsonRequest("http://localhost/api/v1/sports/tournaments/tournament-test", "PUT", { name: "Updated Cup" }),
      { params: Promise.resolve({ id: tournament.id }) },
    );
    expect(response.status).toBe(200);
    expect(mocks.tournamentUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: { id: tournament.id } }));
    expect(mocks.auditLog).toHaveBeenCalledWith(expect.objectContaining({ action: "UPDATE", entity: "Tournament", entityId: tournament.id }));
  });

  it("rejects end dates before the start date", async () => {
    mocks.tournamentFindUnique.mockResolvedValue(tournament);
    const response = await updateTournament(
      jsonRequest("http://localhost/api/v1/sports/tournaments/tournament-test", "PUT", {
        start_date: "2026-12-20T00:00:00.000Z", end_date: "2026-12-19T00:00:00.000Z",
      }),
      { params: Promise.resolve({ id: tournament.id }) },
    );
    expect(response.status).toBe(400);
    expect(mocks.tournamentUpdate).not.toHaveBeenCalled();
  });

  it("prevents deleting a tournament that still has matches", async () => {
    mocks.tournamentFindUnique.mockResolvedValue({ ...tournament, _count: { matches: 2 } });
    const response = await deleteTournament(
      jsonRequest("http://localhost/api/v1/sports/tournaments/tournament-test", "DELETE"),
      { params: Promise.resolve({ id: tournament.id }) },
    );
    expect(response.status).toBe(409);
    expect(mocks.tournamentDelete).not.toHaveBeenCalled();
  });

  it("deletes an unused tournament and records an audit entry", async () => {
    mocks.tournamentFindUnique.mockResolvedValue({ ...tournament, _count: { matches: 0 } });
    mocks.tournamentDelete.mockResolvedValue(tournament);
    const response = await deleteTournament(
      jsonRequest("http://localhost/api/v1/sports/tournaments/tournament-test", "DELETE"),
      { params: Promise.resolve({ id: tournament.id }) },
    );
    expect(response.status).toBe(200);
    expect(mocks.auditLog).toHaveBeenCalledWith(expect.objectContaining({ action: "DELETE", entity: "Tournament", entityId: tournament.id }));
  });

  it("requires admin role for tournament mutations", async () => {
    mocks.requireRole.mockResolvedValueOnce({ error: "unauthorized", session: null });
    const response = await updateTournament(
      jsonRequest("http://localhost/api/v1/sports/tournaments/tournament-test", "PUT", { name: "Updated Cup" }),
      { params: Promise.resolve({ id: tournament.id }) },
    );
    expect(response.status).toBe(401);
    expect(mocks.tournamentFindUnique).not.toHaveBeenCalled();
  });

  it("rejects invalid score updates", async () => {
    mocks.matchFindUnique.mockResolvedValue({ id: "match-test" });
    const response = await updateMatch(
      jsonRequest("http://localhost/api/v1/sports/matches/match-test", "PUT", { home_score: -1 }),
      { params: Promise.resolve({ id: "match-test" }) },
    );
    expect(response.status).toBe(400);
    expect(mocks.matchUpdate).not.toHaveBeenCalled();
  });

  it("deletes a match and records an audit entry", async () => {
    const match = { id: "match-test", tournament: { id: "t", name: "Cup" }, home_team: { id: "h", name: "Home" }, away_team: { id: "a", name: "Away" } };
    mocks.matchFindUnique.mockResolvedValue(match);
    mocks.matchDelete.mockResolvedValue(match);
    const response = await deleteMatch(
      jsonRequest("http://localhost/api/v1/sports/matches/match-test", "DELETE"),
      { params: Promise.resolve({ id: "match-test" }) },
    );
    expect(response.status).toBe(200);
    expect(mocks.auditLog).toHaveBeenCalledWith(expect.objectContaining({ action: "DELETE", entity: "Match", entityId: "match-test" }));
  });
});
