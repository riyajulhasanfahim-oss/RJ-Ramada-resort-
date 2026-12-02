import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../lib/firebase';

/**
 * Compresses an uploaded image file client-side via Canvas to a crisp JPEG data URL.
 */
export async function compressImageFile(
  file: File,
  options: { maxWidth?: number; maxDataUrlLength?: number } = {}
): Promise<string> {
  const { maxWidth = 960, maxDataUrlLength = 155000 } = options;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode the selected image.'));
    image.src = rawDataUrl;
  });

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image processing.');
  }

  let quality = 0.78;
  let result = '';

  for (let attempt = 0; attempt < 6; attempt++) {
    canvas.width = Math.max(240, Math.round(width));
    canvas.height = Math.max(160, Math.round(height));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    result = canvas.toDataURL('image/jpeg', quality);
    if (result.length <= maxDataUrlLength) {
      return result;
    }

    if (quality > 0.45) {
      quality -= 0.12;
    } else {
      width *= 0.8;
      height *= 0.8;
    }
  }

  if (result.length > maxDataUrlLength) {
    throw new Error('Image is too large even after compression. Please choose a smaller photo.');
  }
  return result;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Uploads an optimized resort photo (rooms, gallery, logo, hero banner) to Firebase Storage
 * and returns its public download URL, with an automatic compact fallback if the Storage bucket
 * rules are not yet activated on the Firebase project.
 */
export async function uploadResortImage(
  file: File,
  folder: 'rooms' | 'gallery' | 'branding',
  options: { maxWidth?: number; maxDataUrlLength?: number } = {}
): Promise<{ url: string; storageBacked: boolean }> {
  const compressedDataUrl = await compressImageFile(file, options);
  try {
    const blob = dataUrlToBlob(compressedDataUrl);
    const randomSuffix = Math.random().toString(36).slice(2, 8);
    const objectPath = `rj-ramada/${folder}/${Date.now()}_${randomSuffix}.jpg`;
    const storageRef = ref(storage, objectPath);
    const uploadTask = uploadBytes(storageRef, blob, {
      contentType: 'image/jpeg',
      cacheControl: 'public,max-age=31536000',
    });

    // Guard against hanging buckets with a short timeout
    const snap = await Promise.race([
      uploadTask,
      new Promise<never>((_, reject) =>
        window.setTimeout(() => reject(new Error('Storage upload timeout')), 8000)
      ),
    ]);
    const downloadUrl = await getDownloadURL(snap.ref);
    return { url: downloadUrl, storageBacked: true };
  } catch (err) {
    console.warn('Firebase Storage fallback to optimized inline image:', err);
    return { url: compressedDataUrl, storageBacked: false };
  }
}
