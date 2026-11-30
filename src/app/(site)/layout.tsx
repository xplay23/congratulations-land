import "../globals.css";
import { LanguageProvider } from "@/components/LanguageContext";
import { PricingProvider } from "@/components/PricingContext";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CookieConsent } from "@/components/CookieConsent";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { AiAssistantDrawer } from "@/components/AiAssistantDrawer";
import { getPricingConfig } from "@/lib/settings";
import { getServerLocale, makeHomeMetadata } from "@/lib/page-helpers";
import { getCmsSiteShell } from "@/lib/cms-content";
import { getAssistantSettings } from "@/lib/assistant";
import { getAnalyticsSettings } from "@/lib/integration-settings";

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
  const [initialPricing, shell, assistantSettings, analytics] = await Promise.all([
    getPricingConfig(),
    getCmsSiteShell(locale),
    getAssistantSettings(locale),
    getAnalyticsSettings(),
  ]);

  return (
    <html lang={locale}>
      <body className="antialiased flex min-h-screen flex-col">
        <LanguageProvider initialLang={locale}>
          <PricingProvider initialPricing={initialPricing}>
            <SiteHeader shell={shell} />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
              {children}
            </main>
            <SiteFooter shell={shell} />
            <CookieConsent />
            <GoogleAnalytics {...analytics} />
            {assistantSettings.enabled && (
              <AiAssistantDrawer greeting={assistantSettings.greeting} supportUrl={assistantSettings.supportUrl} />
            )}
          </PricingProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
