"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const signs = [
  ["मेष", "Aries"], ["वृष", "Taurus"], ["मिथुन", "Gemini"], ["कर्कट", "Cancer"],
  ["सिंह", "Leo"], ["कन्या", "Virgo"], ["तुला", "Libra"], ["वृश्चिक", "Scorpio"],
  ["धनु", "Sagittarius"], ["मकर", "Capricorn"], ["कुम्भ", "Aquarius"], ["मीन", "Pisces"],
] as const;

export function RashifalStrip() {
  const { language } = useLanguage();

  return (
    <section className="rashifal-strip" aria-labelledby="rashifal-strip-title">
      <div className="rashifal-strip__heading">
        <span className="rashifal-strip__icon"><Sparkles aria-hidden="true" /></span>
        <h2 id="rashifal-strip-title">{language === "ne" ? "आजको राशिफल" : "Today’s horoscope"}</h2>
        <Link href="/rashifal">
          {language === "ne" ? "सबै हेर्नुहोस्" : "See all"}
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>
      <ul className="rashifal-strip__list">
        {signs.map(([ne, en]) => (
          <li key={ne}>
            <Link href="/rashifal" aria-label={`${ne} — ${language === "ne" ? "आजको राशिफल" : "today’s horoscope"}`}>
              <span aria-hidden="true">{zodiacGlyphs[ne]}</span>
              {language === "ne" ? ne : en}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const zodiacGlyphs: Record<string, string> = {
  "मेष": "♈", "वृष": "♉", "मिथुन": "♊", "कर्कट": "♋", "सिंह": "♌", "कन्या": "♍",
  "तुला": "♎", "वृश्चिक": "♏", "धनु": "♐", "मकर": "♑", "कुम्भ": "♒", "मीन": "♓",
};
