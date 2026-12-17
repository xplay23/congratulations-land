# Передача работы над редизайном VideoVitannya

Обновлено 2 декабря 2026 года.

## Общая задача

Полностью обновить публичный фронт VideoVitannya в едином тёплом тактильном стиле ([DESIGN.md](../DESIGN.md)). **Все публичные экраны сайта (UA `/` и RU `/ru`) полностью переведены на новую дизайн-систему**: главная (с подключённым управлением из Payload `HomeTemplate` + `StorybookStyles` по Варианту А, без миграций БД), все страницы услуг (3 активные + 4 будущих формата), цены, блог, инфостраницы, шапка, футер, все 3 формы заказа (`/create/*`), страницы заказов и личный кабинет (`/orders/[id]`, `/photo-orders/[id]`, `/my-orders`), а также брендированная страница 404. Старые тёмно-фиолетовые экраны и неиспользуемые legacy-компоненты (`HomePageClient.tsx`, `VisualOptionCards.tsx`) полностью удалены. Юридические тексты и проверка коммерческого запуска идут параллельным треком ([LEGAL_HANDOFF.md](LEGAL_HANDOFF.md)).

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

5. **Формы заказа, страницы заказов, кабинет и 404 (UA + RU):**
   - **Общие тактильные примитивы форм ([FormTactileVisuals.tsx](../src/components/FormTactileVisuals.tsx)):** лаконичные бейджи пола (`♂` / `♀`, `GenderIconBadge`), цветные мини-иллюстрации похвал (`TactilePraiseVisual`), режимов движения фото (`TactileMotionVisual`), настроений/миров/сюжетов (`TactileStorybookVisual`), типов спутников, видов питомцев, членов семьи и игрушек (`TactileCompanionTypeVisual`, `TactilePetSpeciesVisual`, `TactileFamilyRelationVisual`, `TactileToyPresetVisual`), живой интерактивный портрет героя (`StorybookHeroPreview`), индикатор возраста (`TactileAgeVisual`), зона загрузки (`TactilePhotoUploadVisual`), прогресс-бар (`WizardProgress`) и светлый лайтбокс (`TactileLightbox`).
   - **Форма видео от Святого Николая (`/create/video`, `/ru/create/video` — [DynamicVideoForm.tsx](../src/components/DynamicVideoForm.tsx), [page.tsx](../src/app/(site)/create/video/page.tsx)):** открытый 3-шаговый мастер (динамическая группировка `VideoTemplates.formFields` из Payload без изменения схемы БД): Шаг 1 — текстовый выбор языка, `♂`/`♀`, имя + звательная форма, возраст; Шаг 2 — 6 цветных карточек похвалы + живой текст реплики; Шаг 3 — интерактивный макет «Книги добрых дел» с drag-and-drop загрузкой, согласием и CTA без цены («Создать бесплатное превью →»).
   - **Форма именной сказки PDF (`/create/storybook`, `/ru/create/storybook` — [page.tsx](../src/app/(site)/create/storybook/page.tsx)):** открытый 4+2-шаговый мастер в палитре Warm Butter: Шаг 1 — ребёнок; Шаг 2 — 2 вкладки («По фото ребёнка» или «Собрать без фото» с живым `StorybookHeroPreview` с крупной радужкой и сменой волос/глаз/очков); Шаг 3 — вёрстка + 6 стилей из `StorybookStyles` со светлым лайтбоксом (без зума на ховере); Шаг 4 — цветные карточки настроения/миров/сюжетов + объёмы + вилка («Добавить спутника и детали» / «Создать бесплатное превью →»); Шаги 5–6 — спутник с цветными иконками питомцев/родных и игрушки с тёплой кнопкой «Пропустить шаг».
   - **Форма оживления фото (`/create/photo-animation`, `/ru/create/photo-animation` — [PhotoAnimationOrder.tsx](../src/components/PhotoAnimationOrder.tsx)):** 2-шаговый мастер в палитре Soft Sage (загрузка фото + 4 цветные карточки движения → сводка + Email OTP + `PriceTicket` + холд Plata by mono).
   - **Страницы заказов и личный кабинет:**
     - `/orders/[id]` ([page.tsx](../src/app/(site)/orders/[id]/page.tsx)) — светлые состояния генерации, превью/редактирования текста сказки/оплаты с `PriceTicket`, оплаченного HD-видео/PDF с контрастной небесно-голубой кнопкой Telegram и полноширинными нижними блоками совета/реплик, а также recovery-экрана;
     - `/photo-orders/[id]` ([PhotoAnimationOrder.tsx](../src/components/PhotoAnimationOrder.tsx), inline-стриминг `?inline=1` в [asset/route.ts](../src/app/api/photo-animation/[id]/asset/route.ts)) — состояния генерации, холда, сравнения вариантов с пастельной кнопкой бесплатного повтора, готового 1080p-видео и Telegram;
     - `/my-orders` ([page.tsx](../src/app/(site)/my-orders/page.tsx), `childName` в [my-orders/route.ts](../src/app/api/my-orders/route.ts)) — открытый Email OTP-вход и светлый список заказов с фильтрами, тактильными иконками продуктов и именем ребёнка.
   - **Страница 404 ([not-found.tsx](../src/app/(site)/not-found.tsx)):** двуязычная страница в стиле `DESIGN.md` с иллюстрацией книги-компаса и быстрыми карточками трёх подарков.

