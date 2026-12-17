"use client";

import Link from "next/link";
import { ArrowRight, Check, Clock } from "lucide-react";
import { useLanguage } from "@/components/LanguageContext";
import { usePricing } from "@/components/PricingContext";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqSection } from "@/components/FaqSection";
import {
  IconDeliverySend,
  IconOneTimePay,
  IconPreviewEye,
} from "@/components/TactileIcons";
import { PRICE_FAQ } from "@/lib/site-content";
import type { CmsServiceItem } from "@/lib/cms-content";

export function PricingPageView({
  services,
}: {
  services: CmsServiceItem[];
}) {
  const { lang, l } = useLanguage();
  const { pricing, getStorybookPrice, getServicePrice } = usePricing();
  const isUk = lang === "uk";

  const sbBasePrice = getStorybookPrice(6);
  const sbLongPrice = getStorybookPrice(8);

  const pricedServices = services.filter(
    (item) =>
      item.status !== "hidden" &&
      (item.serviceKey !== "custom" || item.basePriceUah > 0)
  );

  return (
    <div className="space-y-12 pb-2">
      <div>
        <Breadcrumbs items={[{ label: isUk ? "Ціни" : "Цены" }]} />

        <header className="space-y-4 rounded-[32px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-7 sm:p-11">
          <span className="inline-flex rounded-full bg-[var(--color-surface)] px-3.5 py-1 text-xs font-semibold text-[var(--color-accent)]">
            {isUk ? "Разова оплата без підписок" : "Разовая оплата без подписок"}
          </span>
          <h1 className="font-display text-3xl font-extrabold text-[var(--color-ink)] sm:text-5xl">
            {isUk
              ? "Прозорі ціни на персональні подарунки"
              : "Прозрачные цены на персональные подарки"}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--color-ink-2)]">
            {isUk
              ? "Ціна вказана за одне готове замовлення. Відеопривітання оплачується після перегляду прев’ю. Для казки банк резервує суму після прев’ю й списує після підготовки PDF. Для оживлення фото резерв створюється перед генерацією, а списання — лише після вибору ролика."
              : "Цена указана за один готовый заказ. Видеопоздравление оплачивается после просмотра превью. Для сказки банк резервирует сумму после превью и списывает после подготовки PDF. Для оживления фото резерв создаётся перед генерацией, а списание — только после выбора ролика."}
          </p>
        </header>
      </div>

      {/* Pricing Cards / Rows */}
      <section className="overflow-hidden rounded-[28px] border border-[var(--color-rule)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
        <div className="hidden grid-cols-[1.6fr_0.8fr_1fr] border-b border-[var(--color-rule-2)] bg-[var(--color-paper)] px-6 py-4 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)] md:grid">
          <span>{isUk ? "Подарунок" : "Подарок"}</span>
          <span>{isUk ? "Вартість" : "Стоимость"}</span>
          <span className="text-right">{isUk ? "Дії" : "Действия"}</span>
        </div>

        <div className="divide-y divide-[var(--color-rule-2)]">
          {pricedServices.map((item) => {
            const svcKey =
              item.serviceKey !== "custom" ? item.serviceKey : undefined;
            const svc = svcKey ? pricing.services[svcKey] : undefined;
            const isOrderable = Boolean(
              item.ctaOrderUrl &&
                item.status === "active" &&
                (svc ? svc.enabled && !svc.comingSoon : true)
            );
            const priceUah = svcKey
              ? getServicePrice(
                  svcKey,
                  svcKey === "storybook" ? { pageCount: 6 } : undefined
                )
              : item.basePriceUah;

            return (
              <div
                key={item.slug}
                className="grid gap-4 px-6 py-6 md:grid-cols-[1.6fr_0.8fr_1fr] md:items-center"
              >
                <div className="space-y-1.5">
                  <Link
                    href={l(`/${item.slug}`)}
                    className="font-display text-xl font-extrabold text-[var(--color-ink)] transition hover:text-[var(--color-accent)]"
                  >
                    {item.title}
                  </Link>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">
                    {svcKey === "storybook"
                      ? isUk
                        ? `4–6 сторінок — ${sbBasePrice} ₴ · 8 сторінок — ${sbLongPrice} ₴`
                        : `4–6 страниц — ${sbBasePrice} ₴ · 8 страниц — ${sbLongPrice} ₴`
                      : item.shortDescription}
                  </p>
                </div>

                <div className="font-display text-2xl font-extrabold text-[var(--color-ink)]">
                  {!isOrderable ? (
                    <span className="text-sm font-semibold text-[var(--color-muted)]">—</span>
                  ) : svcKey === "photo_album" ? (
                    `${isUk ? "від" : "от"} ${priceUah} ₴`
                  ) : svcKey === "storybook" ? (
                    isUk ? `від ${sbBasePrice} ₴` : `от ${sbBasePrice} ₴`
                  ) : (
                    `${priceUah} ₴`
                  )}
                </div>

                <div className="flex flex-wrap gap-2 md:justify-end">
                  <Link
                    href={l(`/${item.slug}`)}
                    className="btn-secondary px-4 py-2.5 text-xs"
                  >
                    {isUk ? "Детальніше" : "Подробнее"}
                  </Link>
                  {isOrderable && item.ctaOrderUrl ? (
                    <Link
                      href={l(item.ctaOrderUrl)}
                      className="btn-primary px-5 py-2.5 text-xs"
                    >
                      {isUk ? "Замовити" : "Заказать"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-paper-2)] px-4 py-2.5 text-xs font-medium text-[var(--color-muted)]">
                      <Clock className="h-3.5 w-3.5" />
                      {isUk ? "Скоро запуск" : "Скоро запуск"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* What's included */}
      <section className="grid gap-5 md:grid-cols-3">
        {[
          {
            icon: <IconPreviewEye className="h-11 w-11" />,
            title: isUk ? "Чистий файл без водяного знака" : "Чистый файл без водяного знака",
            desc: isUk
              ? "Після оплати відкривається повна HD-версія відео або друкований PDF."
              : "После оплаты открывается полная HD-версия видео или печатный PDF.",
          },
          {
            icon: <IconOneTimePay className="h-11 w-11" />,
            title: isUk ? "Без прив’язки картки" : "Без привязки карты",
            desc: isUk
              ? "Один разовий платіж через Plata by mono — жодних підписок і повторних списань."
              : "Один разовый платёж через Plata by mono — никаких подписок и повторных списаний.",
          },
          {
            icon: <IconDeliverySend className="h-11 w-11" />,
            title: isUk ? "Доступ 30 днів + Telegram" : "Доступ 30 дней + Telegram",
            desc: isUk
              ? "Посилання надсилаємо на пошту, а готовий файл можна переслати собі в Telegram."
              : "Ссылку отправляем на почту, а готовый файл можно переслать себе в Telegram.",
          },
        ].map((item) => (
          <div key={item.title} className="tactile-card space-y-3 p-6">
            {item.icon}
            <h2 className="font-display text-lg font-extrabold text-[var(--color-ink)]">
              {item.title}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-2)]">{item.desc}</p>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-sage-ink)]">
              <Check className="h-3.5 w-3.5" />
              {isUk ? "Включено в кожне замовлення" : "Включено в каждый заказ"}
            </div>
          </div>
        ))}
      </section>

      <FaqSection items={PRICE_FAQ} />
    </div>
  );
}
