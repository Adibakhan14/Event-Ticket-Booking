export type Role = 'user' | 'admin';
export interface User { id: number; name: string; email: string; role: Role }
export interface EventItem {
  id: number; code: string; name: string; venue: string; category: string;
  dateTime: string; price: number; seatsAvailable: number;
}
export interface Booking {
  id: number; eventId: number; eventCode: string; eventName: string; venue: string;
  eventDateTime: string; tickets: number; totalPrice: number; bookedAt: string;
  status: 'confirmed' | 'cancelled'; canCancel: boolean;
}