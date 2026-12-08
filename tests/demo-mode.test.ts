import { describe, expect, it } from "vitest";
import { isDemoDatabase, supabaseProjectRef } from "@/lib/demo-mode";

describe("demo database scope", () => {
  it("requires the exact demo schema", () => {
    expect(isDemoDatabase("postgresql://localhost/news?schema=gorkhali_demo")).toBe(true);
    expect(isDemoDatabase("postgresql://localhost/news?schema=public")).toBe(false);
    expect(isDemoDatabase("not-a-database-url")).toBe(false);
  });

  it("recognizes the same Supabase project on its direct and session URLs", () => {
    expect(supabaseProjectRef(new URL("postgresql://prisma@db.example123.supabase.co:5432/postgres"))).toBe("example123");
    expect(supabaseProjectRef(new URL("postgresql://prisma.example123@aws-0-us-east-1.pooler.supabase.com:5432/postgres"))).toBe("example123");
  });

  it("rejects transaction pooling and hosts outside Supabase", () => {
    expect(supabaseProjectRef(new URL("postgresql://prisma.example123@aws-0-us-east-1.pooler.supabase.com:6543/postgres"))).toBe("example123");
    expect(supabaseProjectRef(new URL("postgresql://prisma.example123@aws-0-us-east-1.pooler.supabase.com:6432/postgres"))).toBeNull();
    expect(supabaseProjectRef(new URL("postgresql://prisma@db.example123.supabase.co.example.com:5432/postgres"))).toBeNull();
  });
});
