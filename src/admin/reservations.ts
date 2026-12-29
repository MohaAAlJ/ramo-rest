import type { ReservationStatus, StaffReservation } from '../lib/types';

const OPEN: ReservationStatus[] = ['pending', 'confirmed', 'seated'];

/** Still needs staff attention: not finished or cancelled, and its time has not ended. */
export const isUpcoming = (reservation: StaffReservation) =>
  OPEN.includes(reservation.status) && new Date(reservation.ends_at).getTime() >= Date.now();
