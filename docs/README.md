# 🎁 VideoVitannya — Платформа персонализированных интернет-подарков

> **Статус проекта (2026-11-24):** веб-платформа **VideoVitannya** ([https://videovitannya.com.ua/](https://videovitannya.com.ua/)) в корне репозитория (`src/`, `engine/`, `public/`, `assets/`) на стеке **Next.js 16.2.6 (App Router) + React 19 + TypeScript + Tailwind v4 + Payload CMS 3.84.1 + единый PostgreSQL 16 (Docker `videovitannya-db:5556`) + Plata by mono** стала основным проектом в репозитории [`xplay23/congratulations-land`](https://github.com/xplay23/congratulations-land) (предыдущий статический Vue-лендинг сохранён в архивной ветке `legacy-vue-site`). Платформа прошла живое E2E-тестирование видео со Святым Николаем и сказок PDF, получила прод-контейнеризацию (`Dockerfile`, `deploy/compose.production.yaml`), consent-aware Google Analytics, **обновлённую витрину и живые демонстрации**, двуязычной SEO-маршрутизацией (`/` для UA и `/ru/...` для RU), отдельными страницами услуг, ценами, юридическими страницами и блогом. **Этапы А, Б, 22 блока конструктора страниц, Этап Г (единый PostgreSQL 16 со схемой `app`), Видео-студия / конструктор видео-шаблонов, адаптация сказок PDF в Payload CMS и апгрейд пайплайна сказок (S2ED + BookAgent + MM_StoryAgent: `motifOwnershipLock`, `STYLE-ONLY` cover ref, Identity-Aware Vision QA с Best-of-2, Sequence Director TCC, child-safety) полностью завершены.** **Следующие шаги — токенный слой (`src/styles/tokens.css`), переработка визуального дизайна (`DESIGN.md`) и полный аудит логики приложения** — см. [docs/PAYLOAD_CMS_MIGRATION.md](file:///g:/WwW/work/gifts-project/docs/PAYLOAD_CMS_MIGRATION.md) и [docs/STAGE2_STORYBOOK_EVALUATION.md](file:///g:/WwW/work/gifts-project/docs/STAGE2_STORYBOOK_EVALUATION.md). Старые длинные черновики вынесены в `_research/_archive/`.

---

## 1. Суть проекта и бизнес-модель

Мы создаём онлайн-платформу персонализированных цифровых подарков с использованием ИИ — **VideoVitannya** (`videovitannya.com.ua`).  
- **Стартовый рынок:** Украина.
- **Языки и SEO-маршрутизация:** украинский (**UA** на каноническом корне `/...`, `308`-редирект с `/uk/...`) и русский (**RU** на отдельных URL `/ru/...` через [src/middleware.ts](file:///g:/WwW/work/gifts-project/src/middleware.ts) и [src/lib/locale.ts](file:///g:/WwW/work/gifts-project/src/lib/locale.ts) с SSR `<html lang="ru">`, локализованными метаданными, `canonical`, `hreflang` `uk` / `ru-UA` / `ru` / `x-default` и [src/app/sitemap.ts](file:///g:/WwW/work/gifts-project/src/app/sitemap.ts)).
- **Единая механика для клиента (видео и сказки):** пользователь заполняет быструю персонализацию (или общается со встроенным ИИ-агентом) → запускает генерацию (исходные фото удаляются из временного хранилища сразу после отработки пайплайна) → просматривает **превью** (пониженное качество + водяной знак; по явной кнопке можно подправить детали с лимитом ИИ-попыток) → указывает Email и оплачивает через **Plata by mono** → получает и сразу смотрит/скачивает на странице заказа готовый чистый HD 720p MP4 (inline-стриминг с HTTP `Range` `206` без превью-водяного знака и без технических меток) или печатный PDF (хранится 30 дней в `/my-orders`, дублируется на Email и в Telegram).

### Продуктовая линейка (Дорожная карта)

| Этап | Продукт | Ключевые особенности | Статус |
| :---: | :--- | :--- | :--- |
| **Этап 1 (MVP)** | **Персонализированные видеопоздравления** | Короткий динамичный формат (~`46–47 с`, `720p`) от **Святого Николая** (первая услуга и первый демо-ролик на витрине; далее — Дед Мороз). Персонализация: `{имя}` (`2–15` симв.) + `{обращение в речи}` (UA и RU в `video/pipeline.ts`), `{пол}` (обязательный выбор), `{возраст}` (`1–14` или без возраста), `{достижение}` (до `90` симв.), `{фото}` (врезка на страницу Книги с живым превью) + памятка родителям про подарок к видео. Озвучка **ElevenLabs** (`NOpBlnGInO9m6vDvFkFC`), сборка на CPU (`FFmpeg + Pillow`), обновлённые демо `demo_video_uk.mp4` (`Андрійко, 6 років, пішов до школи, 47 с`) и `demo_video_ru.mp4` (`Андрей, 6 лет, пошёл в школу, 46 с`). | **Проверено вживую; готово** |
| **Этап 2** | **Персонализированная сказка (PDF)** | Конструктор `3+2` шага (обязательные вид/пол питомца, родство/условный пол родственника, пол друга, кнопка «Пропустить шаг» на Шагах 4–5), динамическая цена из `Services` в Payload CMS (по умолчанию `4–6 стр. = 199 ₴`, `8 стр. = 249 ₴`), 2 режима вёрстки (*Классическая книга* или *Панорамный разворот*), 6 стилей (живописная гуашь/акварель с `antiRipple`, без складки по центру и без *motif bleed*), сжатие иллюстраций в PDF через `sharp` (`JPEG quality: 92, 4:4:4`) + встроенный PDF-просмотрщик на витрине, художественные декорации PDF (`assets/decorations/`, `georgiai.ttf`), 7 миров + 5 арок сюжета, 4-шаговый пайплайн + **S2ED/BookAgent апгрейд** (`gpt-6.2-astra` для текста с child-safety, `gpt-6.2-sol` для Vision-паспорта, S2ED режиссуры с `motifOwnershipLock`, Identity-Aware Vision QA с Best-of-2 и сквозного Sequence Director TCC, cover `STYLE-ONLY` референс), **2-этапная генерация** (`MAX_PREVIEW_ORDERS_PER_SESSION=3`). | **Отлажено вживую (`codex` аудит пройден); далее — редизайн** |
| **Этап 3** | **Оживление фото** | Превращение архивных или семейных фотографий в живые эмоциональные видеосцены. | **Следующий этап (после отладки Этапов 1–2)** |
| **Этап 4** | **Персонализированные песни и открытки** | Генерация поздравительных песен с именем и историей получателя, интерактивные открытки. | Запланировано |

### Архитектура платформы (`src/`, `engine/`, `public/`, `assets/`, `package.json`)
- **Движок, БД, SEO и оплата:** **Next.js 16.2.6 (App Router) + React 19** (`npm run db`, `npm run dev`, `npm run typecheck`, `npm run generate:importmap`, `npm run seed:stage-a`, `npm run seed:stage-b`, `npm run seed:video`, `npm run seed:storybook`) + **единый `PostgreSQL 16`** (`docker-compose.dev.yml`): схема `public` для `Payload CMS 3.84.1` (настройки ИИ/ElevenLabs, промпты, каталог, цены, производство видео и сказок, страницы, блог) и изолированная схема `app` (`pg` Pool в [src/lib/db.ts](file:///g:/WwW/work/gifts-project/src/lib/db.ts)) для заказов, транзакций **Plata by mono**, OTP/Telegram-токенов и аналитики (`node:sqlite` полностью удалён). SEO-роутинг `/ru/...` (`middleware.ts`, `locale.ts`, `sitemap.ts`) + выдача чистых MP4/PDF по `access_token` / верифицированной email-сессии (`30` дней хранения) с inline Range-стримингом HD видео (`?inline=1`, `206 Partial Content`).
- **Админка (`/admin`, Этапы А, Б, 22 блока конструктора и Этап Г завершены; пройдено 94/94 E2E-проверок):** единая Payload-нативная панель (`Payload CMS 3.84.1 + PostgreSQL 16`, русский интерфейс по умолчанию + `RU | UA`, локализация `uk`/`ru` с двунаправленным переводом `RU ↔ UA`, дизайн-система `domainer-platform` / Payload). Легаси `/admin/tariffs`, `Faqs`, `AdminLoginView` и `node:sqlite` удалены: каталог услуг (включая цены/тиры и свободную область конструктора `extraBlocks`), вариации видео, живые примеры, нелокализуемые отзывы (текст+фото и Instagram embed), блог (`Posts`/`PostCategories`/`Authors` с `PostAiButtons`/`PageSeoButton`), конструктор страниц (`Pages`) и обязательный шаблон главной (`Шаблоны → Главная страница`, всего 22 блока конструктора), вложенное меню (`HeaderNav`/`FooterNav`) и 9 глобалов настроек (включая `AiEconomics` с автообновлением цен из LiteLLM и курса НБУ). Кастомными оставлены только операционные `Дашборд` и `Заказы`. Кэши контента, цен, лимитов и ИИ-настроек мгновенно инвалидируются между всеми route-бандлами Next.js через `globalThis.__videovitannyaCacheVersions` ([cms-cache.ts](file:///g:/WwW/work/gifts-project/src/lib/cms-cache.ts)); Next.js читает параметры ИИ/ElevenLabs через `getCmsAiConfig()` и передаёт уже синтезированные `.mp3` в stateless Python-сборщик `assemble_pilot.py`.
- **Возврат за заказом и доставка:** вход в `/my-orders` без паролей (6-значный OTP-код + одноразовая magic-ссылка на Email), плюс кнопка **«Надіслати в Telegram»** (`sendDocument`/`sendVideo` для файлов `<= 48 МБ` и защищённая кнопка прямого скачивания для `> 48 МБ`).
- **Рендер видео на сервере:** не требует GPU — фиксированные сцены кэшируются заранее, а на заказ генерируются 3 персональные реплики ElevenLabs + локальная врезка фото и FFmpeg-сборка (~`18 с`).
- **Приватность фото:** EXIF-метаданные удаляются через `sharp` при загрузке, согласие подтверждается отдельно для фото ребёнка и фото родственника (`companionConsent`), а исходные файлы фото удаляются сразу внутри пайплайна по завершении обработки (дополнительно работает TTL-очистка).
- **Встроенный ИИ-агент:** помогает клиенту с выбором подарка, формулировками достижения (лимиты `25–90` символов), кличним відмінком UA и идеями сюжета сказки (промпт `assistant-system` редактируется в Payload).

### Ближайшие шаги и идеи роста
1. **Семантическая токенная система (`src/styles/tokens.css`, остаток Этапа В) и полная переработка визуального дизайна платформы под корень (`DESIGN.md`)** поверх блочной архитектуры и единого PostgreSQL 16 (Этапы А, Б, 22 блока конструктора, Этап Г, Видео-студия, адаптация сказок PDF и S2ED/BookAgent апгрейд пайплайна сказок уже завершены — см. [docs/PAYLOAD_CMS_MIGRATION.md](file:///g:/WwW/work/gifts-project/docs/PAYLOAD_CMS_MIGRATION.md)).
2. **Полный аудит логики приложения:** комплексно проверить формы, API-валидации, пайплайны, права доступа, edge-кейсы и связки между шагами (чтобы заранее отловить скрытые логические дыры по аналогии с кейсом питомца/родственника).
3. **Прод-инфраструктура и доп. тесты стилей:** подключить реальный Email-транспорт (`RESEND_API_KEY` или `SMTP_*`), проверить прод-webhook Plata by mono и прогнать дополнительные тестовые сцены (`динозавры` и др.) в `StorybookStyleTester` *(зафиксированные ранее *motif bleed*, 3D-парус и геометрия лейки уже решены и подтверждены живым `codex`-аудитом)*.
4. Спроектировать и собрать услугу **«Оживление фото»** (Этап 3), затем песни и открытки (Этап 4).
5. *(Дальняя перспектива):* апселл **«Озвученная видео-сказка»** (по мотивам `MM_StoryAgent` на базе нашего ElevenLabs + FFmpeg) и **карусели в соцсетях** из готовых сказочных разворотов.

---

## 2. Текущий воркфлоу производства видео (Этап 1)

1. **Подготовка в чате (Агент + Пользователь):**
   - Продумываем сюжет, структуру, темп монтажа и список шотов ([docs/STORYBOARD_V1.md](file:///g:/WwW/work/gifts-project/docs/STORYBOARD_V1.md)).
   - Готовим консистентные стартовые кадры (`video-pipeline/keyframes/`), motion-промпты и аудио-скрипты (RU / UA).
2. **Генерация видео в браузере (Пользователь в Google Flow):**
   - Пользователь загружает стартовые кадры и motion-промпты в **Google Flow** (**Veo 3.1 Lite**, `8s`).
   - **Ограничение №1 — длительность `8 секунд`:** лишние секунды и моменты с артефактами подрезаются при монтаже.
   - **Ограничение №2 — фильтр по именам святых:** в промптах для видеогенератора **запрещено** упоминать имена святых (*Святой Николай*, *Saint Nicholas*, *Nicholas*) и специфические названия облачения; внешность описывается нейтрально по стартовой картинке.
3. **Монтаж, озвучка и авто-персонализация (`video-pipeline/scripts/assemble_pilot.py`):**
   - **ElevenLabs:** весь ролик озвучивается одним голосом (`NOpBlnGInO9m6vDvFkFC`, `eleven_v4`), а видео-шоты подгоняются и подрезаются точно под движение губ и длину речи (`detect_speech_end` / `find_pauses_and_end`, динамическая длина шота `03` без лишних открытий рта после окончания приветствия и авто-поджатие паузы только для длинных кастомных UA `line_03.mp3 > 6.5 с`) без нейросетевого lip-sync.
   - **Локальный композитинг фото/текста (`Pillow + FFmpeg`):** в шот `04b` на чистую страницу книги врезаются фото (авто-подгонка кропа через `ImageOps.fit` под квадратную рамку), рамка и отмасштабированное имя (с кроссплатформенным фолбэком шрифта на `assets/fonts/georgiai.ttf`); фоновая музыка Suno автоматически приглушается под речь (`sidechaincompress` с `apad=whole_dur`). Временная директория `build/work_<tag>` автоматически удаляется после сборки (если не передан `--keep-work`).
   - **CLI-запуск под заказ:** скрипт принимает `--lang {ru,uk}`, `--tag`, `--name`, `--photo`, `--custom-audio`, `--out` и `--keep-work` (при запуске без аргументов собирает базовые пилоты `RU v9` и `UA v2`).

---

## 3. Стилистические референсы

В отличие от затянутых 5–8-минутных диалоговых роликов (разобранных ранее в `_research/_archive/legacy_docs/`), короткие ролики ориентируются на **современный премиальный Reels-монтаж**:
1. **Нарративный кинореализм — [@cottontail.cb / "Christmas at the Grand Hotel"](https://www.instagram.com/reel/DfDIcWiPGRR/)**
2. **Сказочная атмосферность — [@seasonoftales / "Christmas Train & Christmas City"](https://www.instagram.com/reel/De-cnPLp3Zi/)**

Подробнее концепция короткого формата расписана в **[docs/SHORT_VIDEO_CONCEPT.md](file:///g:/WwW/work/gifts-project/docs/SHORT_VIDEO_CONCEPT.md)**.

---

## 4. Навигация по файлам репозитория

### Корень, документация (`docs/`) и видео-пайплайн (`video-pipeline/`, `Этап 1`)
- [AGENTS.md](file:///g:/WwW/work/gifts-project/AGENTS.md) — правила промптинга для Google Flow, пайплайна ElevenLabs/FFmpeg и гигиены контекста (`> 500 КБ` → `/compact`).
- [docs/PAYLOAD_CMS_MIGRATION.md](file:///g:/WwW/work/gifts-project/docs/PAYLOAD_CMS_MIGRATION.md) — архитектура `Payload CMS 3.84.1 + PostgreSQL 16` (Этапы А и Б + 22 блока конструктора завершены), принцип Payload-first, автообновление `AiEconomics` и ТЗ для **Этапа Г (полный отказ от SQLite)** и остатка Этапа В (`tokens.css`).
- [docs/SHORT_VIDEO_CONCEPT.md](file:///g:/WwW/work/gifts-project/docs/SHORT_VIDEO_CONCEPT.md) — рабочая концепция и матрица коротких поздравлений (Святой Николай / Дед Мороз).
- [docs/STORYBOARD_V1.md](file:///g:/WwW/work/gifts-project/docs/STORYBOARD_V1.md) — сценарий, тайминги и чистые motion-промпты первого пилота.
- [video-pipeline/scripts/assemble_pilot.py](file:///g:/WwW/work/gifts-project/video-pipeline/scripts/assemble_pilot.py) — параметризованный скрипт автоматической сборки роликов RU/UA (`FFmpeg + Pillow`, CLI-флаги `--lang`, `--tag`, `--name`, `--photo`, `--custom-audio`, `--out`, `--keep-work`).
- `video-pipeline/videos/` (`10` исходников `720p`), `video-pipeline/audio/` и `video-pipeline/audio_ua/` (базовые реплики + `bgm_suno.mp3`), `video-pipeline/keyframes/` (`10` стартовых PNG), `video-pipeline/refs/character_sheet.jpg` — чистые исходные ассеты и озвучка пайплайна (**отслеживаются в Git**); `video-pipeline/build/` и `video-pipeline/output/` — временные файлы сборки и готовые рендеры (**исключены из Git через [.gitignore](file:///g:/WwW/work/gifts-project/.gitignore)**).
- [package.json](file:///g:/WwW/work/gifts-project/package.json) в корне репозитория — скрипты платформы (`npm run dev`, `npm run build`, `npm run typecheck`, `npm run lint`).

### Исследования и архив (`_research/` — исключено из Git через [.gitignore](file:///g:/WwW/work/gifts-project/.gitignore))
- [docs/STAGE2_STORYBOOK_EVALUATION.md](file:///g:/WwW/work/gifts-project/docs/STAGE2_STORYBOOK_EVALUATION.md) — сравнение 8+ open-source генераторов и инструментов (раунды 1 и 2), единый русский бенчмарк (6 страниц, Мила и Огонёк), выбор архитектуры (`Next.js + Plata by mono`, панорамные развороты, 3-шаговый писательский пайплайн RU/UA).
- `_research/story-spark-ai/`, `_research/storyspark-clickermonkey/` — локальные тестовые стенды Этапа 2.
- `_research/_archive/` — старые 5–8-минутные сценарии и референсы (`legacy_docs/`, `our_poject/`, `assets/`, `nikolai/`, `our_videos/`, `our_shots/`, `videos/`, `shots/`).
