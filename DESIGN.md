# Design — VideoVitannya

A locked design system for the public VideoVitannya storefront. Every ordinary public page reads this file before emitting code. Do not invent ad-hoc colours, fonts, or button styles per page — extend or amend this file if the system needs to grow.

## Genre
`playful` — warm tactile paper studio (inspired by Pok Pok's calm Montessori warmth and VidDay's clear gift-focused storytelling). Soft cream paper, generous whitespace, friendly adult-grade rounded headings, distinct pastel worlds for each of the 3 gifts, organic hand-cut paper wave bands, whisper-soft surface textures, and handcrafted multi-tone SVG spot icons. Never childish, never dark-AI-SaaS, never glassmorphic, never nested "box inside a box" frames.

## Macrostructure family
- **Home (`/ru`, `/`):** Open-desk Hero (no AI eyebrow pill above H1) with 3 tactile gift portal cards + honest 4-card trust strip → 3 dedicated product-story sections alternating between full-bleed organic wave bands (`sky`, `sage`) and open cream desk (`storybook`), each with real interactive previews → 4-step tactile process + privacy promise → Reviews (when present in Payload) → Single-column stacked FAQ (heading + subtitle centered above accordion) → Editorial blog grid → Warm decorated final CTA banner.
- **Service pages (`/svyatyj-mykolaj`, `/kazka`, `/ozhyvyty-foto`, upcoming):** Product-tinted hero with live visual/preview (cinema looping video or 3-page book spread) → Highlight strip → Concrete breakdown & visual options (art styles, layouts, before/after) → Interactive full showcase → Steps & privacy → Pricing callout (`PriceTicket` / standout strip) → Single-column FAQ → Relevant blog posts only (hide section if none match the service).
- **Content & utility pages (`/tsiny`, `/blog`, `/pro-nas`, `/kontakty`, `/oferta`, `/konfidentsiynist`):** Clean warm-paper editorial layout, 62–72ch reading measure for long text, soft cards on `--color-surface` with hairline `--color-rule` borders.

## Theme (OKLCH — zero pure `#000` / `#fff`, all neutrals warmly tinted)
- `--color-paper`        `oklch(97.6% 0.011 85)`  (~`#FAF6EE`) — primary warm cream desk canvas
- `--color-paper-2`      `oklch(94.8% 0.017 82)`  (~`#F2EBDD`) — secondary linen surface (footer, subtle bands)
- `--color-surface`      `oklch(99.4% 0.004 85)`  (~`#FFFDF9`) — elevated warm-white card surface
- `--color-ink`          `oklch(22.5% 0.018 52)`  (~`#241D18`) — primary warm espresso-charcoal text
- `--color-ink-2`        `oklch(44.0% 0.018 58)`  (~`#5F544B`) — secondary readable body text
- `--color-muted`        `oklch(57.0% 0.016 62)`  (~`#82766C`) — captions, metadata, helper notes
- `--color-rule`         `oklch(88.0% 0.018 78)`  (~`#E4DBCC`) — primary borders & dividers
- `--color-rule-2`       `oklch(92.0% 0.014 80)`  (~`#EFE8DC`) — subtle internal hairlines
- `--color-accent`       `oklch(59.5% 0.172 28)`  (~`#DC593D`) — primary coral-terracotta CTA & brand anchor
- `--color-accent-hover` `oklch(54.0% 0.176 27)`  (~`#C7482E`) — primary CTA hover
- `--color-accent-soft`  `oklch(94.5% 0.036 32)`  (~`#FDEBE6`) — soft coral tint for badges/highlights
- `--color-accent-ink`   `oklch(99.2% 0.005 85)`  (~`#FFFDF9`) — text on primary accent fill
- `--color-focus`        `oklch(56.0% 0.195 28)`  — `:focus-visible` ring

### Per-product tactile pastel worlds
1. **Видео от Святого Николая (Sky Winter):**
   - `--color-sky-bg`: `oklch(94.8% 0.025 232)` (~`#EAF3FA`)
   - `--color-sky-ink`: `oklch(45.0% 0.115 238)` (~`#246794`)
   - `--color-sky-border`: `oklch(87.5% 0.042 232)` (~`#CDE0F0`)
2. **Именная сказка PDF (Warm Butter / Book):**
   - `--color-butter-bg`: `oklch(95.6% 0.038 84)` (~`#FBF1D8`)
   - `--color-butter-ink`: `oklch(50.0% 0.130 56)` (~`#9E5A14`)
   - `--color-butter-border`: `oklch(88.5% 0.055 82)` (~`#EEDCA9`)
