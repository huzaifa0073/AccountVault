function imageFileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', reject);
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener('load', () => resolve(img));
    img.addEventListener('error', reject);
    img.src = src;
  });
}

/** Resize a loaded image element to a small WebP data URL. */
async function resizeImageToWebpDataUrl(image, maxSize = 192, quality = 0.86) {
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/webp', quality);
}

/**
 * Shrink oversized data-URL avatars so they can encrypt + sync to cloud.
 * Remote https URLs and already-small data URLs are returned unchanged.
 */
export async function compressAvatarDataUrl(value) {
  const src = String(value || '').trim();
  if (!src) return '';
  if (!src.startsWith('data:image/')) return src;
  if (src.startsWith('data:image/svg+xml')) return src;
  // Already compact enough for vault sync (resized WebP is typically ~10–30KB).
  if (src.length <= 80_000) return src;

  try {
    const image = await loadImage(src);
    return await resizeImageToWebpDataUrl(image);
  } catch {
    return src;
  }
}

/** Resize non-SVG profile images to a small WebP data URL. */
export async function profileImageFileToDataUrl(file) {
  if (file.type === 'image/svg+xml') {
    return imageFileToDataUrl(file);
  }

  const originalDataUrl = await imageFileToDataUrl(file);
  const image = await loadImage(originalDataUrl);
  return resizeImageToWebpDataUrl(image);
}
