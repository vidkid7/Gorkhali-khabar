/* @vitest-environment node */
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ create: vi.fn(), limit: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { contactMessage: { create: db.create } } }));
vi.mock("@/lib/security", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/security")>(),
  checkRateLimit: db.limit,
}));

import { POST } from "@/app/api/v1/contact/route";

const message = {
  name: " Asha Test ",
  email: "QA@example.test",
  topic: "correction",
  message: "The sample label needs an update.",
};

function submit(body: string, contentType = "application/json") {
  return POST(new Request("http://localhost/api/v1/contact", {
    method: "POST",
    headers: { "Content-Type": contentType },
    body,
  }));
}

describe("public contact form", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.limit.mockReturnValue({ allowed: true });
    db.create.mockResolvedValue({ id: "message-1" });
  });

  it("normalises and stores a message without echoing personal information", async () => {
    const response = await submit(JSON.stringify(message));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ success: true });
    expect(db.create).toHaveBeenCalledWith({ data: {
      ...message,
      name: "Asha Test",
      email: "qa@example.test",
    } });
  });

  it("rejects unknown topics, malformed email addresses, and malformed JSON", async () => {
    const invalid = await submit(JSON.stringify({ ...message, email: "wrong", topic: "unknown" }));
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).errors).toHaveProperty("email");
    expect((await submit("{")).status).toBe(400);
    expect(db.create).not.toHaveBeenCalled();
  });

  it("rejects large bodies and rate limits repeated submissions", async () => {
    expect((await submit(JSON.stringify({ ...message, message: "व".repeat(6000) }))).status).toBe(413);
    db.limit.mockReturnValueOnce({ allowed: false, retryAfter: 45 });
    const limited = await submit(JSON.stringify(message));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("45");
    expect(db.create).not.toHaveBeenCalled();
  });

  it("ignores the spam field and reports storage failures", async () => {
    expect((await submit(JSON.stringify({ ...message, website: "automated" }))).status).toBe(201);
    expect(db.create).not.toHaveBeenCalled();
    db.create.mockRejectedValueOnce(new Error("Database offline"));
    expect((await submit(JSON.stringify(message))).status).toBe(503);
  });
});
