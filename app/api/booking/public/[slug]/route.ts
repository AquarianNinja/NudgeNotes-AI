import { publicRoute } from '@/server/lib/http';
import { publicPage } from '@/server/services/cs13-booking/service';

/** Public booking page data (APP10-F003): no owner email, no calendar details — free/busy only. */
export const GET = publicRoute<undefined, { slug: string }>({}, async ({ params }) => ({ page: publicPage(params.slug) }));