6. **Управление главной из Payload `HomeTemplate` и `StorybookStyles` (Вариант А, без миграций БД) + финальные правки:**
   - [src/app/(site)/page.tsx](../src/app/(site)/page.tsx) загружает `getCmsHomeTemplate(locale)`, `getCmsServices(locale)`, `getStorybookPublicConfig()` вместе с `Showcases`, `Reviews` и `Posts`.
   - [HomeRedesign.tsx](../src/components/HomeRedesign.tsx) подставляет из `HomeTemplate` заголовки и тексты Hero (с автоматическим `HandUnderline`), первый блок «Преимущества» (`features`) в 4-карточную полосу доверия под Hero, Шаги (`StepsBlock`), Приватность (`PrivacyTrustBlock`), Отзывы (`ReviewsBlock` с `mode`/`limit`), FAQ (`FAQBlock`), Блог (`BlogGridBlock`), финальный CTA (`CTABlock`), сезонные баннеры (`BannerBlock` сверху) и любые дополнительные блоки конструктора перед CTA (`RenderBlocks`), а 6 плиток стилей сказок тянет напрямую из `StorybookStyles`.
   - 3 карточки подарков в Hero ведут напрямую на страницы услуг (`/svyatyj-mykolaj`, `/kazka`, `/ozhyvyty-foto` и `/ru/...`).
   - В [SiteFooter.tsx](../src/components/SiteFooter.tsx) убран двойной нижний отступ под строкой копирайта (`pb-6 sm:pb-7`).
   - В локальной БД (`home_template`) синхронизированы утверждённые UA/RU тексты нового дизайна, добавлен блок `features` («Полоса доверия под Hero» / «Смуга довіри під Hero») и удалён устаревший текстовый блок `home_template_blocks_text`.
   - Проведён полный автоматический аудит всех 30 страниц (15 UA + 15 RU) и статический скан переводов: **100% паритет UA/RU**, 0 ошибок консоли, 0 битых изображений, 0 переполнений.

## Деплой редизайна на production

> **Статус на 2026-12-03:** ветка `main` запушена в `origin/main`, а **данные в боевом Payload CMS (`https://videovitannya.com.ua`) УЖЕ синхронизированы по REST API** (повторно переносить их в БД **не нужно**):
> - `globals/home-template` (`uk` и `ru`, по 10 секций) — перенесены утверждённые тексты нового дизайна, добавлен блок `features` под Hero, удалён устаревший блок `text`, боевой `meta` сохранён;
> - `storybook-styles` (все 6 стилей) — залиты обновлённые `stylePrompt`, `mediumRuleOverride` и `negativeRulesOverride`;
> - `globals/storybook-config` — обновлён `promptDirectorSystem` (убран `2D painterly`-перекос);
> - `services` (`ozhyvyty-foto`) — украинские тексты на проде уже актуальны; `fallbackImageUrl` оставлен `/samples/concept_photo.webp` (в новом билде `concept_photo.webp` и `photo_animation_cover.webp` побайтово идентичны; при желании после выкатки образа можно переключить на `/samples/photo_animation_cover.webp`).

