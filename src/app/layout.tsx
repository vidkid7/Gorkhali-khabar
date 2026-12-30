import type { Metadata, Viewport } from "next";
import { Mukta, Anek_Devanagari, DM_Sans, Newsreader } from "next/font/google";
import "./globals.css";
import "./editorial.css";
import { Providers } from "@/components/layout/Providers";
import { isDemoMode } from "@/lib/demo-mode";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { RouteTransition } from "@/components/layout/RouteTransition";

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const anek = Anek_Devanagari({
  variable: "--font-navigation",
  subsets: ["devanagari", "latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "गोर्खाली खबर - सत्य, सन्तुलित र समयमै",
    template: "%s | गोर्खाली खबर",
  },
  description: "नेपालको विश्वसनीय अनलाइन समाचार पोर्टल — ताजा समाचार, राजनीति, खेलकुद, व्यापार, मनोरञ्जन",
  keywords: ["news", "nepal", "nepali news", "समाचार", "नेपाल", "ताजा समाचार", "gorkhali khabar"],
  authors: [{ name: "Gorkhali Khabar" }],
  publisher: "Gorkhali Khabar",
  creator: "Gorkhali Khabar",
  openGraph: {
    type: "website",
    locale: "ne_NP",
    siteName: "Gorkhali Khabar",
    title: "गोर्खाली खबर - सत्य, सन्तुलित र समयमै",
    description: "नेपालको विश्वसनीय अनलाइन समाचार पोर्टल",
  },
  twitter: {
    card: "summary_large_image",
    title: "गोर्खाली खबर - सत्य, सन्तुलित र समयमै",
    description: "नेपालको विश्वसनीय अनलाइन समाचार पोर्टल",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  colorScheme: "light dark",
};

// FOUC prevention script - runs before React hydration
const themeScript = `
  (function() {
    var firstEntry = !document.referrer || new URL(document.referrer).origin !== location.origin;
    try {
      firstEntry = firstEntry && !sessionStorage.getItem('gk-entered');
      sessionStorage.setItem('gk-entered', '1');
    } catch(e) {}
    if (firstEntry && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.dataset.entering = "";
      document.addEventListener("animationend", function finish(event) {
        if (event.animationName !== "gk-reveal") return;
        delete document.documentElement.dataset.entering;
        document.removeEventListener("animationend", finish);
      });
    }
    try {
      var theme = localStorage.getItem('theme');
      if (theme !== 'light' && theme !== 'dark') theme = 'light';
      document.documentElement.dataset.theme = theme;
    } catch(e) {}
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ne"
      data-scroll-behavior="smooth"
      className={`${mukta.variable} ${anek.variable} ${dmSans.variable} ${newsreader.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#07579B" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="alternate" type="application/rss+xml" title="RSS Feed" href="/rss.xml" />
      </head>
      <body className="min-h-full flex flex-col">
        <Providers>
          <LoadingScreen />
          <RouteTransition />
          {isDemoMode(process.env.DEMO_MODE) && (
            <div className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-950" role="note">
              नमुना सामग्री · Demo content
            </div>
          )}
          {children}
        </Providers>
      </body>
    </html>
  );
}
