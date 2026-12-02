# Передача работы над редизайном VideoVitannya

Обновлено 2 декабря 2026 года.

## Общая задача

Полностью обновить публичный фронт VideoVitannya в едином тёплом тактильном стиле. Начали с русской главной `/ru`, согласовали визуальное направление и зафиксировали дизайн-систему в [DESIGN.md](../DESIGN.md). Следующий этап — детальная проработка страниц услуг, затем выравнивание служебных страниц, возврат управления главной в Payload `HomeTemplate` и перенос итогового редизайна на украинскую локаль `/`. Формы заказа (`/create/*`, `/orders/*`, `/photo-orders/*`, `/my-orders`) остаются на отдельный последующий этап (изолировать их от светлой темы не требуется). Юридические тексты и проверка коммерческого запуска идут параллельным треком ([LEGAL_HANDOFF.md](LEGAL_HANDOFF.md)).

## Что уже сделано и согласовано

1. **Дизайн-система и бренд ([DESIGN.md](../DESIGN.md), [globals.css](../src/app/globals.css), [video-gift.svg](../public/assets/video-gift.svg)):**
   - Тёплая светлая палитра OKLCH (`--color-paper`, `--color-surface`, `--color-ink`, коралловый `--color-accent`, три пастельных мира услуг: `sky`, `butter`, `sage`).
   - Шрифты `Nunito` (заголовки, строго без курсива) + `Onest` (основной текст) через `next/font/google` с полной кириллицей UA/RU.
   - Обновлённый логотип [public/assets/video-gift.svg](../public/assets/video-gift.svg) без белой плашки.
   - Однотонный ненавязчивый паттерн основного кремового фона (`body`), три разных мягких текстурных паттерна карточек Hero (`.card-pattern-sky`, `.card-pattern-butter`, `.card-pattern-sage`), текстура книжной страницы (`.book-page-texture`) и праздничный фон финального CTA (`.cta-banner-pattern`).
   - Полноширинные секции с мягкими бумажными волнами (`WaveBand.tsx`, `.full-bleed-band::before { inset-inline: -100vw }` + `overflow-x: clip` без горизонтального скролла).
   - Фирменные компоненты: `PriceTicket.tsx` (бумажный билет-ценник с вырезами вместо пилюль цены), `TactileIcons.tsx` (многотоновые SVG-иконки).

2. **Русская главная `/ru` ([HomeRedesignRu.tsx](../src/components/HomeRedesignRu.tsx)) — полностью согласована:**
   - Открытый Hero без AI-пилюли над H1, кнопки с иконками, 3 тактильные карточки с реальными превью (включая зацикленное видео оживления фото без рамок) и спокойная 4-карточная полоса доверия.
   - 3 индивидуальные секции подарков (`#gift-video`, `#gift-storybook`, `#gift-photo`) с надзаголовками `01 — ...`, inline-иконками в первой строке `<h2>`, билетами-ценниками `PriceTicket`, иконками на первичных и вторичных кнопках и интерактивными примерами без вложенных «рамок в рамке».
   - В `public/samples/photo-animation/` у 5 пар `.webp`/`.mp4` навсегда обрезаны встроенные чёрные поля `#1e1e1e`; витрина [PhotoAnimationShowcase.tsx](../src/components/PhotoAnimationShowcase.tsx) работает без рамок в нативных пропорциях фото.
   - Шаги «Как всё устроено» + карточка приватности фото, отзывы (когда есть в Payload), одноколоночный `FaqSection` (заголовок и подзаголовок по центру над списком вопросов), сетка блога `ArticleCards` и декорированный финальный CTA.
   - Адаптивная шапка [SiteHeader.tsx](../src/components/SiteHeader.tsx) (прозрачная в самом верху страницы → тёплая белая при скролле), обновлённый футер [SiteFooter.tsx](../src/components/SiteFooter.tsx) (волна сверху, без «Украина» и без лишнего слогана внизу) и светлый виджет Екатерины ([AiAssistantDrawer.tsx](../src/components/AiAssistantDrawer.tsx)).

