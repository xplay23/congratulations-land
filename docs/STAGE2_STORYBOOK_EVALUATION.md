# Этап 2: Сравнение open-source генераторов персонализированных сказок (PDF)

> **Последнее обновление:** 2026-11-24  
> **Статус:** проверены 11+ open-source генераторов и научных фреймворков (включая `BookAgent`, `MM_StoryAgent` и `arXiv:2605.22448v1 S2ED`); целевая платформа **VideoVitannya** (`Next.js 16 + Payload CMS 3.84 + PostgreSQL 16 + Plata by mono`) развёрнута в корне проекта (`src/`, `engine/`, `public/`, `assets/`) и доведена до прод-качества: 6 стилей без шумового зерна (`antiRipple`) и без *motif bleed* (`motifOwnershipLock`), канонический портрет + `STYLE-ONLY` референс обложки, Vision-анализ фото до генерации текста, 4-шаговый пайплайн с child-safety, S2ED-стейтами (`activeEntities`, `continuityState`, `layoutTopology`, `affectiveCue`), Identity-Aware Vision QA с Best-of-2 и сквозным Sequence Director TCC, векторный PDF (`Georgia` + `georgiai.ttf`) с художественными декорациями ([assets/decorations/](file:///g:/WwW/work/gifts-project/assets/decorations)).

---

## 1. Эталонный тестовый промпт (бенчмарк)

Для честного сравнения кандидаты тестируются на одном сюжете и одинаковых моделях OpenAI:
- **Текстовая модель:** `gpt-6-luna`
- **Модель изображений:** `gpt-image-2.5-sunburst-2026-09-08` (`quality: "medium"`, `1024x1024`)
- **Язык и аудитория:** русский (`RU`), дети `5–8` лет (`ageGroup: "6-8"`), `6` страниц
- **Сюжет:** зимняя сказка про любознательную 6-летнюю девочку **Милу** (тёплое бирюзовое пальто, вязаный шарф; добрая, смелая, внимательная и отзывчивая), которая находит на чердаке старый серебряный компас, ведущий в Заснеженный лес чудес, и вместе с маленьким пушистым рыжим лисёнком с белым кончиком хвоста **Огоньком** помогает зажечь потухший маяк северного сияния.

---

## 2. Проверенные проекты

### A. `ronisarkarexe/story-spark-ai` (локальный форк в `_research/story-spark-ai/`)
- **Исходный стек:** React + Redux + Vite (`4001`), Express + TypeScript (`5000`), MongoDB (`27017`, контейнер `story-spark-mongo`).
- **Что умеет «из коробки»:** в основном социальная платформа коротких историй; страница `/stories` через `generate-model` отдаёт только 2 коротких текста и 1 обложку (`Style: cinematic, detailed`). На бэкенде есть отдельные модули `story_visualizer` и `chapter_illustration` (5 стилей: `realistic`, `illustration`, `cartoon`, `watercolor`, `sketch`), но к основному UI они не подключены.
- **Проблемы в оригинале при локальном развёртывании:**
  - жёсткая привязка к Gemini (`gemini-2.5-flash` и др.), 429 rate limiter на локальном IP, обязательная email-OTP верификация, баг редиректа после логина и `404` на части dashboard-маршрутов.
- **Что добавлено для теста (внутри `_research/story-spark-ai/`):**
  - перевод всех AI-вызовов на OpenAI (`gpt-6-luna` + `gpt-image-2.5-sunburst-2026-09-08`, `medium`), локальный обход OTP/rate-limit и фикс маршрутов;
  - новый endpoint `POST /api/v1/ai_model/generate-storybook` (генерирует `styleGuide`, обложку и структурированные `N` страниц с отдельными `imagePrompt` и concurrency `3`);
  - обновлены [export.service.ts](file:///g:/WwW/work/gifts-project/_research/story-spark-ai/frontend/src/services/export.service.ts) и шрифты `BookGeorgia` ([georgia.ttf](file:///g:/WwW/work/gifts-project/_research/story-spark-ai/frontend/public/fonts/georgia.ttf), [georgiab.ttf](file:///g:/WwW/work/gifts-project/_research/story-spark-ai/frontend/public/fonts/georgiab.ttf)) для многостраничной кириллической вёрстки A4 и пропорциональных изображений;
  - скрипт [generate_russian_storybook_pdf.ts](file:///g:/WwW/work/gifts-project/_research/story-spark-ai/scripts/generate_russian_storybook_pdf.ts).
- **Результат теста:**
  - PDF: [mila-i-mayak-severnogo-siyaniya.pdf](file:///g:/WwW/work/gifts-project/_research/story-spark-ai/exports/mila-i-mayak-severnogo-siyaniya.pdf) (7 стр., портрет A4)
  - JSON и PNG: [story.json](file:///g:/WwW/work/gifts-project/_research/story-spark-ai/exports/mila-i-mayak-severnogo-siyaniya/story.json)
  - Плюсы: цельная мягкая **акварельно-гуашевая** стилистика без коллажей и сплитов, высокая визуальная консистентность героини (две косички, бирюзовое пальто, малиновый шарф) и лисёнка на всех 7 кадрах, живой литературный текст (~95–110 слов/стр. + заголовки глав).
  - Минусы: нашлась 1 падежная опечатка LLM на стр. 3 (`«вёл Мила»` вместо `«вёл Милу»`); нет пошагового редактора/перегенерации отдельных страниц в UI.

### B. `ClickerMonkey/StorySpark` (локальный стенд в `_research/storyspark-clickermonkey/`)
- **Исходный стек:** React + Wouter + shadcn/Radix (`VITE`), Express (`5005`), PostgreSQL + Drizzle ORM (`5433`, контейнер `storyspark-cm-pg`), OpenAI + Replicate, WebSockets, `jsPDF`.
- **Что умеет «из коробки»:** специализированный **5-шаговый конструктор детских иллюстрированных книг**:
  1. Ввод деталей (название, сеттинг, персонажи, сюжет, возрастная группа `3-5`/`6-8`/`9-12`, число страниц `5–50`, `storyGuidance`)
  2. `expandSetting` + ручное утверждение/редактирование
  3. `extractCharacters` + карточки персонажей + утверждение
  4. Генерация текста по страницам (`generateStoryText`) + ревью и ревизии
  5. Генерация Core Image + картинок для всех страниц, точечная перегенерация **одной страницы** с кастомным промптом, история версий картинок (`image-history-dialog`), полноэкранный ридер и альбомный PDF-буклет (`pdf-export.tsx`).
- **Что потребовалось для локального запуска на Windows:**
  - [server/db.ts](file:///g:/WwW/work/gifts-project/_research/storyspark-clickermonkey/server/db.ts) — переключён с `@neondatabase/serverless` на стандартный `pg` + `drizzle-orm/node-postgres`;
  - [server/index.ts](file:///g:/WwW/work/gifts-project/_research/storyspark-clickermonkey/server/index.ts) — добавлен `dotenv/config` и отключён `reusePort: true` на Windows;
  - [server/services/openai.ts](file:///g:/WwW/work/gifts-project/_research/storyspark-clickermonkey/server/services/openai.ts) и [server/services/imagePromptGenerator.ts](file:///g:/WwW/work/gifts-project/_research/storyspark-clickermonkey/server/services/imagePromptGenerator.ts) — поддержка `OPENAI_MODEL` / `OPENAI_IMAGE_MODEL` / `OPENAI_IMAGE_QUALITY` и `max_completion_tokens` (без `temperature`) для `gpt-6-luna`. Промпты самого проекта не менялись;
  - скрипт теста: [run_same_prompt_test.ts](file:///g:/WwW/work/gifts-project/_research/storyspark-clickermonkey/scripts/run_same_prompt_test.ts) (воспроизводит альбомный PDF из [pdf-export.tsx](file:///g:/WwW/work/gifts-project/_research/storyspark-clickermonkey/client/src/components/pdf-export.tsx), но с внедрённым кириллическим шрифтом `BookGeorgia`, т.к. в оригинале `Helvetica` без поддержки кириллицы).
- **Результат теста (71.5 с на весь 5-шаговый прогон):**
  - PDF: [clickermonkey_skazka_6_stranic_ru.pdf](file:///g:/WwW/work/gifts-project/_research/storyspark-clickermonkey/exports/clickermonkey_skazka_6_stranic_ru.pdf) (7 альбомных разворотов A4)
  - JSON и PNG: [story.json](file:///g:/WwW/work/gifts-project/_research/storyspark-clickermonkey/exports/mila-i-mayak-severnogo-siyaniya/story.json)
  - Плюсы: отличный 5-шаговый UX и ревизии, яркий **3D/мультяшный** глянец, грамматически чистый текст без опечаток, готовая интеграция с Replicate-шаблонами (где можно передавать reference image).
  - Минусы:
    - текст жёстко ограничен в промпте форматом `"2-4 sentences"` (~35–48 слов/стр., мало для детей 5–8 лет);
    - в OpenAI-ветке (`imageGeneration.ts`) `coreImageUrl` фактически передаётся пустой строкой `""` (консистентность только текстом, без image reference);
    - в одном прогоне проявились визуальные артефакты: на стр. 2–3 появилась голубая шапка с помпоном (отсутствующая на обложке и стр. 1/5/6), стр. 4 вышла диагональным сплитом двух сцен, стр. 6 — вертикальным сплит-коллажем, сундук с чердака попал в сцену внутри маяка;
    - в UI нет переключателя стилей (в промптах зашит `cartoonish and friendly`);
    - нативный PDF не поддерживает кириллицу и требует встраивания TTF + переделки транслитерации имени файла.

### C. `pathipat11/Story-Generator-Webapp` (только анализ кода на GitHub, без локального запуска)
- **Стек:** Python FastAPI + SQLite + Jinja2/Vanilla JS + ReportLab + Gemini API.
- **Вывод:** учебное приложение для генерации текстов на **тайском языке** (`"Write an original story in Thai"`, шрифты `NotoSansThai`), делает общий текст/главы + максимум 1 опциональную anime-картинку. Как база для Этапа 2 не подходит.

---

## 3. Ключевые выводы на текущий момент и задачи для нового чата

1. **Что уже ясно из сравнения:**
   - **UX и управление книгой** лучше у `ClickerMonkey/StorySpark` (утверждение этапов, перегенерация одного неудачного листа, история картинок, поддержка Replicate/референсов).
   - **Качество первого прогона «из коробки»** (единый книжный `styleGuide`, отсутствие сплит-коллажей, нормальный объём текста 100 слов/стр., готовый кириллический PDF) лучше показала наша надстройка `generate-storybook` + `export.service.ts`.
2. **Чего пока не хватает в обоих решениях для `gifts-project` (Этап 2):**
   - **Персонализация по фото ребёнка** (передача загруженного фото как референса персонажа при генерации иллюстраций, например через `images.edit` / `responses` / Replicate PuLID / InstantID / Flux Kontext / IP-Adapter, чтобы персонаж реально походил на ребёнка, а не был случайной 3D-девочкой).
   - **Выбор и жёсткая фиксация художественного стиля** (акварель, 3D-мультфильм, советская/украинская книжная иллюстрация, карандаш и др.) + защита от сплит-коллажей в промптах.
   - **Двуязычная корректорская проверка (RU / UA)** после генерации текста (устранение редких опечаток падежей вроде `«вёл Мила»`).
3. **План на следующий чат:**
   - Просмотреть ещё несколько open-source генераторов детских иллюстрированных книг (особенно тех, кто делает **character consistency / face personalization по фото**, **portrait+text вёрстку**, **multi-style** и удобный экспорт PDF).
   - После обзора выбрать финальную архитектуру (либо взять UI/workflow одного из лучших репо + наш RU/UA/PDF движок, либо собрать чистый модуль под платформу).

---

## 4. Локальная тестовая инфраструктура (на момент остановки)

- **MongoDB (`story-spark-ai`):** контейнер `story-spark-mongo`, порт `27017`.
- **PostgreSQL (`storyspark-clickermonkey`):** контейнер `storyspark-cm-pg`, порт `5433` (БД/логин/пароль: `storyspark`).
- **Порты dev-серверов (если запущены в активных задачах IDE):**
  - `story-spark-ai` backend: `http://localhost:5000`, frontend: `http://localhost:4001`
  - `storyspark-clickermonkey`: `http://localhost:5005`
- Все секреты (`OPEN_AI_KEY` / `OPENAI_API_KEY`) хранятся только в локальных `.env` и не коммитятся.

---

## 5. Раунд 2: Обзор ещё 6 open-source проектов (анализ кода, 2026-11-18)

| Проект | Стек | Что умеет по фото и консистентности | Стили и вёрстка | Итог для `gifts-project` |
| :--- | :--- | :--- | :--- | :--- |
| **[valleylmh/storybloom](https://github.com/valleylmh/storybloom)** | **Next.js 15 + TS + Supabase + `pdf-lib`** | **Лучший донор:** Vision-проверка фото (`character-recognition/route.ts`), канонический портрет-якорь (`story-character-anchor.ts`), `StoryVisualBible` (фикс лица, одежды и игрушек) + **OpenAI `/images/edits`** с `referenceImages`. | Режимы `integrated` (вшитый текст в развороте `1536x1024`) и `editable` (`panorama`, `sidebar`, `embrace`, `minimal`). | **Главный донор ядра Stage 2 под Next.js** (вычистить от 386 книг библиотеки, WeChat и Remotion). |
| **[JuniorTorresMTJ/memorybook](https://github.com/JuniorTorresMTJ/memorybook)** | **React 19 + Vite + Firebase + FastAPI** | **Сильнейший QA-пайплайн:** `VisualAnalyzer` → `CharacterSheetGenerator` → передача фото + `character_ref.jpg` → `IllustratorReviewer` + `IterativeFixAgent` (авто-исправление брака). | 4 стиля (`watercolor`, `cartoon`, `anime`, `coloring`), альбомный PDF на `jsPDF` (`PlayfairDisplay` + `Lora`). | **Донор мультиагентного QA** (авто-перегенерация брака) и дизайна альбомного PDF. Заточен под мемуары и Gemini. |
| **[Elblassy/nimora](https://github.com/Elblassy/nimora)** | Flutter Web (Dart) + FastAPI + Google ADK | Фото в памяти (без сохранения) → текстовый портрет + interleaved `gemini-2.5-flash-image` (`TEXT` + `IMAGE` сразу). | 4 стиля (`watercolor`, `digital_painting`, `3d`, `clay`), 8 тем; PDF на Dart (`Fredoka`, без кириллицы). | **Не подходит как база:** квест «выбери действие по 1 странице» вместо утверждаемой книги + Flutter. |
| **[agammann/picture-book](https://github.com/agammann/picture-book)** | React 19 + Vite + Electron + `pdf-lib` | `sceneReference` в коде есть, но локальный ONNX `SD-Turbo` (2.4 ГБ) не умеет image-reference conditioning. | Чистый редактор разворотов + декоративные уголки-виньетки (`coastal-flowers.webp`) в `export.js`. | **Референс UX редактора и декоративных виньеток** на текстовых страницах PDF. |
| **[kosmickroma/Storyteller-Lab](https://github.com/kosmickroma/Storyteller-Lab)** | Python + Streamlit + Gemini + Imagen 3.0 + ReportLab | Загрузки фото нет — только текстовые атрибуты (`STAGE 1.5`) и regex/LLM-проверка, чтобы герой был внутри сцены. | Один жёсткий стиль, кириллицы в `BubblegumSans` нет. | **Не подходит:** учебный моноскрипт без фото. |
| **[EthanYoQ/Pagekin](https://github.com/EthanYoQ/Pagekin)** | TypeScript (десктоп, **GPL-3.0**) | Только текст (длинные многоглавые романы: таймлайн отношений, трекинг сюжетных веток). | — | **Оверкилл и GPL-3.0**, но берём идею отдельного прохода «анти-ИИ редактуры». |

---

## 6. Зафиксированные решения по платформе и Stage 2 (для нового чата)

1. **Единая воронка для обеих услуг (`Персональное видео` и `Персональная сказка`):**
   - Платформа: **Next.js (App Router)** + **Plata by mono** (+ встроенный ПРРО **Checkbox**).
   - Общий UX-флоу: **`Персонализация → Генерация → Предпросмотр (низкое разрешение + заметный водяной знак) → [Опциональное редактирование по явной кнопке с лимитом попыток] → Оплата → Мгновенная выдача чистого HD MP4 / печатного PDF`**.
   - **Экономика предпросмотра (анти-абьюз и защита бюджета):** чистые исходники (картинки / видео) сохраняются на сервере в приватном хранилище; клиенту до оплаты отдаётся уменьшенная превью-версия с водяным знаком (или для видео — превью-поток), а после webhook `success` от Mono без повторной генерации выдаётся чистый оригинал. На сессию/аккаунт ставится лимит бесплатных превью-генераций и жёсткий лимит ИИ-перегенераций (напр. `2–3` правки на книгу).
   - **Экран редактирования — по явной кнопке** (например, *«Редагувати текст або ілюстрації»*): основной массе покупателей нужен быстрый просмотр → «Оплатить», но желающие могут вручную поправить текст или попросить встроенного ИИ-помощника переписать фрагмент / перегенерировать неудачную иллюстрацию в рамках выделенной квоты.

2. **Два режима вёрстки книги (на выбор при заказе):**
   - **По умолчанию — «Классическая книга»:** иллюстрация и текст на смежных/раздельных страницах (подход `picture-book` / `memorybook`), чистый векторный кириллический шрифт + тематическая акварельная виньетка в правом нижнем углу текстовой страницы. Самый предсказуемый формат для чтения и печати.
   - **Опция — «Панорамный разворот» (`1536x1024`):** единая широкая сцена на две страницы (левая + правая) с чистой центральной зоной 8% (подход `storybloom`), но **в режиме `editable`** (строгий запрет текста внутри генерации нейросети + резерв спокойной зоны «воздуха»/градиента под наложение векторного кириллического текста кодом).

3. **Пошаговый конструктор книги (3 быстрых базовых шага + 2 опциональных за кнопкой «Настроить дальше»):**
   - **Шаг 1 (Обязательный) — Язык, ребёнок и фото *(само фото — опционально)*:**
     - Язык (`UA` / `RU`), имя, пол, возраст (`2–3` / `4–5` / `6–8` лет).
     - Фото ребёнка **необязательно**: если загружено — генерируем канонический портрет-якорь по фото (+ чекбокс согласия родителей); если не загружено — создаём персонажа по имени/полу/возрасту (и при желании базовому выбору внешности: цвет волос/глаз/очки).
   - **Шаг 2 (Обязательный, оба пункта предвыбраны) — Режим вёрстки и Стиль:**
     - Режим вёрстки (`1 из 2`, один уже выбран): **«Классическая книга»** (по умолчанию) или **«Панорамный разворот»**.
     - Художественный стиль (`1 из 4`, один уже выбран по умолчанию). Пользователь может ничего не менять и сразу нажать «Далее».
   - **Шаг 3 (Опциональный по наполнению — со случайным/предвыбранным пресетом) — Сюжет, тон и сеттинг + ГЛАВНАЯ РАЗВИЛКА:**
     - Тон истории, сеттинг и задумка уже предзаполнены случайным/популярным сочетанием (можно перекликнуть пресеты или ввести свой текст).
     - **Основная кнопка:** **`«Создать сказку»`** — сразу запускает генерацию превью (для большинства пользователей путь заканчивается здесь!).
     - **Вторичная кнопка:** **`«Настроить дальше»`** — открывает опциональные шаги 4 и 5.
   - **Шаг 4 (Опциональный, только после «Настроить дальше») — Второй персонаж:**
     - Питомец, член семьи или друг (текстовое описание; загрузка фото — только для своей семьи/питомцев, см. юридику в п. 5).
   - **Шаг 5 (Опциональный, только после «Настроить дальше») — Любимая игрушка / предмет *(+ опционально посвящение на титуле)***:
     - Фиксируется в `Visual Bible` (`RECURRING TOY LOCK`), чтобы предмет оставался неизменным на всех страницах.

4. **3-шаговый писательский пайплайн (RU/UA):**
   - *Шаг 1:* План-биты (завязка → открытие → препятствие → кульминация → тёплая развязка);
   - *Шаг 2:* Черновик + короткая «анти-ИИ» редактура (живые детали, ритм для чтения вслух, без шаблонных нравоучений);
   - *Шаг 3:* Обязательный корректор RU/UA (падежи, род, звательный падеж UA).

5. **Приватность и юридика фото ребёнка (и второго персонажа):**
   - Удаление EXIF до отправки, хранение оригинала только на время генерации якоря/книги (TTL авто-удаления), платные API-тарифы OpenAI / Google (без обучения моделей на входных фото), явное согласие родителя.
   - **Фото чужого ребёнка (друг на Шаге 4):** по ЗУ «Про захист персональних даних», ст. 307–308 ЦКУ и GDPR устное согласие «от чужих родителей со слов клиента» юридически недоказуемо и уязвимо для платформы. Безопасное решение: **для друга разрешать только текстовое описание (имя, пол, внешность)**, а загрузку фото ограничивать **собственным ребёнком, членами своей семьи (по их согласию) и питомцами**.

---

## 7. Внедрено после оценки и следующий бэклог (Этап 2)

1. **Оптимизация юнит-экономики и 2-этапная генерация *(реализовано)*:**
   - По итогам 17 прогонов через Codex текстовая модель переведена на `gpt-6.2-astra` (`reasoning_effort: "low"`), из системного промпта убран зимний перекос (`crunch of snow`), `MAX_PREVIEW_ORDERS_PER_SESSION` снижен до `3`.
   - Реализована 2-этапная генерация (`якорь + обложка + 2 первые страницы` в превью до оплаты → `paymentType: "hold"` в Plata by mono → догенерация страниц `3..N` с постраничным сохранением, `/resume`, `/cancel-payment` и `/invoice/finalize`).
   - Прозрачная тарифная сетка внедрена на главной и Шаге 3: `4–6 стр. = 199 ₴`, `8 стр. = 249 ₴`.
2. **Vision, режиссура сцен, QA и форма Шага 4–5 *(реализовано 2026-11-20)*:**
   - По итогам сравнения `gpt-6.2-sol` vs `gpt-6.1-terra` на Vision-паспорте и режиссуре (`sol` не галлюцинирует невидимые детали и точнее держит геометрию/вектор следов) добавлен шаг **Vision-анализа фото ДО написания текста** (`src/lib/storybook/vision.ts`), а шаг визуальной режиссуры (`story_director` в `writer.ts`) перенесён на `gpt-6.2-sol` **после** финального корректора RU/UA.
   - Добавлены `keyObjectsLock` (фиксация сквозных объектов вроде кораблей), разделение `companionPresent` / `companionInForeground` (чтобы спутник не клонировался в передний план), чередование ракурсов (без постоянного анфаса), Z-перекрытия окон/рам, изоляция рук, направление следов и Vision QA-гейт (`verifyAndRepairSceneImage` в `illustrator.ts`).
   - В стилях `folk_storybook` / `watercolor` (`i18n.ts`) убраны плоские контуры (`crisp clean black ink contours` / `flat-to-softly-shaded`) в пользу живописных мазков (`matte paint, visible painterly brushwork`), в `illustrator.ts` убраны `gutter seam` / `center fold` (вызывавшие складку книги по центру) при сохранении `antiRipple`.
   - На Шаге 4–5 добавлены обязательные поля вида/пола питомца, родства (и пола только для кастомного варианта) родственника, пола друга и явные кнопки «Пропустить шаг».
3. **Админ-панель `/admin` *(базовая версия реализована 2026-11-20)*:**
   - Вход по `ADMIN_PASSWORD` / `ADMIN_EMAILS` на HMAC HttpOnly-куках, динамические тарифы/лимиты/видимость и редактируемые UA/RU-тексты услуг в `app_state` (с расширяемой структурой под будущие этапы), учёт AI-расходов (`ai_cost_json`), инспектор заказов (`resume`, `sync_mono`, `refund`, `+1 AI-правка`) и обезличенная аналитика воронки/маржи. К расширению `/admin` вернёмся позже для управления контентом отдельных страниц услуг и блога.
4. **Перенос контента, витрина с живыми демо, SEO `/ru/...` и страницы услуг *(реализовано 2026-11-20)*:**
   - Репозиторий перенесён основным проектом в `xplay23/congratulations-land` (старый Vue-лендинг сохранён в ветке `legacy-vue-site`).
   - Внедрена двуязычная SEO-маршрутизация: украинская версия отдаётся по корневым URL (`/...`, `308`-редирект с `/uk/...`), русская — по отдельным URL `/ru/...` (`src/middleware.ts`, `src/lib/locale.ts`, `src/lib/page-helpers.ts`) с SSR `<html lang="ru">`, локализованными `<title>`/`<meta description>`, `canonical`, `hreflang` (`uk`, `ru-UA`, `ru`, `x-default`) и картой сайта `/sitemap.xml` (`src/app/sitemap.ts`).
   - На главной витрине `/` блок `#live-demos` перенесён **перед** `#gifts`, дублирующий блок «Фото з вашою історією» удалён, а «Відео від Святого Миколая» поставлено первым в Hero, каталоге `#gifts`, `SiteHeader`, `SiteFooter`, `/tsiny` и вкладке видео-демо. На карточках добавлены две кнопки (*«Детальніше»* → страница услуги, *«Замовити»* → конструктор `/create/...`), в `<StorybookShowcaseReader />` встроен нативный PDF-просмотрщик (`<iframe>`) для реальных демо-сказок UA/RU (`ord_35291ebae5ad6052` и `ord_2efdb6972734a88d`), а в `<VideoShowcasePlayer />` добавлены `demo_video_uk.mp4` и обновлённый `demo_video_ru.mp4` (`Андрей, 6 лет, пошёл в школу, 47 с`).
   - В `src/lib/storybook/pdf.ts` добавлено сжатие непрозрачных PNG-иллюстраций через `sharp` (`JPEG quality: 92, chromaSubsampling: "4:4:4", mozjpeg: true`), что уменьшило вес PDF на ~75% (`31.5 МБ → 6.6 МБ` UA и `18.2 МБ → 5.4 МБ` RU). На оплаченной странице `/orders/[id]` убран технический бейдж `Mode: real_ffmpeg_elevenlabs` и включено воспроизведение чистого HD 720p видео (`?inline=1` + HTTP `Range` `206` в `download/route.ts`), в `video/pipeline.ts` поддержано кастомное обращение `childNameVocative` и для RU, а клиентский UI очищен от технических меток `Етап N` (`settings.ts` `cleanStageLabel`, `pricing-defaults.ts`, `i18n.ts`, `site-content.ts`).
   - Созданы отдельные двуязычные (UA/RU) страницы услуг (`/kazka`, `/svyatyj-mykolaj`, `/ozhyvyty-foto`, `/pisnya-na-zamovlennya`, `/den-narodzhennya`, `/novyj-rik`, `/multfilm-pro-dytynu`), страница цен (`/tsiny`), документы (`/pro-nas`, `/kontakty`, `/oferta`, `/konfidentsiynist`) и блог (`/blog`, 5 хабов + 3 статьи), сквозной `SiteFooter`, `CookieConsent` и логотип `video-gift.svg`.
   - **Реорганизация структуры репозитория (2026-11-20):** приложение Next.js поднято из `web/` в корень проекта (`src/`, `public/`, `assets/`, `package.json` со скриптами `dev` и `typecheck`), вся документация (кроме `AGENTS.md`) перенесена в `docs/`, `pilot_v1/` очищен от мусора (`broken/`, `*_1080p.mp4`, старых аудио/рефов и `work_*`) и переименован в `video-pipeline/` с отслеживанием `720p`-исходников и базовой озвучки в Git (`build/` и `output/` в `.gitignore`), исследования (`story-spark-ai`, `storyspark-clickermonkey`) и `_archive` вынесены в `.gitignore`-папку `_research/`, а история `main` в `xplay23/congratulations-land` очищена от старых тяжёлых блобов.
5. **Раунд 3 (2026-11-24): Изучение `BookAgent`, `MM_StoryAgent` и `S2ED (arXiv:2605.22448v1)` + внедрение и живая верификация в консольном `codex`:**
   - **Изученные источники:**
     - **[bogao-code/BookAgent](https://github.com/bogao-code/BookAgent/)** (*ACL Findings 2026*): замкнутый цикл VAS + ICR + TCC (`directorCheckIdentity` с референс-шитами, Best-of-N сохранение лучшего кандидата, явные `REFERENCE ROLES` со `STYLE-ONLY` референсом, child-safety и глобальный `directorCheckSequence`).
     - **[X-PLUG/MM_StoryAgent](https://github.com/X-PLUG/MM_StoryAgent)**: чистка `imagePrompt` от не-визуальных абстракций (мыслей/диалогов), 5-балльная рубрика автооценки текстов (`rubric_5.json`) и идея будущего апселла «озвученная видео-сказка» (на нашем ElevenLabs + FFmpeg).
     - **[arXiv:2605.22448v1 — S2ED](https://arxiv.org/html/2605.22448v1)** (*IEEE ICME 2026*): компиляция сказки в структурированный стейт кадра $Z_i=(G_i, A_i, L_i, E_i)$ с рекуррентной передачей состояния $p_{i-1}\to p_i$ и диагнозом *Attribute Leakage / Multi-entity Interference* (прямое объяснение нашего бага *motif bleed*).
   - **Что внедрено в VideoVitannya:**
     - **S2ED + Anti-Motif-Bleed (`types.ts`, `config-shared.ts`, `writer.ts`, `illustrator.ts`, `test-image/route.ts`):** добавлен симметричный `motifOwnershipLock` (декоративные узоры строго на одной симметричной детали одежды; паруса, лейки, кружки, роботы и прочие пропсы явно фиксируются как *plain solid undecorated matte* с чистой геометрией), а в страницы `story_director` — `activeEntities`, `continuityState`, `layoutTopology`, `affectiveCue`.
     - **Child-safety (`writer.ts`, `illustrator.ts`):** мягкое переформулирование небезопасных вводов в `story_beats` (`safetyAdjusted` + `safetyNote`), child-safety guard в `story_proofread`/`rewriteSinglePageText` и child-safety veto в парном судье `A vs B`.
     - **Identity-Aware Vision QA + Safe Best-of-2 (`illustrator.ts`):** `verifyAndRepairSceneImage` теперь отправляет миниатюры `anchor.png` (+ `companion_anchor.png`, включая дальнего спутника `qaCompanionAnchorPath`) вместе со страницей в один вызов `gpt-6.2-sol`, проверяет 6 категорий и при ретрае выбирает лучший вариант через `selectBetterCandidateImage` (`A vs B`), не перезаписывая лучший кадр вслепую и не отклоняя кадры из-за микро-придирок к left/right манжетам.
     - **Cover `STYLE-ONLY` Reference (`illustrator.ts`, `edit/route.ts`, `StorybookAISettings.ts`):** готовая `cover.png` передаётся на страницы `1..N` с явными `REFERENCE ROLES` (*STYLE & MEDIUM REFERENCE ONLY*, без копирования позы, композиции, пропсов, мотивов и времени суток); управляется флагом `styleRefEnabled`.
     - **Whole-Book Sequence Director / TCC (`illustrator.ts`, `pipeline.ts`, `StorybookAISettings.ts`, `i18n.ts`):** `runSequenceConsistencyCheckAndRepair` (флаг `sequenceQaEnabled`) за 1 вызов оценивает миниатюры `anchor + cover + все страницы` после Stage 2 и точечно чинит до 1 проблемной страницы с `A vs B` сравнением и обложкой в качестве стилевого контекста.
   - **Верификация в консольном `codex` (`v0.166.0`):**
     - Статический аудит `git diff` в `codex exec` выявил 5 edge-кейсов — все 5 исправлены до живого теста.
     - Живой 4-страничный E2E-прогон (`folk_storybook`, Максим + корги Бім, теплица + медная лейка + озерная ярмарка с кружками + деревянный парусник + маяк; собран чистый `book_clean.pdf`, `5.06 МБ`, принят для витрины) и мультимодальный аудит всех 6 артов в `codex exec -i`: **Character identity `4/5`**, **Motif ownership & prop geometry `4/5`** (*motif bleed* полностью устранён, лейка/кружка/кувшин/3D-парус чистые), **STYLE-ONLY cover reference `5/5`**, **Sequence continuity `4/5`** (`sequenceScore: 0.84`).
6. **Раунд 4 (2026-12-02): Стилизация всех 6 стилей, `STYLE-ONLY` референс витринной карточки и V1 → V2 бенчмарк в консольном `codex`:**
   - **Диагноз V1 (прогон всех 6 стилей на одинаковом нейтральном промпте Вики и попугая Кеши, `gpt-image-2.5-sunburst-2026-09-08`, `medium`):** общие правила `MEDIUM_TRANSLATION_DEFAULTS` / `NEGATIVE_RULES_DEFAULTS` для `2d_illustration`, зашитый в `directorSystem` перекос `2D illustrated proportions` / `painterly`, отсутствие `mediumRule` в `buildIllustrationPrompt` и ослабленный промпт `folk_storybook` (без тушевого контура) сводили `watercolor`, `folk_storybook` (`2/5`) и `pencil_gouache` к одной мягкой цифровой гуаши, а `claymation` — к `3d_pixar`.
   - **Что внедрено (`i18n.ts`, `config-shared.ts`, `config.ts`, `illustrator.ts`, `test-image/route.ts`, `StorybookStyleTester`, `seed-storybook.ts`):**
     - Для каждого из 6 стилей прописаны контрастные `style_prompt` + индивидуальные `medium_rule_override` и `negative_rules_override` (возвращён чёткий чёрный тушевой контур и фольклорный орнамент для `folk_storybook`, прозрачная акварель на фактурной бумаге для `watercolor`, сухой карандашный штрих/пастель для `pencil_gouache`, чистый cel-shading для `2d_animation`, глянцевый Pixar-рендер для `3d_pixar`, пластилиновая лепка с глазами-бусинами и войлочной миниатюрой для `claymation`).
     - Убран зашитый `2D painterly`-перекос из `directorSystem` и `buildIllustrationPrompt` (добавлен `resolveMediumTranslationRule` и адаптивное описание `style_ref` по `mediumPreset`).
     - В `config.ts` добавлен серверный `previewImagePath`, а карточка стиля (`style_*.jpg`) передаётся как `STYLE-ONLY` референс (при `styleRefEnabled`) на этапах `generateCanonicalAnchor`, `generateCompanionAnchor`, `cover.png` и в песочнице админки `/api/admin/storybook-styles/test-image`.
     - В `scripts/seed-storybook.ts` добавлен флаг `--update-styles` для идемпотентной синхронизации обновлённых промптов стилей и `promptDirectorSystem` на существующей базе (в т.ч. production).
   - **Верификация V2 в консольном `codex` (`v0.166.0`, та же летняя сцена Вики и Кеши):** оценки совпадения с карточками выросли по всем 6 стилям: `watercolor` `3→4/5`, `3d_pixar` `4→5/5`, `folk_storybook` `2→4/5`, `pencil_gouache` `3→5/5`, `2d_animation` `4→5/5`, `claymation` `3→4/5`; все 6 стилей чётко различимы между собой; **нулевые утечки** сюжета/снега/лисы/шапки с зимних карточек (`folk_storybook`, `pencil_gouache`) в летнюю сцену.
7. **Ближайшие задачи (следующий чат и далее):**
   - **Полная переработка визуального дизайна платформы под корень (`DESIGN.md` + `tokens.css`):** перепроектировать визуальную оболочку/типографику/цвета поверх готовой архитектуры страниц и демо.
   - **Полный аудит логики приложения:** проверить все формы, API-валидации, пайплайны и edge-кейсы.
   - *(Дальняя перспектива):* озвученная видео-сказка как апселл (по мотивам `MM_StoryAgent`) и **посты-карусели в соцсетях** из готовых сказок.
