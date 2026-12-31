import "../globals.css";
import { RecentVideos } from "@/components/VideoContinuity";
import { Nunito, Onest } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageContext";
import { PricingProvider } from "@/components/PricingContext";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CookieConsent } from "@/components/CookieConsent";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { AiAssistantDrawer } from "@/components/AiAssistantDrawer";
import { getPricingConfig } from "@/lib/settings";
import { getServerLocale, makeHomeMetadata } from "@/lib/page-helpers";
import { getCmsSiteShell, getSantaOffer } from "@/lib/cms-content";
import { getAssistantSettings } from "@/lib/assistant";
import { getAnalyticsSettings } from "@/lib/integration-settings";

const nunito = Nunito({
  subsets: ["cyrillic", "latin"],
  weight: ["700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

const onest = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-onest",
  display: "swap",
});

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return makeHomeMetadata();
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();
  const [initialPricing, shell, assistantSettings, analytics, santaOffer] = await Promise.all([
    getPricingConfig(),
    getCmsSiteShell(locale),
    getAssistantSettings(locale),
    getAnalyticsSettings(),
    getSantaOffer(locale),
  ]);

  return (
    <html lang={locale} className={`${nunito.variable} ${onest.variable}`}>
      <body className="flex min-h-screen flex-col antialiased">
        <LanguageProvider initialLang={locale}>
          <PricingProvider initialPricing={initialPricing} santaOffer={santaOffer}>
            <SiteHeader shell={shell} />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 pt-4 sm:px-6 sm:pb-8 sm:pt-5">
              <RecentVideos />
              {children}
            </main>
            <SiteFooter shell={shell} />
            <CookieConsent />
            <GoogleAnalytics {...analytics} />
            {assistantSettings.enabled && (
              <AiAssistantDrawer
                greeting={assistantSettings.greeting}
                supportUrl={assistantSettings.supportUrl}
              />
            )}
          </PricingProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
