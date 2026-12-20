"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  FolderHeart,
  Menu,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { usePricing } from "./PricingContext";
import { santaCopy } from "@/lib/video/santa-copy";
import { stripLocalePrefix } from "@/lib/locale";
import { UI_TEXT } from "@/lib/i18n";
import type { CmsNavItem, CmsSiteShell } from "@/lib/cms-content";

function NavIcon({ icon }: { icon: CmsNavItem["icon"] }) {
  const cls = "h-4 w-4 text-[var(--color-accent)]";
  if (icon === "video") return <Video className={cls} />;
  if (icon === "book") return <BookOpen className={cls} />;
  if (icon === "orders") return <FolderHeart className={cls} />;
  if (icon === "sparkles") return <Sparkles className={cls} />;
  return null;
}

export function SiteHeader({ shell }: { shell?: CmsSiteShell }) {
  const pathname = usePathname() || "/";
  const cleanPath = stripLocalePrefix(pathname);
  const { lang, setLang, l, assistantContext } = useLanguage();
  const { pricing, santa } = usePricing();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dismissedDropdown, setDismissedDropdown] = useState<string>();
  const [scrolled, setScrolled] = useState(false);

  const t = UI_TEXT[lang];
  const isUk = lang === "uk";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const defaultItems: CmsNavItem[] = [
    {
      label: isUk ? "Подарунки" : "Подарки",
      href: "/#gifts",
      icon: "none",
      children: [
        {
          label: isUk ? "Відео від Святого Миколая" : "Видео от Святого Николая",
          href: "/svyatyj-mykolaj",
          icon: "video",
          serviceKey: "video",
        },
        ...(santa ? [{ label: santaCopy[lang].label, href: "/santa", icon: "video" as const }] : []),
        {
          label: isUk ? "Іменна казка PDF" : "Именная сказка PDF",
          href: "/kazka",
          icon: "book",
          serviceKey: "storybook",
        },
        {
          label: isUk ? "Оживлення фото" : "Оживление фото",
          href: "/ozhyvyty-foto",
          icon: "sparkles",
          serviceKey: "photo_animation",
        },
          {
            label: pricing.services.photo_album.title[lang],
            href: "/ozhyvyty-fotoalbom",
            icon: "sparkles",
            serviceKey: "photo_album",
          },
      ],
    },
    { label: isUk ? "Ціни" : "Цены", href: "/tsiny", icon: "none" },
    { label: "Блог", href: "/blog", icon: "none" },
    {
      label: isUk ? "Мої замовлення" : "Мои заказы",
      href: "/my-orders",
      icon: "orders",
    },
  ];

  const rawItems: CmsNavItem[] = defaultItems;

  const isEnabledItem = (item: CmsNavItem): boolean => {
    if (!item.serviceKey || item.serviceKey === "none") return true;
    return pricing.services[item.serviceKey]?.enabled ?? true;
  };

  const navItems = rawItems
    .filter(isEnabledItem)
    .map((item) => ({
      ...item,
      children: item.children?.filter(isEnabledItem),
    }));

  const isActiveHref = (href: string): boolean => {
    if (href === "/") return cleanPath === "/";
    if (cleanPath === "/create/video") {
      return href === (assistantContext?.variation === "santa-letter" ? "/santa" : "/svyatyj-mykolaj");
    }
    if (href === "/kazka") {
      return cleanPath === "/kazka" || cleanPath === "/create/storybook";
    }
    if (href === "/ozhyvyty-foto") {
      return cleanPath === "/ozhyvyty-foto" || cleanPath === "/create/photo-animation";
    }
    if (href === "/ozhyvyty-fotoalbom") {
      return cleanPath === href || cleanPath === "/create/photo-album";
    }
    return cleanPath === href || cleanPath.startsWith(`${href}/`);
  };

  const linkClass = (active: boolean) =>
    `whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition ${
      active
        ? "bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-semibold"
        : "text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
    }`;

  const brandName = shell?.siteName || t.brand;
  const logoUrl = "/assets/video-gift.svg";

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-200 ${
        scrolled || menuOpen
          ? "border-[var(--color-rule)] bg-[var(--color-surface)]/95 shadow-[0_8px_24px_-14px_oklch(25%_0.02_52/0.18)] backdrop-blur-md"
          : "border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href={l("/")} className="flex shrink-0 items-center gap-2.5 max-[360px]:gap-1">
          <img
            src={logoUrl}
            alt={brandName}
            className="h-9 w-9 object-contain sm:h-10 sm:w-10"
          />
          <span className="font-display text-xl max-[360px]:text-[15px] font-extrabold tracking-tight text-[var(--color-ink)]">
            {brandName}
          </span>
        </Link>

        <nav
          aria-label={isUk ? "Головна навігація" : "Основная навигация"}
          className="hidden items-center gap-1 md:flex"
        >
          {navItems.map((item) => {
            const targetHref = item.href.startsWith("http")
              ? item.href
              : l(item.href);
            const hasChildren = Boolean(item.children && item.children.length > 0);
            const active =
              isActiveHref(item.href) ||
              Boolean(item.children?.some((c) => isActiveHref(c.href)));

            if (!hasChildren) {
              return (
                <Link
                  key={`${item.href}-${item.label}`}
                  href={targetHref}
                  target={item.openInNewTab ? "_blank" : undefined}
                  rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                  className={`inline-flex items-center gap-1.5 ${linkClass(active)}`}
                >
                  <NavIcon icon={item.icon} />
                  {item.label}
                </Link>
              );
            }

            const dismissed = dismissedDropdown === item.href;
            return (
              <div
                key={`${item.href}-${item.label}`}
                className="group relative py-1"
                onMouseEnter={() => setDismissedDropdown(undefined)}
                onFocus={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setDismissedDropdown(undefined);
                  }
                }}
              >
                <Link
                  href={targetHref}
                  onClick={() => setDismissedDropdown(item.href)}
                  target={item.openInNewTab ? "_blank" : undefined}
                  rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                  className={`inline-flex items-center gap-1.5 ${linkClass(active)}`}
                >
                  <NavIcon icon={item.icon} />
                  {item.label}
                  <ChevronDown className={`h-3.5 w-3.5 opacity-70 transition-transform ${dismissed ? "" : "group-hover:rotate-180 group-focus-within:rotate-180"}`} />
                </Link>
                <div
                  hidden={dismissed}
                  className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
                >
                  <div className="min-w-[260px] rounded-2xl border border-[var(--color-rule)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-card-hover)]">
                    {item.children!.map((child) => {
                      const childHref = child.href.startsWith("http")
                        ? child.href
                        : l(child.href);
                      return (
                        <Link
                          key={`${child.href}-${child.label}`}
                          href={childHref}
                          onClick={() => setDismissedDropdown(item.href)}
                          target={child.openInNewTab ? "_blank" : undefined}
                          rel={
                            child.openInNewTab
                              ? "noopener noreferrer"
                              : undefined
                          }
                          className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                            isActiveHref(child.href)
                              ? "bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
                              : "text-[var(--color-ink)] hover:bg-[var(--color-paper)]"
                          }`}
                        >
                          <NavIcon icon={child.icon} />
                          <span>{child.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <div
            role="group"
            aria-label={isUk ? "Вибір мови" : "Выбор языка"}
            className="flex rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang("uk")}
              aria-pressed={lang === "uk"}
              className={`rounded-full px-2.5 py-1 transition ${
                lang === "uk"
                  ? "bg-[var(--color-ink)] text-[var(--color-surface)]"
                  : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
              }`}
            >
              UA
            </button>
            <button
              type="button"
              onClick={() => setLang("ru")}
              aria-pressed={lang === "ru"}
              className={`rounded-full px-2.5 py-1 transition ${
                lang === "ru"
                  ? "bg-[var(--color-ink)] text-[var(--color-surface)]"
                  : "text-[var(--color-ink-2)] hover:text-[var(--color-ink)]"
              }`}
            >
              RU
            </button>
          </div>

          <Link
            href={l("/#gifts")}
            className="btn-primary hidden px-4 py-2 text-xs lg:inline-flex"
          >
            {isUk ? "Обрати подарунок" : "Выбрать подарок"}
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={
              menuOpen
                ? isUk
                  ? "Закрити меню"
                  : "Закрыть меню"
                : isUk
                  ? "Відкрити меню"
                  : "Открыть меню"
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-rule)] bg-[var(--color-surface)] text-[var(--color-ink)] transition hover:bg-[var(--color-paper-2)] md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label={isUk ? "Мобільне меню" : "Мобильное меню"}
          className="border-t border-[var(--color-rule)] bg-[var(--color-surface)] px-4 py-4 md:hidden"
        >
          <div className="flex flex-col space-y-1.5 text-sm font-medium">
            {navItems.map((item) => {
              const targetHref = item.href.startsWith("http")
                ? item.href
                : l(item.href);
              return (
                <div key={`m-${item.href}-${item.label}`}>
                  <Link
                    href={targetHref}
                    onClick={() => setMenuOpen(false)}
                    target={item.openInNewTab ? "_blank" : undefined}
                    rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[var(--color-ink)] hover:bg-[var(--color-paper)]"
                  >
                    <NavIcon icon={item.icon} />
                    {item.label}
                  </Link>
                  {item.children && item.children.length > 0 && (
                    <div className="ml-4 space-y-1 border-l-2 border-[var(--color-rule)] py-1 pl-3">
                      {item.children.map((child) => {
                        const childHref = child.href.startsWith("http")
                          ? child.href
                          : l(child.href);
                        return (
                          <Link
                            key={`mc-${child.href}-${child.label}`}
                            href={childHref}
                            onClick={() => setMenuOpen(false)}
                            target={child.openInNewTab ? "_blank" : undefined}
                            rel={
                              child.openInNewTab
                                ? "noopener noreferrer"
                                : undefined
                            }
                            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-[var(--color-ink-2)] hover:bg-[var(--color-paper)] hover:text-[var(--color-ink)]"
                          >
                            <NavIcon icon={child.icon} />
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            <div className="pt-2">
              <Link
                href={l("/#gifts")}
                onClick={() => setMenuOpen(false)}
                className="btn-primary w-full px-5 py-3 text-sm"
              >
                {isUk ? "Обрати подарунок" : "Выбрать подарок"}
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
