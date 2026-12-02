'use client';

/**
 * Photo moments on the device (APP13-F001): re-encode the photo (which also drops location and
 * other metadata) and read its text with tesseract.js in the browser. The image is never sent to
 * a third party for OCR; tesseract downloads its engine and English language data from its CDN.
 */
export async function prepareImage(file: Blob, maxDim = 2560, quality = 0.85): Promise<{ blob: Blob; width: number; height: number }> {
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    bitmap = null;
  }
  let width: number;
  let height: number;
  let draw: (c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, w: number, h: number) => void;
  if (bitmap) {
    width = bitmap.width;
    height = bitmap.height;
    const b = bitmap;
    draw = (c, w, h) => c.drawImage(b, 0, 0, w, h);
  } else {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error('image_decode_failed'));
        i.src = url;
      });
      width = img.naturalWidth;
      height = img.naturalHeight;
      draw = (c, w, h) => c.drawImage(img, 0, 0, w, h);
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }
  }
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  let blob: Blob;
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(w, h);
    const c = canvas.getContext('2d')!;
    draw(c, w, h);
    blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
  } else {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!, w, h);
    blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode_failed'))), 'image/jpeg', quality));
  }
  bitmap?.close();
  return { blob, width: w, height: h };
}

type TesseractWorker = { recognize: (img: Blob) => Promise<{ data: { text: string } }>; terminate: () => Promise<unknown> };
let worker: Promise<TesseractWorker> | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let progressFn: ((p: number) => void) | null = null;

async function getWorker(): Promise<TesseractWorker> {
  worker ??= (async () => {
    const T = await import('tesseract.js');
    const create = (T as unknown as { createWorker: typeof import('tesseract.js').createWorker }).createWorker ?? T.default.createWorker;
    const w = await create('eng', 1, {
      logger: (m: { status: string; progress: number }) => {
        if (m.status === 'recognizing text') progressFn?.(m.progress);
      },
    });
    return w as unknown as TesseractWorker;
  })();
  try {
    return await worker;
  } catch (err) {
    worker = null;
    throw err;
  }
}

/** Recognise text on the device. Resolves '' when nothing readable is found. */
export async function recognizeText(image: Blob, onProgress?: (p: number) => void): Promise<string> {
  if (idleTimer) clearTimeout(idleTimer);
  const w = await getWorker();
  progressFn = onProgress ?? null;
  try {
    const { data } = await w.recognize(image);
    return (data.text ?? '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  } finally {
    progressFn = null;
    idleTimer = setTimeout(() => {
      const cur = worker;
      worker = null;
      void cur?.then((x) => x.terminate()).catch(() => {});
    }, 60_000);
  }
}