3. **Оживление фото (Soft Sage):**
   - `--color-sage-bg`: `oklch(94.8% 0.026 155)` (~`#E8F4EC`)
   - `--color-sage-ink`: `oklch(44.5% 0.105 158)` (~`#236B4B`)
   - `--color-sage-border`: `oklch(87.2% 0.042 155)` (~`#C7E2D0`)

## Surfaces, Wave Bands & Tactile Textures (`src/app/globals.css`)
- **Main cream page wallpaper (`body`):** monochrome warm-taupe gift-studio SVG pattern (`#8A7B6A` at `~0.095` opacity) — zero colored elements so long reading stays calm.
- **Full-bleed organic wave bands (`src/components/WaveBand.tsx`):** `.full-bleed-band::before { inset-inline: -100vw }` combined with `html, body { overflow-x: clip }` (preserves sticky header and causes zero horizontal overflow on Windows). Top and bottom edges use gentle hand-cut SVG paper waves.
  - `.band-sky` — winter stars, snowflakes, gift ribbons, warm golden sparkles.
  - `.band-butter` — storybook moons, open books, gentle stars (also `.hero-butter-pattern`, `.split-half-butter`).
  - `.band-sage` — polaroid frames, hearts, gentle motion arcs, sparkles (also `.hero-sage-pattern`).
- **Whisper-soft distinct Hero & catalog card textures (never icon clutter behind card text):**
  - `.card-pattern-sky` — fine diagonal twill weave (`0.032` opacity).
  - `.card-pattern-butter` — laid storybook cotton paper horizontal ribs + faint chain lines (`0.028` / `0.018` opacity).
  - `.card-pattern-sage` — fine archival photo-album dot stipple (`0.068` opacity).
  - `.card-pattern-blush` — warm coral-peach tint for upcoming gift formats (`Скоро` / `Готовится`).
- **Storybook reading page (`.book-page-texture`) & Colophon ribbon (`.colophon-ribbon`):** warm cream-butter page with soft left spine shadow, delicate ruled paper lines, and subtle tiny corner sparkles; `.colophon-ribbon` softly fades metadata strip edges into the band background while hugging dynamic content width.
- **Final CTA banner (`.cta-banner-pattern`):** warm peach-butter ground with gentle radial glows and festive gift/star line motifs.

## Typography (Google Fonts via `next/font/google`, full UA/RU Cyrillic)
- **Display:** `Nunito` (weights `700`, `800`), strictly upright roman (`font-style: normal` — never italic headings), tracking `-0.02em`.
- **Body:** `Onest` (weights `400`, `500`, `600`, `700`), warm humanist sans with crisp Cyrillic (`ї`, `є`, `ґ`, `і`).
- **Editorial section index eyebrows (`01 — ВИДЕО ОТ СВЯТОГО НИКОЛАЯ`):** monospace tabular numeral (`font-mono tabular-nums`) in the section accent color + thin horizontal dash (`w-3.5 h-[1.5px]`) + tight uppercase body label (`tracking-[0.07em]`, `text-[12px] sm:text-[13px]`, `text-[var(--color-ink-2)]`). Keep eyebrow concise; move metadata like duration or languages into separate icon chips below the heading.
- **Inline heading spot icons:** embed the product SVG spot icon directly on line 1 of `<h2>` (`inline-block align-[-0.2em] mr-2.5 sm:mr-3`) so wrapped lines start cleanly underneath at the left edge on both desktop and mobile.
- **Reading measure:** `48–68ch` on paragraphs and articles; display headers use `overflow-wrap: anywhere; min-width: 0`.

