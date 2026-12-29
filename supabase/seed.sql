-- Starter content. Re-running never changes edited rows, but it brings back starter dishes that were deleted.
-- Prices stay null until the owner provides them. Opening hours, table layout and texts are editable starting values.
insert into public.categories (id, name_ar, emoji, sort_order) values
  ('pizza', 'البيتزا', '🍕', 1),
  ('western', 'الغربي', '🍔', 2),
  ('oriental', 'شاورما ومشاوي', '🥙', 3),
  ('desserts', 'الحلويات', '🍰', 4),
  ('drinks', 'المشروبات', '🥤', 5)
on conflict (id) do nothing;

-- Only for an empty menu, so a restaurant with its own dishes never gets these as extras.
insert into public.products (id, category_id, name_ar, description_ar, featured, sort_order)
select * from (values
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
) as v where not exists (select 1 from public.products);

insert into public.product_images (product_id, url)
select v.* from (values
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
) as v (product_id, url) join public.products p on p.id = v.product_id
on conflict (product_id, url) do nothing;

-- The full menu. Existing dishes keep their own price and text; only missing dishes and missing photos are added.
-- Prices of new dishes stay empty until the owner sets them. Photos are links to Unsplash (free licence), so nothing is uploaded.
create temporary table starter_menu (category_id text, name_ar text, description_ar text, slug text, sort_order integer, photo_id text);
insert into starter_menu values
  ('pizza', 'بيتزا مارغريتا', 'صلصة بندورة وجبنة موزاريلا.', 'margherita', 1, '1598023696416-0193a0bcd302'),
  ('pizza', 'بيتزا بيبروني', 'جبنة وشرائح بيبروني.', 'pepperoni', 2, '1692737580547-b45bb4a02356'),
  ('pizza', 'بيتزا دجاج باربكيو', 'دجاج وجبنة وصوص باربكيو.', 'bbq-pizza', 4, '1734099387978-463d8fd09678'),
  ('pizza', 'بيتزا أربع أجبان', 'خلطة أربع أنواع جبنة.', 'four-cheese', 5, '1732223229355-95a1433404bf'),
  ('pizza', 'بيتزا خضار', 'خضار مشكلة وجبنة.', 'veggie-pizza', 6, '1788600018968-f759dbe30c9a'),
  ('pizza', 'بيتزا تونة', 'تونة وبصل وجبنة.', 'tuna-pizza', 7, '1797327718437-a21aa3d2ec90'),
  ('pizza', 'بيتزا مشروم', 'مشروم وجبنة.', 'mushroom-pizza', 8, '1620374645310-f9d97e733268'),
  ('pizza', 'بيتزا لحوم', 'لحوم مشكلة وجبنة.', 'meat-pizza', 9, '1700760934249-93efbb574d23'),
  ('pizza', 'بيتزا رامو الخاصة', 'خلطة المطعم الخاصة.', 'special-pizza', 10, '1788602564374-cbb02c00d5e8'),
  ('oriental', 'ساندويتش شاورما دجاج', 'شاورما دجاج ملفوفة بالخبز.', 'shawarma', 1, '1676300187013-7540d4e9440d'),
  ('oriental', 'ساندويتش فلافل', 'فلافل مع سلطة وطحينة.', 'falafel', 2, '1593001872095-7d5b3868fb1d'),
  ('oriental', 'شيش طاووق', 'أسياخ دجاج مشوية.', 'shish-tawook', 3, '1594266063697-304befca9629'),
  ('oriental', 'كباب', 'كباب لحم مشوي.', 'kebab', 4, '1644364935906-792b2245a2c0'),
  ('oriental', 'بطاطا مقلية', 'صحن بطاطا مقلية.', 'fries', 5, '1518013431117-eb1465fa5752'),
  ('desserts', 'كيكة شوكولاتة', 'قطعة كيك بالشوكولاتة.', 'chocolate-cake', 1, '1607257882338-70f7dd2ae344'),
  ('desserts', 'تشيز كيك', 'قطعة تشيز كيك.', 'cheesecake', 2, '1702925614886-50ad13c88d3f'),
  ('desserts', 'براونيز', 'براونيز بالشوكولاتة.', 'brownies', 3, '1636743715220-d8f8dd900b87'),
  ('desserts', 'تيراميسو', 'تيراميسو بالقهوة.', 'tiramisu', 4, '1724116379273-ba32b70d112c'),
  ('desserts', 'وافل', 'وافل طازج.', 'waffle', 5, '1562376552-0d160a2f238d'),
  ('desserts', 'بان كيك', 'بان كيك طري.', 'pancakes', 6, '1612182062633-9ff3b3598e96'),
  ('desserts', 'كريب شوكولاتة', 'كريب محشي بالشوكولاتة.', 'crepe', 7, '1515467837915-15c4777ba46a'),
  ('desserts', 'آيس كريم', 'بوظة باردة.', 'ice-cream', 8, '1560008581-09826d1de69e'),
  ('desserts', 'كوكيز', 'كوكيز بقطع الشوكولاتة.', 'cookies', 9, '1657418830273-40c19cfff4d7'),
  ('desserts', 'وافل نوتيلا', 'وافل مع نوتيلا.', 'nutella-waffle', 10, '1721078917681-40f74d16d7b7'),
  ('desserts', 'كنافة نابلسية', 'كنافة بالجبنة والقطر.', 'knafeh', 11, '1778447812923-88a9e3e6b567'),
  ('desserts', 'بسبوسة', 'بسبوسة بالقطر.', 'basbousa', 12, '1772469625117-412cb49042e6'),
  ('drinks', 'كولا', 'مشروب غازي بارد.', 'cola', 1, '1629654613528-5d0a2e4166de'),
  ('drinks', 'سبرايت', 'مشروب غازي بالليمون.', 'sprite', 2, '1621330716555-5cad596c4562'),
  ('drinks', 'عصير برتقال', 'عصير برتقال.', 'orange-juice', 3, '1607690506833-498e04ab3ffa'),
  ('drinks', 'ليمون ونعناع', 'ليمون بارد مع نعناع.', 'mint-lemonade', 4, '1513558161293-cdaf765ed2fd'),
  ('drinks', 'عصير مانجو', 'عصير مانجو.', 'mango-juice', 5, '1697642452436-9c40773cbcbb'),
  ('drinks', 'مياه معدنية', 'قنينة مي باردة.', 'water', 6, '1559839914-17aae19cec71'),
  ('drinks', 'آيس كوفي', 'قهوة باردة مع ثلج.', 'iced-coffee', 7, '1761673930163-8d3d6d73cd7a'),
  ('drinks', 'لاتيه', 'قهوة مع حليب.', 'latte', 8, '1760175445000-0e01e193d1cd'),
  ('drinks', 'ميلك شيك فراولة', 'ميلك شيك بالفراولة.', 'strawberry-shake', 9, '1786052594910-9566ca9b9e53'),
  ('drinks', 'ميلك شيك شوكولاتة', 'ميلك شيك بالشوكولاتة.', 'chocolate-shake', 10, '1619158403521-ed9795026d47'),
  ('drinks', 'شاي بالنعناع', 'كاسة شاي بالنعناع.', 'mint-tea', 11, '1701761982204-c3dbcae5b345'),
  ('drinks', 'قهوة عربية', 'فنجان قهوة عربية.', 'arabic-coffee', 12, '1598118822969-421ad3ef6c89'),
  ('drinks', 'كركديه', 'كركديه بارد.', 'hibiscus', 13, '1654922704274-cd34f165c5e7'),
  ('drinks', 'تمر هندي', 'تمر هندي بارد.', 'tamarind', 14, '1788016339142-73964758aa6f'),
  ('drinks', 'سحلب', 'سحلب سخن.', 'sahlab', 15, '1533651131910-36d95c33b6c5');

-- The old menu listed the same pasta under two spellings, with the same price.
delete from public.products a using public.products b
where a.category_id = 'western' and b.category_id = 'western' and a.name_ar = 'باستا الدجاج' and b.name_ar = 'باستا دجاج'
  and a.price is not distinct from b.price;

insert into public.products (id, category_id, name_ar, description_ar, sort_order)
select 'menu-' || s.slug, s.category_id, s.name_ar, s.description_ar, s.sort_order from starter_menu s
where not exists (select 1 from public.products p where p.category_id = s.category_id and p.name_ar = s.name_ar)
on conflict (id) do nothing;

insert into public.product_images (product_id, url)
select p.id, 'https://images.unsplash.com/photo-' || s.photo_id || '?auto=format&fit=crop&w=600&h=450&q=55'
from starter_menu s join public.products p on p.category_id = s.category_id and p.name_ar = s.name_ar
where not exists (select 1 from public.product_images i where i.product_id = p.id);
drop table starter_menu;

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
) as v (product_id, tag) join public.tags t on t.name_ar = v.tag join public.products p on p.id = v.product_id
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
