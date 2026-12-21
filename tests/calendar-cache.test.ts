import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

const { findHolidays, findPanchang } = vi.hoisted(() => ({
  findHolidays: vi.fn(),
  findPanchang: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  default: {
    holiday: { findMany: findHolidays },
    panchangData: { findMany: findPanchang },
  },
}));

import { GET as getHolidays } from "@/app/api/v1/calendar/holidays/route";
import { GET as getPanchang } from "@/app/api/v1/calendar/panchang/route";

it("returns fresh holiday data for the same calendar URL after a deletion", async () => {
  const request = new NextRequest("http://localhost/api/v1/calendar/holidays?year=2082&month=1");
  const holiday = { id: "test-holiday", title: "Test holiday" };
  findHolidays.mockResolvedValueOnce([holiday]).mockResolvedValueOnce([]);

  const beforeDeletion = await getHolidays(request);
  expect(beforeDeletion.headers.get("cache-control")).toBe("no-store");
  expect(await beforeDeletion.json()).toEqual({ success: true, data: [holiday], count: 1 });

  const afterDeletion = await getHolidays(request);
  expect(await afterDeletion.json()).toEqual({ success: true, data: [], count: 0 });
  expect(findHolidays).toHaveBeenCalledTimes(2);
  expect(findHolidays).toHaveBeenLastCalledWith(expect.objectContaining({
    where: { bs_year: 2082, bs_month: 1 },
  }));
});

it("returns fresh Panchang data for the same filtered date after a deletion", async () => {
  const request = new NextRequest("http://localhost/api/v1/calendar/panchang?year=2082&month=1&day=2");
  const entry = { id: "test-panchang", tithi: "Test tithi" };
  findPanchang.mockResolvedValueOnce([entry]).mockResolvedValueOnce([]);

  const beforeDeletion = await getPanchang(request);
  expect(beforeDeletion.headers.get("cache-control")).toBe("no-store");
  expect(await beforeDeletion.json()).toEqual({ success: true, data: [entry], count: 1 });

  const afterDeletion = await getPanchang(request);
  expect(await afterDeletion.json()).toEqual({ success: true, data: [], count: 0 });
  expect(findPanchang).toHaveBeenCalledTimes(2);
  expect(findPanchang).toHaveBeenLastCalledWith(expect.objectContaining({
    where: { bs_year: 2082, bs_month: 1, bs_day: 2 },
  }));
});
