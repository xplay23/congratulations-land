import { notFound } from "next/navigation";
import { VideoServiceLanding, type VideoPresentation } from "@/components/NicholasServiceLanding";
import { getCmsServices, getSantaOffer } from "@/lib/cms-content";
import { getPricingConfig } from "@/lib/settings";
import { buildAlternates, getServerLocale } from "@/lib/page-helpers";
import { santaCopy } from "@/lib/video/santa-copy";
import { landingCopy } from "./content";

export async function generateMetadata() {
  const locale = await getServerLocale();
  return {
    title: landingCopy[locale].title,
    description: santaCopy[locale].intro,
    alternates: buildAlternates("/santa", locale),
  };
}

export default async function SantaPage() {
  const locale = await getServerLocale();
  const [ru, uk, pricing, services] = await Promise.all([
    getSantaOffer("ru"),
    getSantaOffer("uk"),
    getPricingConfig(),
    getCmsServices(locale),
  ]);
  const offers = { ru, uk };
  const offer = offers[locale];
  if (!offer || !pricing.services.video.enabled || pricing.services.video.comingSoon) notFound();

  const text = landingCopy[locale];
  const copy = santaCopy[locale];
  const durations = { ru: "1:41", uk: "1:42" };
  const presentation: VideoPresentation = {
    background: "/samples/santa_hero_bg.mp4",
    poster: "/samples/santa_hero_poster.jpg",
    priceOverride: offer.priceOverrideUah ?? null,
    eyebrow: text.eyebrow,
    duration: durations[locale],
    demos: (["uk", "ru"] as const).flatMap(lang => {
      const demo = offers[lang];
      return demo ? [{
        id: lang, lang,
        videoUrl: demo.demoVideoUrl,
        posterUrl: demo.posterUrl,
        recipientName: landingCopy[lang].name,
        age: "",
        achievement: landingCopy[lang].achievement,
        duration: durations[lang],
      }] : [];
    }),
    moments: [
      { time: "0:26", title: text.features[0], desc: copy.greeting.replace("{voc}", text.name) },
      { time: "0:54", title: text.features[1], desc: offer.description },
      { time: "1:20", title: text.giftTitle, desc: copy.gift },
    ],
    audienceTitle: text.audienceTitle,
    tips: text.tips,
    closingTitle: text.closingTitle,
  };

  const parent = services.find(service => service.slug === "svyatyj-mykolaj");
  const relatedItems = services.filter(service =>
    service.status === "active" && parent?.relatedSlugs.includes(service.slug)
  );

  return (
    <VideoServiceLanding
      presentation={presentation}
      relatedItems={relatedItems}
      item={{
        label: "Санта",
        status: "active",
        ctaOrderUrl: "/create/video?variation=santa-letter",
        h1: text.title,
        intro: copy.intro,
        features: text.features,
        sections: [
          { title: text.stepsTitle, steps: text.steps },
          { title: text.childTitle, text: text.childText },
          { title: text.parentTitle, text: text.parentText },
          { title: text.priceTitle, text: text.priceText, includePriceNote: true, priceLink: true },
        ],
        extraBlocks: [],
      }}
    />
  );
}