3. **Базовый перевод остальных публичных страниц на светлую тему:**
   - Компоненты [ServiceLandingView.tsx](../src/components/ServiceLandingView.tsx), [ServiceLandingBySlug.tsx](../src/components/ServiceLandingBySlug.tsx), [PricingPageView.tsx](../src/components/PricingPageView.tsx), [BlogViews.tsx](../src/components/BlogViews.tsx), [LegalDocumentView.tsx](../src/components/LegalDocumentView.tsx), [CmsPageView.tsx](../src/components/CmsPageView.tsx), [RenderBlocks.tsx](../src/components/RenderBlocks.tsx), [StorybookShowcaseReader.tsx](../src/components/StorybookShowcaseReader.tsx) и [VideoShowcasePlayer.tsx](../src/components/VideoShowcasePlayer.tsx) уже переведены на светлую палитру (включая светлый интерактивный разворот сказки вместо тёмного PDF-iframe и фильтрацию постов блога по релевантности на страницах услуг).

## Следующий шаг (новый чат — Страницы услуг)

Начать с детальной проработки русских страниц услуг и выровнять их по уровню и визуальному языку согласованной главной `/ru`:

1. **Основные активные услуги (приоритет):**
   - `/ru/svyatyj-mykolaj` — Видео от Святого Николая
   - `/ru/kazka` — Именная сказка PDF
   - `/ru/ozhyvyty-foto` — Оживление фото
2. **Что проверить и перенести с главной на страницы услуг ([ServiceLandingView.tsx](../src/components/ServiceLandingView.tsx)):**
   - Согласованная система элементов из [DESIGN.md](../DESIGN.md): `WaveBand`, `PriceTicket` вместо пилюль цены, надзаголовки формата `01 — ...`, inline-иконки в заголовках, иконки на всех кнопках, `.book-page-texture`, `.cta-banner-pattern`, отсутствие вложенных рамок и лишних технических меток.
   - Живой просмотр в браузере на десктопе (`1440×900`) и мобильном (`375×812`) по каждой странице вместе с пользователем.
3. **Затем (после страниц услуг):**
   - Проверить и дошлифовать `/ru/tsiny`, `/ru/blog` (хабы и статьи), `/ru/pro-nas`, `/ru/kontakty` и будущие страницы услуг (`/ru/den-narodzhennya`, `/ru/novyj-rik`, `/ru/pisnya-na-zamovlennya`, `/ru/multfilm-pro-dytynu`).
   - Вернуть редакторам управление русской главной через Payload `HomeTemplate` (сейчас `locale === "ru"` в [src/app/(site)/page.tsx](../src/app/(site)/page.tsx) рендерит `<HomeRedesignRu />`).
   - Перенести согласованный редизайн и структуру на каноническую украинскую локаль `/...`.
   - Отдельным этапом — редизайн форм заказа (`/create/*`, `/orders/*`, `/photo-orders/*`, `/my-orders`).

## Локальная проверка и технические заметки

- Сначала поднять PostgreSQL: `npm run db`, затем запустить dev-сервер: `npx next dev -H localhost -p 3037` (локальные URL: `http://localhost:3037/ru`, `http://localhost:3037/ru/svyatyj-mykolaj`, `/ru/kazka`, `/ru/ozhyvyty-foto`).
- Проверка типов: `npm run typecheck`. В `src/` должно быть **0 ошибок** (в репозитории есть только старые несвязанные ошибки в `scripts/seed-stage-a.ts` и `scripts/seed-storybook.ts`).
- Не запускать `npm run build` поверх работающего `next dev` (ломает `.next`).
- В `src/app/globals.css` кастомные классы (`.btn-primary`, `.btn-secondary`, `.tactile-card`) обязательно держать внутри `@layer components`, иначе они перебивают Tailwind v4 утилиты (`hidden lg:inline-flex`).
- Изменения на production пока не выкатывались.
