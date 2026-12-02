import { authed } from '@/server/lib/http';
import { searchFacets } from '@/server/services/cs11-knowledge/search';

/** GET /api/search/facets — speaker and tag options for the search filters (owner's own meetings only). */
export const GET = authed({}, async ({ user }) => searchFacets(user.id));