3 декабря 2026 года на production развёрнут образ `videovitannya-platform:db2977d` из `origin/main`. Обновлён сервис `web`, контейнер прошёл проверку здоровья. Миграции не запускались, `PAYLOAD_DB_PUSH=false`.

- Рабочая конфигурация Compose находится в `/opt/videovitannya/platform-config`. Compose использует `--env-file .env.production --env-file release.env -f compose.yaml`. Предыдущий образ `videovitannya-platform:a2dd0b2` и его конфигурация `release.env.before-db2977d` сохранены.
- При замене контейнера Traefik кратковременно отвечал `404` после перехода контейнера в `healthy`. Первое переключение откатилось. Повторная выкатка прошла после ожидания публичного `200` на главной.
- Проверены главные страницы двух языков, страницы услуг, формы заказа, личный кабинет, цены, блог и два медиафайла. Страница `/404` вернула ожидаемый статус `404`. В Payload проверены блок преимуществ на русской главной и список из шести стилей сказок.

## Сравнение стилей сказки по фотографии

17 декабря 2026 года блок проверен локально на `/kazka` и `/ru/kazka`. В разделе 03 перед сравнением форматов книги [StoryPortraits](../src/components/StoryPortraits.tsx) показывает фотографию и один из шести рисунков. [Оформление и анимация](../src/components/StoryPortraits.module.css) адаптируются к ширине экрана. На телефоне оба портрета остаются рядом, а миниатюры занимают два ряда.

Пока блок виден, рисунок меняется каждые четыре секунды. При включённом ограничении движения показ начинается на паузе. Нажатие на миниатюру, свайп или увеличение рисунка останавливает автосмену. Возобновить её можно кнопкой рядом со ссылкой на конструктор.

### Замена изображений

В [public/samples/portraits](../public/samples/portraits/) лежат семь WebP шириной 960 пикселей. Файл `original.webp` содержит исходный портрет 3:4, который на странице кадрируется до квадрата. Для каждой квадратной иллюстрации имя файла совпадает с идентификатором стиля в `GET /api/config/storybook`.

| Стиль | Файл |
|---|---|
| 3D-анимация | `3d_pixar.webp` |
| Акварель | `watercolor.webp` |
| 2D-мультфильм | `2d_animation.webp` |
| Пластилин | `claymation.webp` |
| Книжная сказка | `folk_storybook.webp` |
| Карандаш и пастель | `pencil_gouache.webp` |

При смене героя замените весь комплект и проверьте описание фотографии. Миниатюры используют те же файлы. Список портретов задан в компоненте вручную. При изменении идентификатора в Payload обновите поле `slug` в массиве `portraits` и имя файла вместе.

### Проверка перехода в конструктор

1. На обеих языковых версиях выберите каждую миниатюру и сверьте параметр `style` в ссылке заказа с каталогом. Например, для акварели на русской странице ссылка ведёт на `/ru/create/storybook?style=watercolor`.
2. Перейдите по ссылке и проверьте выбранный стиль в [форме заказа](../src/app/(site)/create/storybook/page.tsx). Если идентификатор отсутствует в каталоге, форма выберет стиль по умолчанию или первый доступный.
3. На телефоне проверьте свайп в обе стороны, увеличение и закрытие рисунка. После ручного выбора подождите больше четырёх секунд и убедитесь, что стиль остался прежним.

## Публикация примеров сказок

В Payload откройте «Каталог → Примеры», выберите тип «Сказка (PDF)» и загрузите PDF через поле «Файл видео/PDF». Если оставить «Исходники разворотов» пустыми, браузер покажет локальный PDF с оригинальной вёрсткой. Для внешнего PDF доступна ссылка на файл.

