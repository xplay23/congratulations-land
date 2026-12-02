# Передача работы над редизайном VideoVitannya

Обновлено 2 декабря 2026 года.

## Общая задача

Полностью обновить публичный фронт VideoVitannya в едином тёплом тактильном стиле ([DESIGN.md](../DESIGN.md)). Главная, три ключевые страницы услуг, цены, блог, служебные страницы, шапка и футер уже обновлены и приведены к единым двуязычным компонентам для **UA (`/`) и RU (`/ru`)**. Следующий этап в новом чате — перевести в новую дизайн-систему **формы заказа (`/create/*`)**, **страницы заказов и кабинет (`/orders/[id]`, `/photo-orders/[id]`, `/my-orders`)** и проверить оставшиеся страницы (будущие услуги, юридические экраны и возврат управления главной в Payload `HomeTemplate`). Юридические тексты и проверка коммерческого запуска идут параллельным треком ([LEGAL_HANDOFF.md](LEGAL_HANDOFF.md)).

## Что уже сделано и согласовано (UA + RU)

1. **Дизайн-система, бренд и общие примитивы ([DESIGN.md](../DESIGN.md), [globals.css](../src/app/globals.css), [video-gift.svg](../public/assets/video-gift.svg)):**
   - Тёплая светлая палитра OKLCH (`--color-paper`, `--color-surface`, `--color-ink`, коралловый `--color-accent`, три пастельных мира услуг: `sky`, `butter`, `sage`, плюс тёплая пастель `blush` для будущих форматов).
   - Шрифты `Nunito` (заголовки, строго без курсива) + `Onest` (основной текст) через `next/font/google` с полной кириллицей UA/RU.
   - Обновлённый логотип [public/assets/video-gift.svg](../public/assets/video-gift.svg) без белой плашки.
   - Текстуры и фоны в [globals.css](../src/app/globals.css): кремовый паттерн `body`, паттерны карточек (`.card-pattern-sky`, `.card-pattern-butter`, `.card-pattern-sage`, `.card-pattern-blush`), декорированные Hero-фоны (`.hero-butter-pattern`, `.hero-sage-pattern`), однородные половинки для split-волны (`.split-half-butter`, `.split-half-sky`), лента характеристик (`.colophon-ribbon`), книжная страница (`.book-page-texture`) и финальный баннер (`.cta-banner-pattern`).
   - Полноширинные секции с бумажными волнами [WaveBand.tsx](../src/components/WaveBand.tsx) (`sky`, `butter`, `sage`), бумажный билет-ценник [PriceTicket.tsx](../src/components/PriceTicket.tsx) (включая `onMedia`, `surfaceClass`, `cutoutBgClass`), моноширинный надзаголовок [SectionIndexEyebrow.tsx](../src/components/SectionIndexEyebrow.tsx), блок смежных подарков [RelatedServicesSection.tsx](../src/components/RelatedServicesSection.tsx) и многотоновые SVG-иконки [TactileIcons.tsx](../src/components/TactileIcons.tsx).

2. **Универсальная главная страница `/` и `/ru` ([HomeRedesign.tsx](../src/components/HomeRedesign.tsx), [page.tsx](../src/app/(site)/page.tsx)):**
   - Открытый Hero без AI-пилюли над H1 с подчёркиванием `HandUnderline`, 3 тактильные карточки-порталы с живыми превью (включая зацикленное видео оживления фото) и спокойная 4-карточная полоса доверия.
   - 3 секции подарков (`#gift-video`, `#gift-storybook`, `#gift-photo`) с локализованными примерами по умолчанию (UA на `/` и RU на `/ru`), `PriceTicket`, компактной листалкой разворота на 4–8 страниц и живой витриной [PhotoAnimationShowcase.tsx](../src/components/PhotoAnimationShowcase.tsx).
   - Шаги «Как всё устроено» + приватность фото, отзывы из Payload, одноколоночный `FaqSection`, сетка блога `ArticleCards` и финальный CTA.
   - [HomeRedesignRu.tsx](../src/components/HomeRedesignRu.tsx) оставлен как 1-строчный реэкспорт `HomeRedesign` для обратной совместимости.

3. **Три ключевые страницы услуг (UA + RU, маршрутизация через [ServiceLandingView.tsx](../src/components/ServiceLandingView.tsx)):**
   - **Святой Николай (`/svyatyj-mykolaj`, `/ru/svyatyj-mykolaj` — [NicholasServiceLanding.tsx](../src/components/NicholasServiceLanding.tsx)):** full-hero видеофон (`public/samples/nicholas_hero_bg.mp4` и `public/samples/nicholas_hero_poster.jpg`, перекадрированный так, чтобы Николай всегда был справа без перекрытия текстом), `PriceTicket onMedia`, Sky `WaveBand` с аудиопримерами UA/RU, шаги + приватность, карточки «Для детей и взрослых», 2-колоночный блок цены, FAQ, смежные подарки, статьи и финальный CTA.
   - **Именная сказка PDF (`/kazka`, `/ru/kazka` — [StorybookServiceLanding.tsx](../src/components/StorybookServiceLanding.tsx)):** декорированный `.hero-butter-pattern` Hero, полноширинная Butter `WaveBand` с полкой переключения сказок, центрированной динамической лентой характеристик (`.colophon-ribbon`), естественным счётчиком страниц (`Обложка книги` / `Страница X из Y`) и компактной однострочной листалкой (`Обл. 1..8`), 6 художественных стилей, полноширинная split-секция форматов вёрстки («Классическая книга» | вертикальный волновой шов | «Панорамный разворот»), шаги + приватность, визуальный 2-тарифный блок цен (`200 ₴` / `250 ₴`) с полосой холда, FAQ, смежные подарки и CTA (везде «Создать» / «Створити»).
   - **Оживление фото (`/ozhyvyty-foto`, `/ru/ozhyvyty-foto` — [PhotoAnimationServiceLanding.tsx](../src/components/PhotoAnimationServiceLanding.tsx)):** спокойный открытый Hero с новой обложкой (`public/samples/photo_animation_cover.webp`, синхронизирована в `concept_photo.webp`, БД `services.fallback_image_url` и [site-content.ts](../src/lib/site-content.ts)), Sage `WaveBand` с галереей до/после, 2-колоночный визуальный гид по фото, шаги + приватность (в БД переведены остававшиеся английские строки `uk`-локали), визуальный блок цен (`50 ₴` + бесплатный повтор), FAQ, смежные подарки и финальный CTA.

