import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GoldSilverPage from "@/app/patro/gold-silver/page";
import RashifalPage from "@/app/patro/rashifal/page";
import ForexPage from "@/app/patro/forex/page";
import FinancePage from "@/app/finance/page";

vi.mock("@/components/layout/Header", () => ({ Header: () => <header /> }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => <footer /> }));
vi.mock("@/components/patro/PatroTabs", () => ({ PatroTabs: () => <nav /> }));
vi.mock("@/components/ui/PublicPageHeader", () => ({
  PublicPageHeader: ({ title, countLabel }: { title: string; countLabel?: string }) => (
    <>
      <h1>{title}</h1>
      {countLabel && <p>{countLabel}</p>}
    </>
  ),
}));
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ language: "en" }) }));

afterEach(() => vi.unstubAllGlobals());

describe("public finance empty states", () => {
  it("shows unavailable financial data and reloads rates and prices on retry", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 404, ok: false, json: async () => ({ success: false }) })
      .mockResolvedValueOnce({ status: 404, ok: false, json: async () => ({ success: false }) })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({ success: true, data: [{ code: "USD", name: "US Dollar", name_ne: "अमेरिकी डलर", buy: 130.25, sell: 131.5, unit: 1 }] }),
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          success: true,
          data: {
            gold: { tola_24k: 30000, tola_22k: 27500, gram_24k: 2572.0 },
            silver: { tola: 400, gram: 34.3 },
            date: "2026-12-08",
            source: "Demo source",
          },
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<FinancePage />);

    expect(await screen.findByText("No exchange rates have been published yet.")).toBeInTheDocument();
    expect(screen.getByText("No gold and silver rates have been published yet.")).toBeInTheDocument();
    expect(screen.queryByText(/Last updated/)).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Try again" })[0]);

    expect(await screen.findByText("Gold Rate")).toBeInTheDocument();
    expect(screen.getByText("USD")).toBeInTheDocument();
    expect(screen.getByText(/Last updated/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("shows missing exchange rates and retries to load published rates", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        status: 404,
        ok: false,
        json: async () => ({ success: false, error: "No forex data" }),
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          success: true,
          data: [{ code: "USD", name: "US Dollar", name_ne: "अमेरिकी डलर", buy: 130.25, sell: 131.5, unit: 1 }],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<ForexPage />);

    expect(await screen.findByText("No exchange rates have been published yet.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("USD")).toBeInTheDocument();
    expect(screen.getByText("130.25")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows missing prices and retries to load published prices", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        status: 404,
        ok: false,
        json: async () => ({ success: false, error: "No data available" }),
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          success: true,
          data: {
            gold: { tola_24k: 30000, tola_22k: 27500, gram_24k: 2572.0 },
            silver: { tola: 400, gram: 34.3 },
            date: "2026-12-08",
            source: "Demo source",
          },
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<GoldSilverPage />);

    expect(await screen.findByText("No gold and silver rates have been published yet.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(screen.getByText("Fine Gold (per tola)")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows a missing horoscope state and restores sign selection after retry", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        status: 404,
        ok: false,
        json: async () => ({ success: false, error: "No rashifal data" }),
      })
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          success: true,
          data: [{
            sign: "mesh",
            sign_ne: "मेष",
            prediction: "आजको सुझाव",
            prediction_en: "A focused day",
            rating: 4,
          }],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<RashifalPage />);

    expect(await screen.findByText("No horoscope has been published for today.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    fireEvent.click(await screen.findByRole("button", { name: "mesh" }));

    expect(screen.getByText("A focused day")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