## Signature Components & Patterns
- **Section Index Eyebrow (`src/components/SectionIndexEyebrow.tsx`) & Related Gifts (`src/components/RelatedServicesSection.tsx`):** shared editorial `01 — ...` eyebrow primitive and tactile pastel related-gift cards across service pages.
- **Price Ticket (`src/components/PriceTicket.tsx`):** die-cut notched paper tag (`variant: "sky" | "butter" | "sage"`, optional `onMedia`, `surfaceClass`, `cutoutBgClass`) with side cutouts, dashed tear line, eyelet dot, slight `-0.8deg` tilt, and high-contrast price (+ optional coral accent on secondary tier numbers). Use for section-level prices instead of rounded pills so prices never visually mimic pill CTA buttons.
- **Frameless Media:** place videos, book illustrations, art style tiles, and before/after photo pairs directly on the band or paper surface — avoid wrapping media inside extra white cards inside pastel cards. All photo-animation samples (`public/samples/photo-animation/`) are permanently borderless at their native aspect ratios.
- **Single-Column FAQ (`src/components/FaqSection.tsx` & `FaqBlockView`):** heading + subtitle centered above a single-column accordion across all pages.
- **Scroll-Aware Sticky Header (`src/components/SiteHeader.tsx`):** transparent (`bg-transparent border-transparent`) at top of page (`scrollY <= 12`), transitioning smoothly to elevated warm-white bar on scroll.
- **Footer (`src/components/SiteFooter.tsx`):** organic top paper wave, clean 4-column layout unified for UA/RU, plain copyright line (`© 2026 VideoVitannya...`) on the left, and studio attribution `Made by EXPRESS >> AGENCY` (`#bf286e` bold + `#0657e5`/`#00ba92` chevron + `#29232c` bold) on the right.
- **Tailwind v4 cascade rule:** keep `.btn-primary`, `.btn-secondary`, and `.tactile-card` strictly inside `@layer components { ... }` so utility classes like `hidden lg:inline-flex` always override them properly.

## Spacing & Geometry
- 4-point rhythm; generous section separation (`py-14` to `py-24` / `space-y-20 sm:space-y-28`).
- Radii:
  - `--radius-stage`: `32px` (large pastel sections & CTA banners)
  - `--radius-card`: `22px` (content cards, media frames)
  - `--radius-control`: `14px` (inputs, small chips)
  - `--radius-pill`: `9999px` (primary & secondary buttons, filter tabs)
- Shadows: soft, warm-tinted ambient elevation only (`0 10px 30px -14px oklch(30% 0.03 55 / 0.13)`), never neon glow.

## Motion & Microinteractions
- Easing: `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`.
- Duration: `--dur-fast: 180ms`, `--dur-base: 260ms`.
- Tactile feedback: primary buttons and interactive cards lift gently (`translateY(-1.5px)` / `-3px`) with subtle shadow deepening; `:active` presses down (`translateY(0)`).
- `:focus-visible`: instant `2px solid var(--color-focus)` with `2px` offset.
- `prefers-reduced-motion: reduce`: disables transforms/transitions cleanly.

## CTA Voice
- **Primary CTA:** solid coral-terracotta pill (`rounded-full`, `bg-[var(--color-accent)]`, `text-[var(--color-accent-ink)]`, `px-6 py-3.5`, `font-semibold`, single line `whitespace-nowrap`) with leading action icon and arrow. Action-oriented, human copy (*«Выбрать подарок»* / *«Обрати подарунок»*, *«Создать видео»* / *«Створити відео»*, *«Создать сказку»* / *«Створити казку»*, *«Оживить фото»* / *«Оживити фото»*).
- **Secondary CTA:** warm-white pill with soft border (`bg-[var(--color-surface)]`, `border-[var(--color-rule)]`, `text-[var(--color-ink)]`) and a subtle section-colored leading Lucide icon (`ListChecks`, `Info`, `Images`, etc.).
- **No fabricated claims:** never invent stats, fake customer counts, or fake star ratings. Only honest product facts (preview before payment, EXIF removal & source photo deletion, 30-day storage, Plata by mono, free photo-animation retry).

## Iconography & Illustration Language
- Use bespoke multi-tone tactile SVG spot icons (`src/components/TactileIcons.tsx`) for product identity, steps, timeline moments, privacy, and trust markers — layered soft shapes using the locked pastel + accent tokens.
- Use `lucide-react` (`strokeWidth={2}`) strictly for small UI navigation, chips, and button icons (chevrons, info, clock, globe, gallery, arrows, external link).
- Never use raw emoji as UI icons.

## What pages MUST share
- The redesigned tactile gift-frame wordmark & logo (`public/assets/video-gift.svg` + `Nunito 800` wordmark).
- The warm cream paper ground (`--color-paper`) with monochrome gift-studio wallpaper, espresso ink (`--color-ink`), and coral-terracotta primary CTA (`--color-accent`).
- `Nunito` display + `Onest` body typography (zero italic headers).
- Pill CTA voice with icons, die-cut `PriceTicket` callouts for section prices, `01 — ...` editorial eyebrows, single-column FAQ, and honest concrete copy without AI clichés.
