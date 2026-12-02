'use client';

/**
 * Client-only export helpers (UF-01 export): download files, resolve theme tokens to their current computed
 * values for standalone SVG/PNG files, and rasterise the static SVG with html-to-image.
 */
import { toBlob } from 'html-to-image';
import { ALL_TOKENS, type TokenName } from './theme';

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(filename: string, text: string, mime: string) {
  downloadBlob(filename, new Blob([text], { type: `${mime};charset=utf-8` }));
}

/** Current values of the design tokens (light or dark), so exported files match what the owner sees. */
export function resolvedTokenColors(): Record<TokenName, string> {
  const cs = getComputedStyle(document.documentElement);
  return Object.fromEntries(ALL_TOKENS.map((t) => [t, cs.getPropertyValue(`--${t}`).trim() || 'currentColor'])) as Record<TokenName, string>;
}

/** PNG of the full map: render the static SVG off-screen and rasterise it with html-to-image. */
export async function svgToPngBlob(svg: string, width: number, height: number): Promise<Blob> {
  const holder = document.createElement('div');
  holder.setAttribute('aria-hidden', 'true');
  holder.style.position = 'fixed';
  holder.style.left = '-100000px';
  holder.style.top = '0';
  holder.style.width = `${width}px`;
  holder.style.height = `${height}px`;
  holder.innerHTML = svg;
  document.body.appendChild(holder);
  try {
    const blob = await toBlob(holder, { width, height, pixelRatio: Math.min(2, Math.max(1, 4000 / Math.max(width, height))), cacheBust: true });
    if (!blob) throw new Error('png_failed');
    return blob;
  } finally {
    holder.remove();
  }
}
