import { FFmpeg } from '@ffmpeg/ffmpeg';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';

let ffmpeg: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;

const getFFmpeg = (onStatus: (status: string) => void): Promise<FFmpeg> => {
  if (ffmpeg?.loaded) return Promise.resolve(ffmpeg);
  if (!loadPromise) {
    loadPromise = (async () => {
      onStatus('در حال بارگیری مبدل مرورگر (فقط بار اول)...');
      const instance = new FFmpeg();
      try {
        await instance.load({ coreURL, wasmURL });
      } catch (error) {
        instance.terminate();
        throw error;
      }
      ffmpeg = instance;
      return instance;
    })().catch((error: unknown) => {
      loadPromise = null;
      throw error;
    });
  }

  return loadPromise;
};

const createFile = (data: Uint8Array, name: string, type: string): File => {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);

  return new File([copy.buffer], name, { type });
};

const createNativeVideoPoster = async (file: File): Promise<File | null> => {
  if (typeof document === 'undefined') return null;

  const video = document.createElement('video');
  const objectUrl = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  try {
    const loaded = await new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (result: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        resolve(result);
      };
      const timeout = window.setTimeout(() => finish(false), 12_000);
      video.addEventListener('loadeddata', () => finish(true), { once: true });
      video.addEventListener('error', () => finish(false), { once: true });
      video.src = objectUrl;
      video.load();
    });
    if (!loaded || !video.videoWidth || !video.videoHeight) return null;

    const scale = Math.min(1, 640 / video.videoWidth, 360 / video.videoHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const posterBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', 0.84);
    });
    return posterBlob ? new File([posterBlob], 'poster.jpg', { type: 'image/jpeg' }) : null;
  } catch (error) {
    console.info('Native video poster generation failed; falling back to FFmpeg.', error);
    return null;
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
};

export async function createVideoPosterInBrowser(
  file: File,
  onStatus: (status: string) => void,
): Promise<File> {
  onStatus('در حال بررسی امکان ساخت پیش‌نمایش با مرورگر...');
  const nativePoster = await createNativeVideoPoster(file);
  if (nativePoster) return nativePoster;

  onStatus('این کدک در مرورگر قابل‌پخش نیست؛ در حال آماده‌سازی مبدل جایگزین...');
  if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
    throw new Error('مرورگر فعلی از ساخت پیش‌نمایش ویدئو پشتیبانی نمی‌کند.');
  }

  const processor = await getFFmpeg(onStatus);
  const suffix = crypto.randomUUID();
  const extension = file.name.toLowerCase().endsWith('.webm') ? 'webm' : 'mp4';
  const inputPath = `poster-source-${suffix}.${extension}`;
  const posterPath = `poster-${suffix}.jpg`;
  let inputCreated = false;
  let posterCreated = false;
  let completed = false;

  try {
    onStatus('در حال ساخت تصویر پیش‌نمایش ویدئو...');
    await processor.writeFile(inputPath, new Uint8Array(await file.arrayBuffer()));
    inputCreated = true;

    const exitCode = await processor.exec([
      '-i',
      inputPath,
      '-frames:v',
      '1',
      '-vf',
      "scale=w='min(640,iw)':h='min(360,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
      '-q:v',
      '4',
      posterPath,
    ], 120_000);
    if (exitCode !== 0) {
      throw new Error('ساخت تصویر پیش‌نمایش ناموفق بود؛ احتمالاً کدک داخلی MP4/WebM پشتیبانی نمی‌شود.');
    }
    posterCreated = true;

    const posterData = await processor.readFile(posterPath);
    if (typeof posterData === 'string') {
      throw new Error('خروجی تصویر پیش‌نمایش معتبر نیست.');
    }

    const poster = createFile(posterData, 'poster.jpg', 'image/jpeg');
    completed = true;
    return poster;
  } finally {
    if (completed && processor.loaded) {
      if (posterCreated) await processor.deleteFile(posterPath);
      if (inputCreated) await processor.deleteFile(inputPath);
    } else {
      processor.terminate();
      if (ffmpeg === processor) {
        ffmpeg = null;
        loadPromise = null;
      }
    }
  }
}
