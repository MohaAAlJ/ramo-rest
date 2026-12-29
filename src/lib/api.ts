import { supabase } from './supabase';
import type {
  Category, ContactMessage, OpeningHours, OrderStatus, OrderType, Product, ProductDraft, Profile, ReservationStatus,
  RestaurantTable, Role, SiteSettings, Slot, StaffOrder, StaffReservation,
} from './types';

// Every database call lives here. All functions throw on failure; show `errorMessage(error)` to the user.

const messages: Record<string, string> = {
  INVALID_NAME: 'اكتب اسمًا صحيحًا (حرفين على الأقل).',
  INVALID_PHONE: 'رقم الجوال غير صحيح.',
  SLOT_UNAVAILABLE: 'هذا الموعد لم يعد متاحًا. اختر موعدًا آخر.',
  TOO_MANY_REQUESTS: 'وصلنا منك أكثر من طلب. جرّب لاحقًا أو تواصل معنا.',
  EMPTY_ORDER: 'السلة فارغة.',
  ITEM_UNAVAILABLE: 'أحد الأصناف لم يعد متوفرًا. حدّث السلة وجرّب مرة ثانية.',
  LAST_OWNER: 'لازم يبقى مالك واحد على الأقل.',
  NOT_ALLOWED: 'ليس لديك صلاحية لهذا الإجراء.',
  'Invalid login credentials': 'اسم المستخدم أو كلمة المرور غير صحيحة.',
  'row-level security': 'ليس لديك صلاحية لهذا الإجراء.',
  'permission denied': 'ليس لديك صلاحية لهذا الإجراء.',
  'violates foreign key': 'لا يمكن الحذف لأن هناك بيانات مرتبطة بهذا العنصر.',
  'violates RESTRICT': 'لا يمكن الحذف لأن هناك بيانات مرتبطة بهذا العنصر.', // wording in newer Postgres versions
  'duplicate key': 'هذا الاسم أو المعرّف مستخدم من قبل.',
  reservations_no_overlap: 'الطاولة محجوزة في نفس الوقت.',
  'Failed to fetch': 'تعذّر الاتصال بالخادم. تحقق من الإنترنت وجرّب مرة ثانية.',
};

export function errorMessage(error: unknown): string {
  const text = error && typeof error === 'object' && 'message' in error ? String(error.message) : '';
  const known = Object.keys(messages).find((key) => text.includes(key));
  return known ? messages[known] : 'صار خطأ غير متوقع. جرّب مرة ثانية.';
}

type Result<T> = PromiseLike<{ data: T | null; error: { message: string } | null }>;
async function unwrap<T>(request: Result<unknown>): Promise<T> {
  const { data, error } = await request;
  if (error) throw error;
  return data as T;
}
/** RLS turns a forbidden update into "0 rows changed" rather than an error, so ask for the rows back and check. */
async function mustChange(request: Result<unknown[]>): Promise<void> {
  const rows = await unwrap<unknown[]>(request);
  if (!rows?.length) throw new Error('NOT_ALLOWED');
}

// ------------------------------------------------------------ public site
export const getCategories = () => unwrap<Category[]>(supabase.from('categories').select('*').order('sort_order'));
export const getProducts = () => unwrap<Product[]>(supabase.from('menu_products').select('*').order('sort_order'));
export const getSettings = () => unwrap<SiteSettings>(supabase.from('site_settings').select('*').eq('id', 1).single());
export const getOpeningHours = () => unwrap<OpeningHours[]>(supabase.from('opening_hours').select('*').order('weekday'));

/** `date` is a plain YYYY-MM-DD day in the restaurant's timezone. */
export const getSlots = (date: string, party: number) =>
  unwrap<Slot[]>(supabase.rpc('available_slots', { p_date: date, p_party: party }));

export const createReservation = (input: { name: string; phone: string; party: number; startsAt: string; notes: string }) =>
  unwrap<string>(supabase.rpc('create_reservation', {
    p_name: input.name, p_phone: input.phone, p_party: input.party, p_starts_at: input.startsAt, p_notes: input.notes,
  }));

