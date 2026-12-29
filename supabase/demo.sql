-- Sample bookings, orders and messages, so the dashboard is not empty while presenting the project.
-- NOT real customers: names are invented and phones follow an obvious 0590000xxx / 0560000xxx pattern.
-- Run once, by hand. Dates are relative to the day it runs. To remove everything before opening for real:
--   delete from public.reservations where customer_id in (select id from public.customers where phone ~ '^05[69]0000[0-9]{3}$');
--   delete from public.orders where customer_id in (select id from public.customers where phone ~ '^05[69]0000[0-9]{3}$');
--   delete from public.customers where phone ~ '^05[69]0000[0-9]{3}$';
--   delete from public.contact_messages where email like '%@example.com';
do $$
declare
  v_tz text := (select timezone from public.site_settings where id = 1);
  v_today date := (now() at time zone v_tz)::date;
begin
  if exists (select 1 from public.customers where phone ~ '^05[69]0000[0-9]{3}$') then
    raise exception 'The sample data is already there.';
  end if;

  insert into public.customers (full_name, phone, created_at)
  select v.name, v.phone, now() - interval '10 days' from (values
    ('محمد أبو شمالة', '0590000101'), ('أحمد الأسطل', '0560000102'), ('آية شبير', '0590000103'), ('محمود النجار', '0590000104'),
    ('نور الأغا', '0560000105'), ('يوسف أبو عودة', '0590000106'), ('هبة الشوا', '0560000107'), ('خالد المصري', '0590000108'),
    ('سارة أبو ندى', '0590000109'), ('إبراهيم الكحلوت', '0560000110'), ('مريم عاشور', '0590000111'), ('عبد الله حجازي', '0560000112'),
    ('رنا السقا', '0590000113'), ('حسن أبو سلمية', '0590000114'), ('دعاء البطش', '0560000115')
  ) as v (name, phone);

  insert into public.reservations (customer_id, table_id, party_size, starts_at, ends_at, status, notes, created_at)
  select c.id, t.id, v.party, s.at, s.at + interval '90 minutes', v.status::public.reservation_status, v.notes, least(s.at, now()) - interval '1 day'
  from (values
    ('0590000101', 'طاولة 3', 4, -3, '19:00', 'completed', ''),
    ('0560000102', 'طاولة 5', 6, -2, '20:00', 'completed', 'عيد ميلاد'),
    ('0590000103', 'طاولة 1', 2, -2, '18:30', 'no_show', ''),
    ('0590000104', 'طاولة 4', 3, -1, '19:30', 'completed', ''),
    ('0560000105', 'طاولة 2', 2, -1, '21:00', 'cancelled', 'ظرف طارئ'),
    ('0590000106', 'طاولة 3', 4, 0, '18:00', 'confirmed', 'قريب من الشباك لو سمحتوا'),
    ('0560000107', 'طاولة 6', 8, 0, '19:30', 'confirmed', 'جمعة عائلية'),
    ('0590000108', 'طاولة 1', 2, 0, '20:30', 'pending', ''),
    ('0590000109', 'طاولة 5', 5, 1, '19:00', 'confirmed', 'بدنا كرسي أطفال'),
    ('0560000110', 'طاولة 4', 4, 1, '20:00', 'pending', ''),
    ('0590000111', 'طاولة 2', 2, 2, '18:30', 'pending', ''),
    ('0560000112', 'طاولة 6', 7, 3, '20:00', 'confirmed', 'حفلة تخرج'),
    ('0590000113', 'طاولة 3', 3, 4, '19:30', 'pending', '')
  ) as v (phone, table_label, party, day, at_time, status, notes)
  join public.customers c on c.phone = v.phone
  join public.restaurant_tables t on t.label = v.table_label
  cross join lateral (select ((v_today + v.day) + v.at_time::time) at time zone v_tz as at) s;

  create temporary table demo_orders on commit drop as
  select gen_random_uuid() as id, v.* from (values
    (1, '0590000101', 'dine_in', 'completed', '3 days', '', array['بيتزا مارغريتا', 'كولا'], array[2, 3]),
    (2, '0560000102', 'pickup', 'completed', '2 days 4 hours', '', array['برجر بالجبنة', 'سبرايت'], array[2, 2]),
    (3, '0590000114', 'pickup', 'completed', '2 days', 'بدون بصل', array['ساندويتش فاهيتا', 'ليمون ونعناع'], array[3, 3]),
    (4, '0560000115', 'pickup', 'cancelled', '1 day 3 hours', '', array['بيتزا تونة'], array[1]),
    (5, '0590000104', 'dine_in', 'completed', '1 day', '', array['بروست دجاج', 'مياه معدنية', 'كيكة شوكولاتة'], array[2, 2, 1]),
    (6, '0590000108', 'pickup', 'ready', '55 minutes', '', array['بيتزا بيبروني', 'كولا'], array[1, 2]),
    (7, '0560000107', 'dine_in', 'preparing', '35 minutes', 'الأكل للأولاد أول لو سمحتوا', array['بيتزا دجاج', 'برجر دجاج', 'عصير برتقال'], array[2, 2, 4]),
    (8, '0590000111', 'pickup', 'preparing', '25 minutes', '', array['دجاج بالمشروم', 'باستا دجاج'], array[1, 1]),
    (9, '0560000112', 'pickup', 'new', '12 minutes', 'زيادة صوص', array['برجر لحم', 'كولا', 'براونيز'], array[3, 3, 2]),
    (10, '0590000113', 'pickup', 'new', '4 minutes', '', array['وافل نوتيلا', 'لاتيه'], array[2, 2])
  ) as v (n, phone, type, status, age, notes, dishes, quantities);

  insert into public.orders (id, customer_id, type, status, notes, created_at)
  select o.id, c.id, o.type::public.order_type, o.status::public.order_status, o.notes, now() - o.age::interval
  from demo_orders o join public.customers c on c.phone = o.phone;

  -- Dishes that are not on this menu are skipped; prices are copied from the menu like in a real order.
  insert into public.order_items (order_id, line_no, product_id, product_name, unit_price, quantity)
  select o.id, d.line, p.id, p.name_ar, p.price, d.quantity
  from demo_orders o cross join lateral unnest(o.dishes, o.quantities) with ordinality as d (dish, quantity, line)
  join lateral (select * from public.products where name_ar = d.dish order by id limit 1) p on true;
  delete from public.orders o using demo_orders d where o.id = d.id and not exists (select 1 from public.order_items i where i.order_id = o.id);

  insert into public.contact_messages (name, email, message, is_read, created_at) values
    ('محمد أبو شمالة', 'm.abushamala@example.com', 'السلام عليكم، الأكل كان زاكي جدًا والخدمة ممتازة. يعطيكم العافية!', true, now() - interval '3 days'),
    ('نور الأغا', 'nour.alagha@example.com', 'مرحبا، عندكم توصيل ولا بس استلام من المطعم؟', true, now() - interval '2 days'),
    ('خالد المصري', 'khaled.almasri@example.com', 'بدي أحجز لعشرين شخص يوم الخميس، هل في إمكانية؟', false, now() - interval '20 hours'),
    ('سارة أبو ندى', 'sara.abunada@example.com', 'ممكن تضيفوا بيتزا بدون جبنة على المنيو؟ شكرًا.', false, now() - interval '5 hours'),
    ('حسن أبو سلمية', 'hasan.abusalmia@example.com', 'كم سعر صينية الكنافة الكبيرة؟', false, now() - interval '1 hour');
end $$;
