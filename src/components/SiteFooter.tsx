"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageContext";
import { openCookieSettings } from "@/components/CookieConsent";
import type { CmsSiteShell } from "@/lib/cms-content";

export function SiteFooter({ shell }: { shell?: CmsSiteShell }) {
  const { lang, l } = useLanguage();
  const isUk = lang === "uk";

  const defaultColumns: CmsSiteShell["footerColumns"] = [
    {
      heading: isUk ? "Подарунки" : "Подарки",
      links: [
        {
          label: isUk ? "Відео від Святого Миколая" : "Видео от Святого Николая",
          href: "/svyatyj-mykolaj",
        },
        {
          label: isUk ? "Іменна казка PDF" : "Именная сказка PDF",
          href: "/kazka",
        },
        {
          label: isUk ? "Оживлення фото" : "Оживление фото",
          href: "/ozhyvyty-foto",
        },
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

  const cleanedCopyrightHtml = shell?.copyrightTextHtml
    ? shell.copyrightTextHtml
        .replace(/\s*[·•,|—–-]\s*(?:Украина|Україна)\b/gi, "")
        .replace(/\b(?:Украина|Україна)\b/gi, "")
        .trim()
    : undefined;

  const hasCompleteCopyright =
    Boolean(cleanedCopyrightHtml) &&
    (cleanedCopyrightHtml!.includes("©") || cleanedCopyrightHtml!.includes(brandName)) &&
    (lang === "uk" || !/Усі права/i.test(cleanedCopyrightHtml!));

  return (
    <footer className="relative mt-14 bg-[var(--color-paper-2)] pb-14 sm:mt-16 sm:pb-10">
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
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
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
            <p className="max-w-xs text-sm leading-relaxed text-[var(--color-ink-2)]">
              {isUk
                ? "Тепла майстерня персональних подарунків: відео від Святого Миколая, іменні ілюстровані казки та оживлення сімейних фото."
                : "Тёплая мастерская персональных подарков: видео от Святого Николая, именные иллюстрированные сказки и оживление семейных фото."}
            </p>

            {shell?.socialLinks && shell.socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {shell.socialLinks.map((soc) => (
                  <a
                    key={`${soc.platform}-${soc.url}`}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-ink)] transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
                  >
                    {soc.label || soc.platform}
                  </a>
                ))}
              </div>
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
          {hasCompleteCopyright && cleanedCopyrightHtml ? (
            <div
              className="[&_p]:m-0"
              dangerouslySetInnerHTML={{ __html: cleanedCopyrightHtml }}
            />
          ) : (
            <span>
              © 2026 {brandName}. {isUk ? "Усі права захищено." : "Все права защищены."}
            </span>
          )}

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
