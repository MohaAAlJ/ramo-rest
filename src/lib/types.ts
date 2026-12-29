export type Role = 'owner' | 'admin' | 'server' | 'client';
export type ReservationStatus = 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show';
export type OrderStatus = 'new' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type OrderType = 'pickup' | 'dine_in';

export interface Category {
  id: string;
  name_ar: string;
  emoji: string;
  sort_order: number;
  is_active: boolean;
}

/** One row of the `menu_products` view. A null price means "not announced yet". */
export interface Product {
  id: string;
  category_id: string;
  name_ar: string;
  description_ar: string;
  price: number | null;
  available: boolean;
  featured: boolean;
  sort_order: number;
  images: string[];
  tags: string[];
}

/** Input of the `save_product` function. An empty id creates a new product. */
export type ProductDraft = Product;

export interface SiteSettings {
  about_ar: string;
  vision_ar: string;
  mission_ar: string;
  address_ar: string;
  maps_url: string;
  phone: string;
  email: string;
  instagram_url: string;
  facebook_url: string;
  timezone: string;
}

export interface OpeningHours {
  weekday: number; // 0 = Sunday
  opens_at: string; // "12:00:00"
  closes_at: string;
  is_closed: boolean;
}

export interface Slot {
  slot: string;
  free_tables: number;
}

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  role: Role;
  created_at: string;
}

export interface RestaurantTable {
  id: number;
  label: string;
  seats: number;
  is_active: boolean;
}

export interface StaffReservation {
  id: string;
  reference: string;
  party_size: number;
  starts_at: string;
  ends_at: string;
  status: ReservationStatus;
  notes: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  table_label: string;
}

export interface StaffOrder {
  id: string;
  reference: string;
  type: OrderType;
  status: OrderStatus;
  notes: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  items: { product_name: string; quantity: number; unit_price: number | null }[];
  total: number | null;
  has_unpriced_items: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  is_read: boolean;
  created_at: string;
}
