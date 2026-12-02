'use client';

import { ApiClientError } from '@/lib/api';

/** POST a JSON body and save the streamed file the server returns (APP01-F023 downloads). */
export async function downloadFile(url: string, body: unknown): Promise<{ filename: string; bytes: number }> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' });
  if (!res.ok) {
    let code = 'http_error';
    let message = `Export failed (${res.status})`;
    try {
      const j = (await res.json()) as { error?: { code?: string; message?: string } };
      code = j.error?.code ?? code;
      message = j.error?.message ?? message;
    } catch {
      /* not JSON */
    }
    throw new ApiClientError(res.status, code, message);
  }
  const blob = await res.blob();
  const filename = filenameFrom(res.headers.get('content-disposition')) ?? 'export';
  saveBlob(blob, filename);
  return { filename, bytes: blob.size };
}

/** GET a file (e.g. an archive) and save it. */
export async function downloadGet(url: string) {
  const a = document.createElement('a');
  a.href = url;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function filenameFrom(cd: string | null): string | null {
  if (!cd) return null;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(cd);
  if (star) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      /* fall through */
    }
  }
  return /filename="([^"]+)"/i.exec(cd)?.[1] ?? null;
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
