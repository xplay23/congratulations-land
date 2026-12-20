"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  DEFAULT_PRICING_CONFIG,
  getServicePriceFromConfig,
  getStorybookPriceFromConfig,
} from "@/lib/pricing-defaults";
import type { Lang, PricingConfig, ServiceId } from "@/lib/types";
import { santaCopy } from "@/lib/video/santa-copy";

import type { CmsServiceItem, getSantaOffer } from "@/lib/cms-content";

type SantaOffer = Awaited<ReturnType<typeof getSantaOffer>>;

interface PricingContextValue {
  santa: (NonNullable<SantaOffer> & { price: number }) | null;
  pricing: PricingConfig;
  getStorybookPrice: (pageCount?: number) => number;
  getVideoPrice: () => number;
  getServicePrice: (
    serviceId: ServiceId,
    options?: { pageCount?: number; tierKey?: string }
  ) => number;
  refreshPricing: () => Promise<void>;
}

const PricingContext = createContext<PricingContextValue | null>(null);

export function PricingProvider({
  initialPricing,
  santaOffer,
  children,
}: {
  santaOffer?: SantaOffer;
  initialPricing?: PricingConfig;
  children: React.ReactNode;
}) {
  const [pricing, setPricing] = useState<PricingConfig>(
    initialPricing || DEFAULT_PRICING_CONFIG
  );

  const refreshPricing = useCallback(async () => {
    try {
      const res = await fetch("/api/config/pricing", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as PricingConfig;
      if (data?.services) {
        setPricing(data);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    void refreshPricing();
    const onFocus = () => void refreshPricing();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshPricing]);

  const getStorybookPrice = useCallback(
    (pageCount?: number) => getStorybookPriceFromConfig(pricing, pageCount),
    [pricing]
  );

  const getVideoPrice = useCallback(
    () => getServicePriceFromConfig(pricing, "video"),
    [pricing]
  );

  const getServicePrice = useCallback(
    (serviceId: ServiceId, options?: { pageCount?: number; tierKey?: string }) =>
      getServicePriceFromConfig(pricing, serviceId, options),
    [pricing]
  );

  return (
    <PricingContext.Provider
      value={{
        santa: santaOffer && pricing.services.video.enabled && !pricing.services.video.comingSoon
          ? { ...santaOffer, price: santaOffer.priceOverrideUah ?? getVideoPrice() }
          : null,
        pricing,
        getStorybookPrice,
        getVideoPrice,
        getServicePrice,
        refreshPricing,
      }}
    >
      {children}
    </PricingContext.Provider>
  );
}

export function usePricing() {
  const ctx = useContext(PricingContext);
  if (!ctx) {
    return {
      santa: null,
      pricing: DEFAULT_PRICING_CONFIG,
      getStorybookPrice: (pageCount?: number) =>
        getStorybookPriceFromConfig(DEFAULT_PRICING_CONFIG, pageCount),
      getVideoPrice: () => getServicePriceFromConfig(DEFAULT_PRICING_CONFIG, "video"),
      getServicePrice: (
        serviceId: ServiceId,
        options?: { pageCount?: number; tierKey?: string }
      ) => getServicePriceFromConfig(DEFAULT_PRICING_CONFIG, serviceId, options),
      refreshPricing: async () => {},
    };
  }
  return ctx;
}

type PricingItem = Pick<CmsServiceItem,
  "slug" | "serviceKey" | "label" | "title" | "coverImageUrl" | "shortDescription" | "ctaOrderUrl"
> & { priceUah: number; isOrderable: boolean };

// The CMS table and fallback page both list Santa separately, although checkout
// treats it as a variation of the Nicholas video.
export function usePricingItems(services: CmsServiceItem[], lang: Lang) {
  const { pricing, santa, getServicePrice } = usePricing();
  const items: PricingItem[] = [];
  for (const item of services) {
    const key = item.serviceKey;
    if (item.status === "hidden" || (key === "custom" && item.basePriceUah <= 0)) continue;
    const config = key === "custom" ? undefined : pricing.services[key];
    const isOrderable = Boolean(item.ctaOrderUrl && item.status === "active" &&
      (!config || (config.enabled && !config.comingSoon)));
    const priceUah = key === "custom" ? item.basePriceUah
      : getServicePrice(key, key === "storybook" ? { pageCount: 6 } : undefined);
    items.push({ ...item, priceUah, isOrderable });

    if (item.slug === "svyatyj-mykolaj" && isOrderable && santa) {
      const copy = santaCopy[lang];
      items.push({
        slug: "santa",
        serviceKey: "video",
        label: copy.label,
        title: copy.label,
        shortDescription: copy.intro,
        coverImageUrl: santa.posterUrl,
        ctaOrderUrl: "/create/video?variation=santa-letter",
        priceUah: santa.price,
        isOrderable: true,
      });
    }
  }
  return items;
}