4. **Цены, блог, инфостраницы, шапка и футер (UA + RU):**
   - `/tsiny` и `/ru/tsiny` ([CmsPageView.tsx](../src/components/CmsPageView.tsx), `PricingTableBlockView` в [RenderBlocks.tsx](../src/components/RenderBlocks.tsx)): 3 тактильные пастельные карточки с `PriceTicket`, тёплые карточки будущих форматов (`.card-pattern-blush`), полоса «Что входит в цену» и FAQ.
   - `/blog` и `/ru/blog` (индекс, хабы, статьи — [BlogViews.tsx](../src/components/BlogViews.tsx), [ArticleCards.tsx](../src/components/ArticleCards.tsx)), а также `/pro-nas` и `/kontakty`.
   - Единая адаптивная шапка [SiteHeader.tsx](../src/components/SiteHeader.tsx) и единый футер [SiteFooter.tsx](../src/components/SiteFooter.tsx) (волна сверху, 4 колонки, полный копирайт на UA/RU и атрибуция студии `Made by EXPRESS >> AGENCY` справа от копирайта 1 в 1 по стилю `chateri.com`), светлый виджет ИИ-помощника ([AiAssistantDrawer.tsx](../src/components/AiAssistantDrawer.tsx)).

## Следующий шаг (новый чат — Формы заказа и оставшиеся страницы)

1. **Формы заказа (UA + RU) — приоритет:**
   - `/create/video` (и `/ru/create/video`) — [DynamicVideoForm.tsx](../src/components/DynamicVideoForm.tsx) (форма видео от Святого Николая, шаги, макет Книги добрых дел, загрузка фото, экран генерации и ошибок).
   - `/create/storybook` (и `/ru/create/storybook`) — 3+2 шага создания сказки, выбор стиля/вёрстки, шаги спутника/предмета с «Пропустить шаг», загрузка фото, экраны прогресса/ошибок.
   - `/create/photo-animation` (и `/ru/create/photo-animation`) — загрузка фото, выбор/описание движения, подтверждение холда и генерация.
2. **Страницы заказов и личный кабинет (UA + RU):**
   - `/orders/[id]` — просмотр превью (видео/сказка), редактирование текста сказки, оплата/холд Plata by mono, догенерация, recovery-экран при сбое (`/resume`, `/cancel-payment`), готовый HD MP4 / PDF и отправка в Telegram.
   - `/photo-orders/[id]` — сравнение превью оживления фото, бесплатный повтор, выбор финального ролика, списание холда, скачивание 1080p и Telegram.
   - `/my-orders` — вход по Email (6-значный OTP + magic link) и список заказов пользователя.
3. **Оставшиеся страницы и возврат управления в Payload:**
   - Проверить страницы будущих услуг (`/pisnya-na-zamovlennya`, `/den-narodzhennya`, `/novyj-rik`, `/multfilm-pro-dytynu`) и юридические экраны (`/oferta`, `/konfidentsiynist` — финальные тексты в [LEGAL_HANDOFF.md](LEGAL_HANDOFF.md)).
   - После согласования всех публичных экранов вернуть редакторам управление главной страницей через Payload `HomeTemplate` (сейчас [src/app/(site)/page.tsx](../src/app/(site)/page.tsx) рендерит `<HomeRedesign />` напрямую для обеих локалей).

## Локальная проверка и технические заметки

- Сначала поднять PostgreSQL: `npm run db`, затем запустить dev-сервер: `npx next dev -H localhost -p 3037` (локальные URL: `http://localhost:3037/`, `/ru`, `/svyatyj-mykolaj`, `/kazka`, `/ozhyvyty-foto`, `/tsiny`, `/blog`, `/create/...`, `/my-orders`).
- Проверка типов: `npm run typecheck`. В `src/` должно быть **0 ошибок** (в репозитории есть только старые несвязанные ошибки в `scripts/seed-stage-a.ts` и `scripts/seed-storybook.ts`).
- Скриншоты через Playwright CLI на этой машине делать с флагом `--channel=chrome` (встроенный `chrome-headless-shell` не установлен).
- Не запускать `npm run build` поверх работающего `next dev` (ломает `.next`).
- В `src/app/globals.css` кастомные классы (`.btn-primary`, `.btn-secondary`, `.tactile-card`) обязательно держать внутри `@layer components`, иначе они перебивают Tailwind v4 утилиты (`hidden lg:inline-flex`).
- Локальные правки в PostgreSQL (`services.fallback_image_url = '/samples/photo_animation_cover.webp'` и перевод 6 английских строк `uk`-локали `ozhyvyty-foto`) при выкатке на production нужно синхронизировать и в прод-БД (через админку Payload или SQL).
- Изменения редизайна на production пока не выкатывались.