export const placeOrder = (input: { name: string; phone: string; type: OrderType; notes: string; items: { product_id: string; quantity: number }[] }) =>
  unwrap<string>(supabase.rpc('place_order', {
    p_name: input.name, p_phone: input.phone, p_type: input.type, p_items: input.items, p_notes: input.notes,
  }));

export const submitMessage = (input: { name: string; email: string; message: string }) =>
  unwrap<null>(supabase.rpc('submit_message', { p_name: input.name, p_email: input.email, p_message: input.message }));

// ------------------------------------------------------------------ staff
export const getProfile = (id: string) => unwrap<Profile>(supabase.from('profiles').select('*').eq('id', id).single());
export const getProfiles = () => unwrap<Profile[]>(supabase.from('profiles').select('*').order('created_at'));
export const setUserRole = (id: string, role: Role) => unwrap<null>(supabase.rpc('set_user_role', { p_user: id, p_role: role }));

export const saveProduct = (draft: ProductDraft) => unwrap<string>(supabase.rpc('save_product', { p: draft }));
export const deleteProduct = (id: string) => mustChange(supabase.from('products').delete().eq('id', id).select());
export const setProductAvailable = (id: string, available: boolean) =>
  mustChange(supabase.from('products').update({ available }).eq('id', id).select());

/** Uploads a photo to the public `product-images` bucket and returns its URL. */
export async function uploadProductImage(file: File): Promise<string> {
  const extension = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }[file.type];
  if (!extension) throw new Error('UNSUPPORTED_IMAGE');
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

export const saveCategory = (category: Category) =>
  mustChange(supabase.from('categories').upsert(category, { onConflict: 'id' }).select());
export const deleteCategory = (id: string) => mustChange(supabase.from('categories').delete().eq('id', id).select());

export const getReservations = () =>
  unwrap<StaffReservation[]>(supabase.from('staff_reservations').select('*').order('starts_at', { ascending: false }).limit(300));
export const setReservationStatus = (id: string, status: ReservationStatus) =>
  mustChange(supabase.from('reservations').update({ status }).eq('id', id).select());

export const getOrders = () =>
  unwrap<StaffOrder[]>(supabase.from('staff_orders').select('*').order('created_at', { ascending: false }).limit(300));
export const setOrderStatus = (id: string, status: OrderStatus) =>
  mustChange(supabase.from('orders').update({ status }).eq('id', id).select());

export const getMessages = () =>
  unwrap<ContactMessage[]>(supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(300));
export const setMessageRead = (id: string, is_read: boolean) =>
  mustChange(supabase.from('contact_messages').update({ is_read }).eq('id', id).select());
export const deleteMessage = (id: string) => mustChange(supabase.from('contact_messages').delete().eq('id', id).select());

export const getTables = () => unwrap<RestaurantTable[]>(supabase.from('restaurant_tables').select('*').order('id'));
export const addTable = (label: string, seats: number) =>
  mustChange(supabase.from('restaurant_tables').insert({ label, seats, is_active: true }).select());
export const updateTable = ({ id, label, seats, is_active }: RestaurantTable) =>
  mustChange(supabase.from('restaurant_tables').update({ label, seats, is_active }).eq('id', id).select());

export const saveSettings = (settings: SiteSettings) => {
  const { about_ar, vision_ar, mission_ar, address_ar, maps_url, phone, email, instagram_url, facebook_url } = settings;
  return mustChange(supabase.from('site_settings')
    .update({ about_ar, vision_ar, mission_ar, address_ar, maps_url, phone, email, instagram_url, facebook_url }).eq('id', 1).select());
};
export const saveOpeningHours = ({ weekday, opens_at, closes_at, is_closed }: OpeningHours) =>
  mustChange(supabase.from('opening_hours').update({ opens_at, closes_at, is_closed }).eq('weekday', weekday).select());