Для интерактивных разворотов загрузите подготовленные к публикации обложку и иллюстрации в «Медиа». Вставьте в «Исходники разворотов» JSON следующего формата. Для готового результата генерации берите заголовки и текст из `pages` и используйте ссылки на опубликованные копии изображений. Порядок массива задаёт порядок разворотов.

```json
{
  "coverImage": "/api/media/file/sample-cover.webp",
  "pages": [
    {
      "heading": "Глава первая",
      "text": "Текст первой страницы.",
      "image": "/api/media/file/sample-page-1.webp"
    }
  ]
}
```

Поле публичное. В него входят только согласованные для витрины материалы. Пароли, внутренние пути и ссылки выдачи заказов в него не добавляются. Для встроенных PDF, уже связанных со статическими исходниками, развороты сохраняются при совпадении пути PDF.

## Повторный деплой

Поддерживаемая команда на VPS после публикации кода в `origin/main`:

```bash
bash /opt/videovitannya/bin/deploy.sh main
```

Для первого запуска выполните `install -D -m 0755 deploy/deploy.sh /opt/videovitannya/bin/deploy.sh` из проверенной копии репозитория на VPS. Вместо `main` можно передать хеш коммита из этой ветки. Команда собирает отдельный образ, обновляет `web` и `video-worker`, проверяет готовность контейнеров и публичные маршруты, затем фиксирует релиз. При сбое возвращается предыдущий образ. Для коммитов с изменениями только в документации отдельный деплой не требуется.

В рабочем `/opt/videovitannya/platform-config/compose.yaml` зарегистрирован сервис `video-worker` из [production Compose](../deploy/compose.production.yaml). Воркер использует тот же образ, PostgreSQL и тома, что и `web`. Таблица `app.video_jobs` создаётся при старте. Лимит памяти воркера составляет 3 ГиБ и задаётся через `VIDEO_WORKER_MEMORY`.

Перед первым релизом с полем «Исходники разворотов» примените [добавочную миграцию](../deploy/sql/storybook-showcase-source.sql) к рабочей базе. Команду запускайте из копии репозитория на VPS.

```bash
docker exec -i videovitannya-platform-db-1 sh -c 'exec psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < deploy/sql/storybook-showcase-source.sql
```

Миграция повторяема. Поле допускает пустое значение, поэтому существующие записи и предыдущий образ совместимы с обновлённой схемой. После релиза проверьте `/kazka` и `/ru/kazka`, переключение с PDF на развороты и новый редактор «Исходники разворотов» в Payload.

### Футер, контакты и финальный экран видеозаказа

- В `Настройки → Общие` задаются текст и копирайт футера, ссылки соцсетей и язык каждого аккаунта. Повторные аккаунты одной сети собраны под одной иконкой. Год в копирайте вычисляется по времени Киева, название VideoVitannya задано в коде.
- В конструкторе страницы «Контакты» вводное описание хранится в текстовом блоке. Блок «Форма обратной связи» поддерживает заголовок и подзаголовок для каждой локали. Обращения сохраняются в Payload, а дашборд показывает число необработанных и три последних. Отправка требует серверной проверки токена Cloudflare Turnstile. Локальный dev использует тестовые ключи, если оба значения пусты.
- У неоплаченного видеозаказа скрыта команда скачивания в плеере. Превью формируется в 360p, поверх нового файла наносится крупный водяной знак. Оплаченное видео скачивается в HD 720p. Уже сохранённые превью сохраняют прежний знак.
- В `Настройки → Оплата и заказы` задаются контакты поддержки и тексты для оплаченного видео. Секция Trustpilot включается после добавления ссылки на профиль. Она по умолчанию выключена и доступна только покупателю, у которого доступен готовый файл.

Перед деплоем примените к базе три добавочные миграции: [языки соцсетей](../deploy/sql/2026-12-07-social-account-language.sql), [контактная форма](../deploy/sql/2026-12-07-contact-form.sql) и [настройки заказов](../deploy/sql/2026-12-07-order-feedback.sql). Для формы задайте `TURNSTILE_SITE_KEY` и `TURNSTILE_SECRET_KEY` в production-окружении, а в настройках виджета разрешите домен из `APP_BASE_URL`. Без обоих ключей отправка на production недоступна.

