-- Drain and stop the old video worker first. Apply with psql, then start the
-- updated worker before routing traffic to the updated web container.
BEGIN;
ALTER TYPE public.enum_services_service_key ADD VALUE IF NOT EXISTS 'photo_album';
ALTER TYPE public.enum_showcases_kind ADD VALUE IF NOT EXISTS 'photo_album';
ALTER TYPE public.enum_header_nav_items_service_key ADD VALUE IF NOT EXISTS 'photo_album';
ALTER TYPE public.enum_header_nav_items_children_service_key ADD VALUE IF NOT EXISTS 'photo_album';
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS album_assembly_price_uah numeric DEFAULT 49,
  ADD COLUMN IF NOT EXISTS album_per_photo_price_uah numeric DEFAULT 50,
  ADD COLUMN IF NOT EXISTS album_builtin_music boolean DEFAULT true;
ALTER TABLE public.pipeline_assets
  ADD COLUMN IF NOT EXISTS album_music_allowed boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS album_music_license varchar;
COMMIT;

BEGIN;
INSERT INTO public.services
  (slug, service_key, status, sort_order, base_price_uah, cta_order_url, fallback_image_url)
VALUES ('ozhyvyty-fotoalbom', 'photo_album', 'active', 35, 299, '/create/photo-album', '/samples/photo-animation/5961557.webp')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.services_locales (_parent_id, _locale, title, label, h1, intro, short_description, cta_label)
SELECT s.id, loc.lang, 'Живой фотоальбом', 'Живой фотоальбом', 'Живой фотоальбом',
       'Соберите семейный фильм из 5–15 фотографий. Добавьте свою песню, расставьте снимки по порядку и посмотрите первый оживлённый кадр перед оплатой.',
       'Фильм из семейных снимков с музыкой, переходами и вашими подписями.', 'Создать альбом'
FROM public.services s CROSS JOIN (VALUES ('ru'::public._locales), ('uk'::public._locales)) AS loc(lang)
WHERE s.slug = 'ozhyvyty-fotoalbom' AND s.service_key = 'photo_album'
ON CONFLICT (_locale, _parent_id) DO NOTHING;

-- Existing public Pexels-based showcase clips and original production music.
-- Source photo IDs in order: 6712046, 34193850, 10954877, 5961557, 8317785.
INSERT INTO public.showcases
  (slug, kind, service_id, sort_order, featured_on_home, media_url, poster_url)
SELECT 'photo-album-family-film', 'photo_album', s.id, 10, false,
       '/samples/photo-album/family-film.mp4', '/samples/photo-album/family-film.webp'
FROM public.services s WHERE s.slug = 'ozhyvyty-fotoalbom' AND s.service_key = 'photo_album'
ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.showcases_locales (title, _locale, _parent_id)
SELECT 'Пять фотографий · демонстрационный фильм', loc.lang, sample.id
FROM public.showcases sample CROSS JOIN (VALUES ('ru'::public._locales), ('uk'::public._locales)) AS loc(lang)
WHERE sample.slug = 'photo-album-family-film' AND sample.kind = 'photo_album'
ON CONFLICT (_locale, _parent_id) DO NOTHING;
COMMIT;
