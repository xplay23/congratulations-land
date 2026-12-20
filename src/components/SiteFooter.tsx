"use client";

import Link from "next/link";
import { ChevronUp, Facebook, Github, Instagram, Link2, Linkedin, Send, Youtube } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import { santaCopy } from "@/lib/video/santa-copy";
import { openCookieSettings } from "@/components/CookieConsent";
import type { CmsSiteShell, CmsSocialLink } from "@/lib/cms-content";

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M16 3h-3v12.5a2.5 2.5 0 1 1-2.5-2.5H11v-3h-.5a5.5 5.5 0 1 0 5.5 5.5V9a7 7 0 0 0 4.5 1.6v-3A4.5 4.5 0 0 1 16 3Z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M4 3h5l4 5.6L18 3h2l-6.1 7 7.1 11h-5l-4.7-6.8L5 21H3l7.4-8.2L4 3Zm3 1.5L16.8 19.5H18L8.2 4.5H7Z" />
    </svg>
  );
}

function PinterestIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.1-1.8.1-2.7l1.3-5.2s-.3-.6-.3-1.4c0-1.4.7-2.4 1.7-2.4.8 0 1.1.6 1.1 1.2 0 .8-.5 2-.8 3.1-.2 1 .5 1.7 1.4 1.7 1.6 0 2.8-1.7 2.8-4.2 0-2.2-1.6-3.8-3.9-3.8-2.6 0-4.1 2-4.1 4 0 .8.3 1.6.7 2l-.2.9c0 .2-.1.2-.3.1-1.2-.5-2-2-2-3.2 0-2.6 1.9-5.1 5.6-5.1 3 0 5.3 2.1 5.3 4.9 0 3-1.8 5.5-4.4 5.5-.9 0-1.7-.5-2-1l-.5 2c-.2.9-.7 1.8-1.1 2.5A10 10 0 1 0 12 2Z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 16.5A9 9 0 1 1 7.5 20L3 21Z" />
      <path fill="currentColor" stroke="none" d="M8.4 7.1c.4-.1.8 0 1 .4l1 2.3c.1.3 0 .5-.2.7l-.8 1a7.5 7.5 0 0 0 3.4 3.1l.9-1c.2-.2.4-.3.7-.2l2.2 1.1c.3.2.4.5.3.8-.3 1.1-1.2 1.8-2.4 1.7-3.8-.3-7.7-4.1-8-7.5-.1-1.2.8-2.2 1.9-2.4Z" />
    </svg>
  );
}

function ViberIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3h8a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-4l-5 4v-4a4 4 0 0 1-3-4V7a4 4 0 0 1 4-4Z" />
      <path d="M8 7c0 3 3 6 6 6m-1-6a3 3 0 0 1 3 3" />
    </svg>
  );
}

const socialPlatforms = new Map([
  ["instagram", { name: "Instagram", Icon: Instagram }],
  ["telegram", { name: "Telegram", Icon: Send }],
  ["tiktok", { name: "TikTok", Icon: TikTokIcon }],
  ["youtube", { name: "YouTube", Icon: Youtube }],
  ["facebook", { name: "Facebook", Icon: Facebook }],
  ["twitter", { name: "X", Icon: XIcon }],
  ["pinterest", { name: "Pinterest", Icon: PinterestIcon }],
  ["viber", { name: "Viber", Icon: ViberIcon }],
  ["whatsapp", { name: "WhatsApp", Icon: WhatsAppIcon }],
  ["linkedin", { name: "LinkedIn", Icon: Linkedin }],
  ["github", { name: "GitHub", Icon: Github }],
]);

const socialButtonClass =
  "relative inline-flex size-11 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]";

function accountAddress(url: string) {
  return url.replace(/^https?:\/\/(?:www\.)?/i, "").replace(/\/$/, "");
}

