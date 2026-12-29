-- Starter content. Safe to re-run: only missing rows and empty texts are filled in.
-- Prices stay null until the owner provides them. Opening hours, table layout and texts are editable starting values.
insert into public.categories (id, name_ar, emoji, sort_order) values
  ('pizza', 'البيتزا', '🍕', 1),
  ('western', 'الغربي', '🍔', 2),
  ('desserts', 'الحلويات', '🍰', 3),
  ('drinks', 'المشروبات', '🥤', 4)
on conflict (id) do nothing;

insert into public.products (id, category_id, name_ar, description_ar, featured, sort_order) values
  ('western-01', 'western', 'بيف برجر بالجبنة', 'برجر لحم مع جبنة ذايبة وخضار طازجة بخبز البرجر الطري.', true, 1),
  ('western-02', 'western', 'تشكن برجر', 'برجر دجاج مع الخس والبندورة والبصل.', false, 2),
  ('western-03', 'western', 'سكالوبيني دجاج', 'شرائح دجاج بصوص الليمون والكبر.', true, 3),
  ('western-04', 'western', 'كالزوني دجاج', 'عجينة بيتزا مطوية ومحشية بالدجاج والجبنة.', false, 4),
  ('western-05', 'western', 'بروست دجاج', 'قطع دجاج مقلية بطبقة مقرمشة.', true, 5),
  ('western-06', 'western', 'بيف برجر', 'برجر لحم كلاسيكي مع الخضار.', false, 6),
  ('western-07', 'western', 'تشكن بيتزا', 'بيتزا بالدجاج والجبنة.', true, 7),
  ('western-08', 'western', 'تشكن باستا', 'باستا مع قطع الدجاج.', false, 8),
  ('western-09', 'western', 'ساندويتش فاهيتا', 'ساندويتش فاهيتا مع الفلفل والبصل.', false, 9),
  ('western-10', 'western', 'دجاج بالمشروم', 'دجاج بصوص المشروم.', false, 10),
  ('western-11', 'western', 'دجاج بالكاري', 'دجاج بصوص الكاري.', false, 11)
on conflict (id) do update set description_ar = excluded.description_ar where products.description_ar = '';

insert into public.product_images (product_id, url) values
  ('western-01', '/images/western/beef-cheeseburger.webp'),
  ('western-02', '/images/western/chicken-burger.webp'),
  ('western-03', '/images/western/chicken-scaloppine.webp'),
  ('western-04', '/images/western/chicken-calzone.webp'),
  ('western-05', '/images/western/fried-chicken.webp'),
  ('western-06', '/images/western/beef-burger.webp'),
  ('western-07', '/images/western/chicken-pizza.webp'),
  ('western-08', '/images/western/chicken-pasta.webp'),
  ('western-09', '/images/western/fajita-sandwich.webp'),
  ('western-10', '/images/western/mushroom-chicken.webp'),
  ('western-11', '/images/western/curry-chicken.webp')
on conflict (product_id, url) do nothing;

insert into public.tags (name_ar) values ('لحم'), ('دجاج'), ('برجر'), ('ساندويتش'), ('باستا'), ('بالفرن'), ('مقلي')
on conflict (name_ar) do nothing;

insert into public.product_tags (product_id, tag_id)
select v.product_id, t.id
from (values
  ('western-01', 'لحم'), ('western-01', 'برجر'), ('western-02', 'دجاج'), ('western-02', 'برجر'),
  ('western-03', 'دجاج'), ('western-04', 'دجاج'), ('western-04', 'بالفرن'), ('western-05', 'دجاج'), ('western-05', 'مقلي'),
  ('western-06', 'لحم'), ('western-06', 'برجر'), ('western-07', 'دجاج'), ('western-07', 'بالفرن'),
  ('western-08', 'دجاج'), ('western-08', 'باستا'), ('western-09', 'ساندويتش'),
  ('western-10', 'دجاج'), ('western-11', 'دجاج')
) as v (product_id, tag) join public.tags t on t.name_ar = v.tag
on conflict do nothing;

insert into public.restaurant_tables (label, seats) values
  ('طاولة 1', 2), ('طاولة 2', 2), ('طاولة 3', 4), ('طاولة 4', 4), ('طاولة 5', 6), ('طاولة 6', 8)
on conflict (label) do nothing;

insert into public.opening_hours (weekday, opens_at, closes_at)
select d, time '12:00', time '23:00' from generate_series(0, 6) d
on conflict (weekday) do nothing;

insert into public.site_settings (id, about_ar, vision_ar, mission_ar) values (1,
  'روما مطعم بيتزا وأطباق غربية بطابع مميز. فكرتنا بسيطة: أكل طيب، جو حلو، ومكان واحد بيجمع البيتزا والبرجر والباستا.',
  'نكون أول مكان بيخطر على بالك لما تشتهي بيتزا أو أكل غربي.',
  'نقدّم وجبات محضّرة بعناية، بطلب سهل وخدمة قريبة من الناس.')
on conflict (id) do update set
  about_ar = coalesce(nullif(site_settings.about_ar, ''), excluded.about_ar),
  vision_ar = coalesce(nullif(site_settings.vision_ar, ''), excluded.vision_ar),
  mission_ar = coalesce(nullif(site_settings.mission_ar, ''), excluded.mission_ar);
