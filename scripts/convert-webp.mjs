import sharp from 'sharp';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('public/images');

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full);
      continue;
    }
    if (!/\.jpe?g$/i.test(entry.name)) continue;
    const out = full.replace(/\.jpe?g$/i, '.webp');
    const info = await stat(full);
    const outInfo = await stat(out).catch(() => null);
    if (outInfo && outInfo.mtimeMs >= info.mtimeMs) continue;
    await sharp(full).webp({ quality: 82 }).toFile(out);
    console.log('webp:', path.relative(root, out));
  }
}

await walk(root);

// Blog covers and figures: a WebP copy of every PNG an article uses (the PNG stays for social previews).
const used = new Set();
for (const locale of ['he', 'ru']) {
  const dir = path.resolve('src/content/blog', locale);
  for (const file of await readdir(dir)) {
    const text = await readFile(path.join(dir, file), 'utf8');
    for (const [, name] of text.matchAll(/\/images\/blog\/([\w-]+)\.(?:png|webp)/g)) used.add(name);
  }
}
for (const name of used) {
  const src = path.join(root, 'blog', `${name}.png`);
  const out = path.join(root, 'blog', `${name}.webp`);
  const info = await stat(src);
  const outInfo = await stat(out).catch(() => null);
  if (outInfo && outInfo.mtimeMs >= info.mtimeMs) continue;
  await sharp(src).resize({ width: /square/.test(name) ? 800 : 1400, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
  console.log('webp:', path.relative(root, out));
}
