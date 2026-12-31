/** Covers are kept as PNG for social previews; pages show the lighter WebP copy (scripts/convert-webp.mjs). */
export const webpSrc = (src: string): string => src.replace(/\.png$/i, '.webp');
