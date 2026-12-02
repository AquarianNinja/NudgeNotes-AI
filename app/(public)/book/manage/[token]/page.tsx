import { PublicFrame } from '@/components/booking/PublicFrame';
import { ManageBooking } from '@/components/booking/ManageBooking';

export const metadata = { title: 'Your booking', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };

/** Tokenised reschedule / cancel page (APP10-F003). The token is only ever compared by hash. */
export default async function ManageBookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <PublicFrame title="Your booking" subtitle="Reschedule or cancel. Keep this link private.">
      <ManageBooking token={token} />
    </PublicFrame>
  );
}
