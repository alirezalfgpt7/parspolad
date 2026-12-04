const MAX_PIXELS = 25_000_000;

const createWebpVariant = async (image: ImageBitmap, width: number, name: string): Promise<File> => {
  const scale = Math.min(1, width / image.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('ساخت بوم پردازش تصویر در مرورگر ناموفق بود.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('تبدیل تصویر به WebP در مرورگر ناموفق بود.'));
    }, 'image/webp', 0.88);
  });
  if (blob.type !== 'image/webp') {
    throw new Error('مرورگر فعلی از خروجی WebP پشتیبانی نمی‌کند.');
  }

  return new File([blob], name, { type: 'image/webp' });
};

export async function createImageThumbnailInBrowser(source: Blob): Promise<File> {
  if (typeof createImageBitmap !== 'function') {
    throw new Error('مرورگر فعلی از ساخت پیش‌نمایش تصویر پشتیبانی نمی‌کند.');
  }

  const image = await createImageBitmap(source, { imageOrientation: 'from-image' });
  try {
    if (image.width * image.height > MAX_PIXELS) {
      throw new Error('ابعاد تصویر بزرگ‌تر از حد امن پردازش است.');
    }

    return await createWebpVariant(image, 320, 'thumbnail.webp');
  } finally {
    image.close();
  }
}
