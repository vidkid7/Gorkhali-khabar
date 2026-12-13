"use client";

import { useEffect, useState } from "react";
import { CloudSun, Wind } from "lucide-react";
import { useLanguage, toNepaliDigits } from "@/contexts/LanguageContext";

interface WeatherData {
  temp: number;
  desc: string;
}

export function WeatherWidget() {
  const { language } = useLanguage();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [aqi, setAqi] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const weatherRequest = fetch("https://wttr.in/Kathmandu?format=j1", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => {
        const current = data.current_condition?.[0];
        const temp = Number.parseInt(current?.temp_C, 10);
        if (Number.isFinite(temp)) {
          setWeather({ temp, desc: current.weatherDesc?.[0]?.value ?? "" });
        }
      });
    const airQualityRequest = fetch(
      "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=27.7172&longitude=85.3240&current=european_aqi&timezone=Asia%2FKathmandu",
      { signal: controller.signal },
    )
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => {
        const value = Number(data.current?.european_aqi);
        if (Number.isFinite(value)) setAqi(value);
      });

    Promise.allSettled([weatherRequest, airQualityRequest]).finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const digits = (value: number) => language === "ne" ? toNepaliDigits(value) : String(value);

  if (loading) {
    return (
      <div className="weather-chip weather-chip--compact" aria-label={language === "ne" ? "काठमाडौंको मौसम र वायु गुणस्तर लोड हुँदैछ" : "Loading Kathmandu weather and air quality"}>
        <CloudSun className="h-4 w-4" aria-hidden="true" />
        <span>काठमाडौं</span>
        <span className="weather-chip__loading" />
      </div>
    );
  }

  if (!weather && aqi === null) return null;

  return (
    <div className="weather-chip weather-chip--compact" aria-label={language === "ne" ? "काठमाडौंको मौसम र वायु गुणस्तर" : "Kathmandu weather and air quality"}>
      {weather && (
        <span className="weather-chip__value" title={weather.desc}>
          <CloudSun aria-hidden="true" />
          {digits(weather.temp)}°C
          <span className="weather-chip__city">काठमाडौं</span>
        </span>
      )}
      {aqi !== null && (
        <span className="weather-chip__value" title={language === "ne" ? "CAMS ENSEMBLE को पूर्वानुमान, Open-Meteo मार्फत" : "CAMS ENSEMBLE forecast via Open-Meteo"}>
          <Wind aria-hidden="true" />
          <span className="weather-chip__city">वायु</span>
          {digits(Math.round(aqi))}
        </span>
      )}
      <a className="weather-chip__source" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" aria-label="Open-Meteo and CAMS air quality data source">
        Open-Meteo
      </a>
    </div>
  );
}
