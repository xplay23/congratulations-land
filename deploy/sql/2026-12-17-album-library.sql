BEGIN;
ALTER TABLE public.pipeline_assets
  ADD COLUMN IF NOT EXISTS album_mood varchar,
  ADD COLUMN IF NOT EXISTS album_artist varchar,
  ADD COLUMN IF NOT EXISTS album_instruments varchar,
  ADD COLUMN IF NOT EXISTS album_sort numeric,
  ADD COLUMN IF NOT EXISTS album_start numeric;
INSERT INTO public.showcases (slug,kind,service_id,sort_order,featured_on_home,media_url,poster_url)
SELECT 'album-'||film, 'photo_album', s.id, rank, false, '/samples/photo-album/'||film||'.mp4','/samples/photo-album/'||film||'.webp'
FROM public.services s CROSS JOIN (VALUES ('together',1),('letters',2),('weekend',3)) films(film,rank)
WHERE s.service_key='photo_album' AND s.slug='ozhyvyty-fotoalbom'
ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.showcases_locales (title,_locale,_parent_id)
SELECT films.name,loc.lang,s.id FROM public.showcases s
JOIN (VALUES ('album-together','Счастье в мелочах'),('album-letters','Письма о любви'),('album-weekend','В кругу семьи')) films(slug,name) ON films.slug=s.slug
CROSS JOIN (VALUES ('ru'::public._locales),('uk'::public._locales)) loc(lang)
WHERE s.kind='photo_album'
ON CONFLICT (_locale,_parent_id) DO NOTHING;
UPDATE public.services_locales l SET intro='Первый танец, лето у бабушки, утро в день свадьбы. Соберите из 5–15 фотографий короткий фильм с музыкой и подписями для тех, кто был рядом.'
FROM public.services s WHERE l._parent_id=s.id AND s.service_key='photo_album'
  AND l.intro='Соберите семейный фильм из 5–15 фотографий. Добавьте свою песню, расставьте снимки по порядку и посмотрите первый оживлённый кадр перед оплатой.';
COMMIT;
