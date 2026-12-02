import { notFound } from 'next/navigation';
import { publicPage } from '@/server/services/cs13-booking/service';
import { ApiError } from '@/server/lib/http';
import { PublicFrame } from '@/components/booking/PublicFrame';
import { BookingFlow, type PublicPage } from '@/components/booking/BookingFlow';

function load(slug: string): PublicPage | null {
  try {
    return publicPage(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = load(slug);
  return { title: page ? `Book · ${page.title}` : 'Booking', robots: { index: false } };
}

/** Public booking page (APP10-F003). */
export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = load(slug);
  if (!page) notFound();
  return (
    <PublicFrame title={page.title} subtitle={page.description ?? `Book time with ${page.hostName}.`}>
      {page.types.length === 0 ? <p className="text-[14px] text-fg-2">No meeting types are available right now.</p> : <BookingFlow page={page} />}
    </PublicFrame>
  );
}
