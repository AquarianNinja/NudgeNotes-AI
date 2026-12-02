import type { MetadataRoute } from 'next';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/lib/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: PRODUCT_NAME,
    short_name: 'Nudge',
    description: PRODUCT_TAGLINE,
    start_url: '/home',
    display: 'standalone',
    background_color: '#f7f7f3',
    theme_color: '#f7f7f3',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    shortcuts: [
      { name: 'Record', url: '/record', description: 'Start a recording (consent is confirmed first)' },
      { name: 'Search', url: '/search' },
    ],
  };
}
