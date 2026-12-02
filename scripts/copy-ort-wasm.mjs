// Copies onnxruntime-web WASM assets used by @huggingface/transformers into public/ort
// so the in-browser Whisper engine (CS-07, APP01-F012 prewarm) never depends on a third-party CDN for runtime code.
import { existsSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const candidates = [
  'node_modules/onnxruntime-web/dist',
  'node_modules/@huggingface/transformers/dist',
];
const out = 'public/ort';
mkdirSync(out, { recursive: true });
let copied = 0;
for (const dir of candidates) {
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) {
    if (/^ort-wasm.*\.(wasm|mjs)$/.test(f)) {
      copyFileSync(join(dir, f), join(out, f));
      copied++;
    }
  }
}
console.log(`[copy-ort-wasm] copied ${copied} file(s) to ${out}`);