После выкатки выполните из каталога Compose команду для переноса существующего описания контактов в конструктор и добавления блока формы в обе локали:

```bash
docker compose --env-file .env.production --env-file release.env -f compose.yaml \
  exec -T web ./node_modules/.bin/tsx scripts/update-contact-page.ts
```

В Payload проверьте содержимое полей футера в обеих локалях и укажите ссылку Telegram в настройках заказов. Проверьте контакты на `/kontakty` и `/ru/kontakty`, сохранение обращения с капчей и его появление на дашборде, поддержку на оплаченном видео и выдачу MP4.

Журнал сборки хранится в `/opt/videovitannya/releases/<commit>/build.log`. Для долгой сборки из веб-терминала запускайте команду через `nohup` с выводом в файл, чтобы закрытие вкладки не прервало выкладку.

## Очередь и ускорение видеосборки

Очередь работает на production с релиза `cc81388`, оптимизация рендера — с `53f91d1` (6 декабря 2026 года по Киеву). Заказ и запись в `app.video_jobs` создаются одним SQL-запросом. Воркер обрабатывает один видеозаказ за раз. PostgreSQL хранит задачи между перезапусками. На задачу предусмотрено до двух попыток, а временная копия фото удаляется после успешной сборки или окончательного отказа. Заказы, упавшие до подключения очереди, автоматически не перезапускаются. Внутренние ошибки доступны в админке и серверных логах.

Статичные промежуточные клипы хранятся в `/app/storage/video-clip-cache` на общем томе. Ключ учитывает содержимое ассета, параметры клипа и версию сборщика. После правки в админке или замены исходника соответствующий клип пересобирается. Кадры с фото, подписью или длительностью по речи рендерятся для каждого заказа. Кэш ограничен 512 МиБ, старые записи удаляются при сборке. Если кэш недоступен или запись повреждена, клип пересобирается. Для отключения кэша в окружении процесса установите `VIDEO_CLIP_CACHE=false`. Склейка с переходами кодируется в H.264 с `veryfast / CRF 14`.

Два контрольных заказа с ElevenLabs на шаблоне `st-nicholas-room` завершились на production. Время ожидания в очереди в замеры не вошло.

| Замер на VPS | Пустой кэш | Прогретый кэш |
| --- | ---: | ---: |
| Сборка чистого MP4 | 71,0 с | 33,8 с |
| Озвучка, сборка и превью | 80,2 с | 43,4 с |
| Клипы из кэша | 0 из 8 | 8 из 8 |

Оба превью отдались с HTTP 206, входные фото удалились, очередь опустела. Пик памяти воркера составил 1,86 ГиБ при лимите 3 ГиБ, `oom_kill` остался на нуле. Для повторной проверки смотрите запись `Render timings` в логах `video-worker` и счётчики `memory.peak`, `memory.max` и `memory.events` в `/sys/fs/cgroup/` внутри контейнера. `memory.peak` показывает максимум за время жизни контейнера.

## Локальная проверка и технические заметки

- Сначала поднять PostgreSQL: `npm run db`, затем запустить dev-сервер: `npx next dev -H localhost -p 3037` (локальные URL: `http://localhost:3037/`, `/ru`, `/svyatyj-mykolaj`, `/kazka`, `/ozhyvyty-foto`, `/tsiny`, `/blog`, `/create/...`, `/my-orders`).
- Проверка типов: `npm run typecheck`. В `src/` должно быть **0 ошибок** (в репозитории есть только старые несвязанные ошибки в `scripts/seed-stage-a.ts` и `scripts/seed-storybook.ts`).
- Скриншоты через Playwright CLI на этой машине делать с флагом `--channel=chrome` (встроенный `chrome-headless-shell` не установлен).
- Не запускать `npm run build` поверх работающего `next dev` (ломает `.next`).
- В `src/app/globals.css` кастомные классы (`.btn-primary`, `.btn-secondary`, `.tactile-card`) обязательно держать внутри `@layer components`, иначе они перебивают Tailwind v4 утилиты (`hidden lg:inline-flex`).
