import type { OrderStatus, OrderType, ReservationStatus, Role } from '../lib/types';

export type Tone = 'attention' | 'progress' | 'good' | 'done' | 'bad';
type StatusInfo = { label: string; tone: Tone };

export const ROLES: Record<Role, string> = { owner: 'مالك', admin: 'مدير', server: 'موظف صالة', client: 'زبون' };

export const ORDER_TYPES: Record<OrderType, string> = { pickup: 'استلام من المطعم', dine_in: 'داخل المطعم' };

export const ORDER_STATUS: Record<OrderStatus, StatusInfo> = {
  new: { label: 'جديد', tone: 'attention' },
  preparing: { label: 'قيد التحضير', tone: 'progress' },
  ready: { label: 'جاهز', tone: 'good' },
  completed: { label: 'مكتمل', tone: 'done' },
  cancelled: { label: 'ملغي', tone: 'bad' },
};

export const RESERVATION_STATUS: Record<ReservationStatus, StatusInfo> = {
  pending: { label: 'بانتظار التأكيد', tone: 'attention' },
  confirmed: { label: 'مؤكد', tone: 'good' },
  seated: { label: 'على الطاولة', tone: 'progress' },
  completed: { label: 'مكتمل', tone: 'done' },
  cancelled: { label: 'ملغي', tone: 'bad' },
  no_show: { label: 'لم يحضر', tone: 'bad' },
};
