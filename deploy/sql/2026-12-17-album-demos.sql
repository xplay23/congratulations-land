BEGIN;
CREATE TEMP TABLE album_demos (film text, rank int, ru text, uk text) ON COMMIT DROP;
INSERT INTO album_demos VALUES
  ('mom',1,'Мама, с юбилеем!','Мамо, з ювілеєм!'),
  ('archive',2,'Семейный фильм','Сімейний фільм');
INSERT INTO public.showcases (slug,kind,service_id,sort_order,featured_on_home,media_url,poster_url)
SELECT 'album-'||film,'photo_album',s.id,rank,false,'/samples/photo-album/'||film||'.mp4','/samples/photo-album/'||film||'.webp'
FROM public.services s CROSS JOIN album_demos
WHERE s.service_key='photo_album' AND s.slug='ozhyvyty-fotoalbom'
ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.showcases_locales (title,_locale,_parent_id)
SELECT CASE WHEN lang='ru' THEN d.ru ELSE d.uk END,lang,s.id
FROM public.showcases s JOIN album_demos d ON s.slug='album-'||d.film
CROSS JOIN (VALUES ('ru'::public._locales),('uk'::public._locales)) loc(lang)
WHERE s.kind='photo_album'
ON CONFLICT (_locale,_parent_id) DO NOTHING;
DELETE FROM public.showcases s USING (VALUES
 ('album-together','together'),('album-letters','letters'),('album-weekend','weekend'),
 ('photo-album-family-film','family-film')) old(slug,film)
WHERE s.kind='photo_album' AND s.slug=old.slug AND s.media_file_id IS NULL AND s.poster_file_id IS NULL
AND s.media_url='/samples/photo-album/'||old.film||'.mp4'
AND (SELECT count(*) FROM public.showcases a JOIN album_demos d ON a.slug='album-'||d.film WHERE a.kind='photo_album')=2;
COMMIT;
