import { authed } from '@/server/lib/http';
import { listBookings } from '@/server/services/cs13-booking/service';
import { ownerBookingView } from '@/server/services/cs13-booking/views';

/** Owner's bookings (pending approval first). */
export const GET = authed({}, async ({ user }) => ({ bookings: listBookings(user.id).map(ownerBookingView) }));
