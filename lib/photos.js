// Business photos live in the public "business-photos" storage bucket, one folder per business.
const BASE = (process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://hkhyhnrxqtllpqasikyz.supabase.co') + '/storage/v1/object/public/business-photos/';

export const photoUrl = (path) => (path ? BASE + path.split('/').map(encodeURIComponent).join('/') : null);

// Shrinks a picked photo in the browser to at most 1600px wide, as WebP (JPEG where WebP isn't supported).
export async function shrinkPhoto(file, max = 1600) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (!bmp) throw new Error('That file doesn’t look like a photo. Try a JPG or PNG.');
  const scale = Math.min(1, max / bmp.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.82));
  if (blob && blob.type === 'image/webp') return { blob, ext: 'webp', type: 'image/webp' };
  const jpg = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.85));
  return { blob: jpg, ext: 'jpg', type: 'image/jpeg' };
}
