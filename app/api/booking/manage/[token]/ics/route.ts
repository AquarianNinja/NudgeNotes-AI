import { publicRoute } from '@/server/lib/http';
import { icsFor } from '@/server/services/cs13-booking/service';

/** `.ics` calendar file for a booking (APP10-F003). */
export const GET = publicRoute<undefined, { token: string }>({}, async ({ params }) => {
  const { filename, body } = icsFor(params.token);
  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename.replace(/[^\w.-]/g, '_')}"`,
      'Cache-Control': 'no-store',
    },
  });
});