function SocialLinks({ links, isUk }: { links: CmsSocialLink[]; isUk: boolean }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const activeButton = useRef<HTMLButtonElement | null>(null);
  const [openPlatform, setOpenPlatform] = useState<string | null>(null);
  const groups = new Map<string, CmsSocialLink[]>();

  for (const link of links) {
    const key = socialPlatforms.has(link.platform) ? link.platform : link.url;
    const group = groups.get(key);
    if (group) group.push(link);
    else groups.set(key, [link]);
  }

  useEffect(() => {
    if (!openPlatform) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setOpenPlatform(null);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [openPlatform]);

  return (
    <div ref={root} className="flex flex-wrap gap-2 pt-1">
      {Array.from(groups, ([key, links]) => {
        const [first] = links;
        const { name, Icon } = socialPlatforms.get(first.platform) ?? {
          name: isUk ? "Соціальна мережа" : "Социальная сеть",
          Icon: Link2,
        };

        if (links.length === 1) {
          const title = [first.label || name, first.accountLanguage, accountAddress(first.url)]
            .filter(Boolean)
            .join(" · ");
          return (
            <a key={key} href={first.url} target="_blank" rel="noopener noreferrer"
              aria-label={title} title={title} className={socialButtonClass}>
              <Icon size={18} aria-hidden="true" />
            </a>
          );
        }

        const isOpen = openPlatform === key;
        const panelId = `${id}-${key}`;
        const title = isUk ? `${name}: обрати акаунт` : `${name}: выбрать аккаунт`;
        return (
          <div key={key} className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setOpenPlatform(null);
            }}
            onKeyDown={(event) => {
              if (isOpen && event.key === "Escape") {
                event.preventDefault();
                setOpenPlatform(null);
                activeButton.current?.focus();
              }
            }}
          >
            <button type="button" aria-label={title} title={title}
              aria-expanded={isOpen} aria-controls={panelId}
              onClick={(event) => {
                activeButton.current = event.currentTarget;
                setOpenPlatform(isOpen ? null : key);
              }}
              className={socialButtonClass}
            >
              <Icon size={18} aria-hidden="true" />
              <ChevronUp size={9} aria-hidden="true" className="absolute right-1 top-1" />
            </button>
            <div id={panelId} hidden={!isOpen}
              className="absolute bottom-full left-0 z-20 mb-2 min-w-full rounded-2xl border border-[var(--color-rule)] bg-[var(--color-surface)] p-1 shadow-[var(--shadow-card)]"
            >
              {links.map((link) => {
                const label = link.accountLanguage || link.label || accountAddress(link.url);
                return (
                  <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer"
                    aria-label={`${name} · ${label} · ${accountAddress(link.url)}`}
                    onClick={() => {
                      activeButton.current?.focus();
                      setOpenPlatform(null);
                    }}
                    className="flex min-h-9 min-w-10 items-center justify-center whitespace-nowrap rounded-xl px-3 text-xs font-bold text-[var(--color-ink)] hover:bg-[var(--color-paper-2)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
                  >
                    {label}
                  </a>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SiteFooter({ shell }: { shell?: CmsSiteShell }) {
  const { lang, l } = useLanguage();
  const { pricing, santa } = usePricing();
  const isUk = lang === "uk";

  const defaultColumns: CmsSiteShell["footerColumns"] = [
    {
      heading: isUk ? "Подарунки" : "Подарки",
      links: [
        {
          label: isUk ? "Відео від Святого Миколая" : "Видео от Святого Николая",
          href: "/svyatyj-mykolaj",
        },
        ...(santa ? [{ label: santaCopy[lang].label, href: "/santa" }] : []),
        {
          label: isUk ? "Іменна казка PDF" : "Именная сказка PDF",
          href: "/kazka",
        },
        {
          label: isUk ? "Оживлення фото" : "Оживление фото",
          href: "/ozhyvyty-foto",
        },
          ...(pricing.services.photo_album.enabled ? [{ label: pricing.services.photo_album.title[lang], href: "/ozhyvyty-fotoalbom" }] : []),
      ],
    },
    {
      heading: isUk ? "Сервіс" : "Сервис",
      links: [
        { label: isUk ? "Ціни" : "Цены", href: "/tsiny" },
        {
          label: isUk ? "Мої замовлення" : "Мои заказы",
          href: "/my-orders",
        },
        { label: isUk ? "Про нас" : "О нас", href: "/pro-nas" },
        { label: "Блог", href: "/blog" },
        { label: isUk ? "Контакти" : "Контакты", href: "/kontakty" },
      ],
    },
  ];

  const columns: CmsSiteShell["footerColumns"] = defaultColumns;

  const legalLinks =
    shell?.footerLegalLinks && shell.footerLegalLinks.length > 0
      ? shell.footerLegalLinks
      : [
          {
            label: isUk ? "Публічна оферта" : "Публичная оферта",
            href: "/oferta",
          },
          {
            label: isUk ? "Конфіденційність" : "Конфиденциальность",
            href: "/konfidentsiynist",
          },
        ];

  const brandName = shell?.siteName || "VideoVitannya";
  const logoUrl = "/assets/video-gift.svg";

  const year = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Europe/Kyiv" }).format();

  return (
    <footer className="relative mt-14 bg-[var(--color-paper-2)] sm:mt-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[26px] left-0 h-[28px] w-full overflow-hidden sm:-top-[32px] sm:h-[34px]"
      >
        <svg viewBox="0 0 1440 36" preserveAspectRatio="none" className="block h-full w-full">
          <path
            d="M0,26 C96,20 198,15 304,17 C416,19 522,12 632,11 C742,10 842,16 954,19 C1068,22 1184,17 1296,15 C1356,14 1404,17 1440,20 L1440,36 L0,36 Z"
            fill="var(--color-paper-2)"
          />
        </svg>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-12 sm:px-6 sm:pb-7 sm:pt-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-4">
            <Link href={l("/")} className="inline-flex items-center gap-3">
              <img
                src={logoUrl}
                alt={brandName}
                className="h-10 w-10 object-contain"
              />
              <span className="font-display text-xl font-extrabold text-[var(--color-ink)]">
                {brandName}
              </span>
            </Link>
            {shell?.footerTextHtml && (
              <div
                className="max-w-xs text-sm leading-relaxed text-[var(--color-ink-2)] [&_a]:underline [&_p+p]:mt-2"
                dangerouslySetInnerHTML={{ __html: shell.footerTextHtml }}
              />
            )}

            {shell?.socialLinks && shell.socialLinks.length > 0 && (
              <SocialLinks links={shell.socialLinks} isUk={isUk} />
            )}
          </div>

          {columns.slice(0, 2).map((col) => (
            <div key={col.heading} className="space-y-3.5 text-sm">
              <div className="font-display text-sm font-extrabold text-[var(--color-ink)]">
                {col.heading}
              </div>
              <ul className="space-y-2.5 text-[var(--color-ink-2)]">
                {col.links.map((item) => (
                  <li key={`${item.href}-${item.label}`}>
                    <Link
                      href={item.href.startsWith("http") ? item.href : l(item.href)}
                      target={item.openInNewTab ? "_blank" : undefined}
                      rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                      className="transition hover:text-[var(--color-accent)]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="space-y-3.5 text-sm">
            <div className="font-display text-sm font-extrabold text-[var(--color-ink)]">
              {isUk ? "Документи" : "Документы"}
            </div>
            <ul className="space-y-2.5 text-[var(--color-ink-2)]">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href.startsWith("http") ? item.href : l(item.href)}
                    className="transition hover:text-[var(--color-accent)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => openCookieSettings()}
                  className="text-left transition hover:text-[var(--color-accent)]"
                >
                  {isUk ? "Налаштування cookies" : "Настройки cookies"}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[var(--color-rule)] pt-6 text-xs text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span>© {year} VideoVitannya.</span>
            {shell?.copyrightTextHtml && (
              <>
                {" "}
                <div
                  className="inline [&_a]:underline [&_p]:inline [&_p+p]:before:content-['_']"
                  dangerouslySetInnerHTML={{ __html: shell.copyrightTextHtml }}
                />
              </>
            )}
          </div>

          <p className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-[var(--color-muted)]">
            <span>Made by</span>
            <a
              href="https://express.agency/en"
              target="_blank"
              rel="nofollow noopener noreferrer"
              aria-label="Express Agency"
              className="inline-flex items-center gap-1 font-[750] tracking-[0.04em] text-[#29232c] underline-offset-[3px] hover:underline"
            >
              <span className="text-[#bf286e]">EXPRESS</span>
              <svg
                width="16"
                height="14"
                viewBox="0 0 16 14"
                aria-hidden="true"
                className="shrink-0"
              >
                <path fill="#0657e5" d="M0 0h3.5l7 7-7 7H0l7-7z" />
                <path fill="#00ba92" d="M5.5 0H9l7 7-7 7H5.5l7-7z" />
              </svg>
              <span>AGENCY</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
