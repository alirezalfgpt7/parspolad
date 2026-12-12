import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FileUploader } from './FileUploader.tsx';

const mocks = vi.hoisted(() => ({
  addToast: vi.fn(),
  apiBlob: vi.fn(),
  apiMultipartRequest: vi.fn(),
  apiRequest: vi.fn(),
  createImageThumbnailInBrowser: vi.fn(),
  createVideoPosterInBrowser: vi.fn(),
  fileToBase64: vi.fn(),
  language: 'fa' as 'fa' | 'en',
}));

vi.mock('../../services/api.ts', () => ({
  apiBlob: mocks.apiBlob,
  apiMultipartRequest: mocks.apiMultipartRequest,
  apiRequest: mocks.apiRequest,
  fileToBase64: mocks.fileToBase64,
  mediaUrl: (path: string) => path,
}));

vi.mock('../../services/browserVideoThumbnail.ts', () => ({
  createVideoPosterInBrowser: mocks.createVideoPosterInBrowser,
}));

vi.mock('../../services/browserImageThumbnail.ts', () => ({
  createImageThumbnailInBrowser: mocks.createImageThumbnailInBrowser,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: { addToast: typeof mocks.addToast; language: 'fa' | 'en' }) => unknown) =>
    selector({ addToast: mocks.addToast, language: mocks.language }),
}));

describe('FileUploader', () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    mocks.language = 'fa';
  });

  it('renders the compact camera trigger without a duplicate file preview', () => {
    render(
      <div className="relative">
        <FileUploader
          variant="icon-button"
          currentUrl="/storage/avatars/current.png"
          label="تغییر تصویر پروفایل"
          onUploaded={() => undefined}
        />
      </div>,
    );

    expect(screen.getByRole('button', { name: 'تغییر تصویر پروفایل' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'انتخاب از کتابخانه رسانه' })).toBeTruthy();
    expect(screen.queryByText('پیش‌نمایش فایل فعلی')).toBeNull();
    expect(screen.queryByText('/storage/avatars/current.png')).toBeNull();
  });

  it('localizes the media-library picker and default upload label in English', async () => {
    mocks.language = 'en';
    mocks.apiRequest.mockResolvedValue({ data: [], meta: { last_page: 1 } });
    const { container } = render(<FileUploader onUploaded={() => undefined} />);

    expect(screen.getByText('Choose or drop a file (JPG, PNG, WEBP, GIF, MP4, WEBM, PDF, DOCX, ZIP)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Choose from media library' }));

    expect(await screen.findByRole('heading', { name: 'Select a file from the media library' })).toBeTruthy();
    expect(screen.getByText('No compatible files on this page. Check other pages or upload a file.')).toBeTruthy();
    expect(container.querySelector('input[type="file"]')).toBeTruthy();
  });

  it('creates and saves a poster automatically after uploading a video', async () => {
    const uploadedMedia = {
      id: 45,
      name: 'new-video.mp4',
      url: '/storage/uploads/new-video.mp4',
      mime_type: 'video/mp4',
      extension: 'mp4',
      size_bytes: 4096,
      folder: 'uploads',
      requires_auth: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    const poster = new File(['jpeg'], 'poster.jpg', { type: 'image/jpeg' });
    const onUploaded = vi.fn();
    mocks.fileToBase64.mockResolvedValue('data:video/mp4;base64,video');
    mocks.apiRequest.mockResolvedValue({ data: uploadedMedia });
    mocks.createVideoPosterInBrowser.mockResolvedValue(poster);
    mocks.apiMultipartRequest.mockResolvedValue({ data: { id: 46, variant: 'poster' } });

    const { container } = render(<FileUploader onUploaded={onUploaded} />);
    const video = new File(['mp4'], 'new-video.mp4', { type: 'video/mp4' });
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [video] },
    });

    await waitFor(() => expect(mocks.apiMultipartRequest).toHaveBeenCalledTimes(1));
    const [endpoint, form] = mocks.apiMultipartRequest.mock.calls[0] as [string, FormData];
    expect(endpoint).toBe('/admin/media/45/thumbnail');
    expect(form.get('variant')).toBe('poster');
    expect(form.get('file')).toBeInstanceOf(File);
    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith(uploadedMedia.url, {
      ...uploadedMedia,
      thumbnail_url: '/api/v1/media/45/thumbnail',
    }));
    expect(mocks.createVideoPosterInBrowser).toHaveBeenCalledWith(video, expect.any(Function));
  });

  it('renders existing WebM media with controls and an explicit video MIME type', () => {
    const { container } = render(
      <FileUploader
        currentUrl="/storage/uploads/current.webm"
        onUploaded={() => undefined}
      />,
    );
    const video = container.querySelector('video');

    expect(video?.hasAttribute('controls')).toBe(true);
    expect(video?.querySelector('source')?.getAttribute('type')).toBe('video/webm');
    expect(video?.querySelector('source')?.getAttribute('src')).toBe('/storage/uploads/current.webm');
  });

  it('uploads large WebM files in bounded chunks before saving the preview poster', async () => {
    const uploadedMedia = {
      id: 46,
      name: 'large-video.webm',
      url: '/storage/uploads/large-video.webm',
      mime_type: 'video/webm',
      extension: 'webm',
      size_bytes: 5 * 1024 * 1024 + 1,
      folder: 'uploads',
      requires_auth: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    const poster = new File(['jpeg'], 'poster.jpg', { type: 'image/jpeg' });
    const onUploaded = vi.fn();
    mocks.createVideoPosterInBrowser.mockResolvedValue(poster);
    mocks.apiMultipartRequest.mockImplementation((endpoint: string, form: FormData) => {
      if (endpoint === '/admin/media/upload-chunk') {
        const index = Number(form.get('chunk_index'));
        return Promise.resolve(index === 5 ? { data: uploadedMedia } : { data: { received_chunks: index + 1 } });
      }

      return Promise.resolve({ data: { id: 47, variant: 'poster' } });
    });

    const { container } = render(<FileUploader onUploaded={onUploaded} />);
    const video = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large-video.webm', { type: 'video/webm' });
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [video] },
    });

    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith(uploadedMedia.url, {
      ...uploadedMedia,
      thumbnail_url: '/api/v1/media/46/thumbnail',
    }));

    const chunkRequests = mocks.apiMultipartRequest.mock.calls
      .filter(([endpoint]) => endpoint === '/admin/media/upload-chunk');
    expect(chunkRequests).toHaveLength(6);
    expect(chunkRequests.map(([, form]) => Number((form as FormData).get('chunk_index')))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(((chunkRequests[0][1] as FormData).get('file') as File).size).toBe(1024 * 1024);
    expect(((chunkRequests[5][1] as FormData).get('file') as File).size).toBe(1);
    expect(mocks.apiRequest).not.toHaveBeenCalled();
    expect(mocks.apiMultipartRequest).toHaveBeenCalledWith(
      '/admin/media/46/thumbnail',
      expect.any(FormData),
    );
  });

  it('creates a hidden thumbnail variant after uploading a static image', async () => {
    const uploadedMedia = {
      id: 48,
      name: 'new-image.png',
      url: '/storage/uploads/new-image.png',
      mime_type: 'image/png',
      extension: 'png',
      size_bytes: 4096,
      folder: 'uploads',
      requires_auth: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    const thumbnail = new File(['webp'], 'thumbnail.webp', { type: 'image/webp' });
    const onUploaded = vi.fn();
    mocks.fileToBase64.mockResolvedValue('data:image/png;base64,image');
    mocks.apiRequest.mockResolvedValue({ data: uploadedMedia });
    mocks.createImageThumbnailInBrowser.mockResolvedValue(thumbnail);
    mocks.apiMultipartRequest.mockResolvedValue({ data: { id: 49, variant: 'thumbnail' } });

    const { container } = render(<FileUploader onUploaded={onUploaded} />);
    const image = new File(['png'], 'new-image.png', { type: 'image/png' });
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [image] },
    });

    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith(uploadedMedia.url, {
      ...uploadedMedia,
      thumbnail_url: '/api/v1/media/48/thumbnail',
    }));

    const [endpoint, form] = mocks.apiMultipartRequest.mock.calls[0] as [string, FormData];
    expect(endpoint).toBe('/admin/media/48/thumbnail');
    expect(form.get('variant')).toBe('thumbnail');
    expect(form.get('file')).toBe(thumbnail);
    expect(mocks.createImageThumbnailInBrowser).toHaveBeenCalledWith(image);
  });

  it('does not start another upload while the selected file is still uploading', async () => {
    const uploadedMedia = {
      id: 45,
      name: 'document.pdf',
      url: '/storage/uploads/document.pdf',
      mime_type: 'application/pdf',
      extension: 'pdf',
      size_bytes: 4096,
      folder: 'uploads',
      requires_auth: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    mocks.fileToBase64.mockResolvedValue('data:application/pdf;base64,document');
    mocks.apiRequest.mockResolvedValue({ data: uploadedMedia });

    const { container } = render(<FileUploader onUploaded={() => undefined} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const documentFile = new File(['pdf'], 'document.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [documentFile] } });
    fireEvent.change(input, { target: { files: [documentFile] } });

    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledTimes(1));
  });

  it('lets users select an accepted file from the media library', async () => {
    const libraryMedia = {
      id: 64,
      name: 'existing-document.pdf',
      url: '/storage/uploads/existing-document.pdf',
      mime_type: 'application/pdf',
      extension: 'pdf',
      size_bytes: 4096,
      folder: 'documents',
      requires_auth: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    const onUploaded = vi.fn();
    mocks.apiRequest.mockResolvedValue({
      data: [
        libraryMedia,
        { ...libraryMedia, id: 65, name: 'image.png', url: '/storage/uploads/image.png', mime_type: 'image/png', extension: 'png' },
      ],
      meta: { last_page: 1 },
    });

    render(<FileUploader accept=".pdf" onUploaded={onUploaded} />);
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب از کتابخانه رسانه' }));

    const fileButton = await screen.findByRole('button', { name: /existing-document\.pdf/ });
    expect(screen.queryByRole('button', { name: /image\.png/ })).toBeNull();
    fireEvent.click(fileButton);

    expect(onUploaded).not.toHaveBeenCalled();
    expect(screen.getByText('فایل انتخاب‌شده')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' })[0]);

    expect(onUploaded).toHaveBeenCalledWith(libraryMedia.url, libraryMedia);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows images and WebM files together by default for fields accepting both', async () => {
    const libraryImage = {
      id: 75,
      name: 'equipment.webp',
      url: '/storage/uploads/equipment.webp',
      thumbnail_url: '/api/v1/media/75/thumbnail',
      mime_type: 'image/webp',
      extension: 'webp',
      size_bytes: 4096,
      folder: 'uploads',
      requires_auth: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    const libraryVideo = {
      id: 76,
      name: 'animation.webm',
      url: '/storage/uploads/animation.webm',
      preview_url: '/api/v1/media/76/preview',
      thumbnail_url: '/api/v1/media/76/thumbnail',
      mime_type: 'video/webm',
      extension: 'webm',
      size_bytes: 4096,
      folder: 'uploads',
      requires_auth: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    const onUploaded = vi.fn();
    mocks.apiRequest
      .mockResolvedValueOnce({ data: [libraryImage, libraryVideo], meta: { last_page: 1 } });

    const ControlledUploader = () => {
      const [value, setValue] = useState('');
      return (
        <FileUploader
          accept=".png,.webp,.mp4,.webm"
          currentUrl={value}
          onUploaded={(url, media) => {
            onUploaded(url, media);
            setValue(url);
          }}
        />
      );
    };
    const { container } = render(<ControlledUploader />);
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب از کتابخانه رسانه' }));
    expect(await screen.findByRole('button', { name: /equipment\.webp/ })).toBeTruthy();
    const videoButton = await screen.findByRole('button', { name: /animation\.webm/ });
    expect(mocks.apiRequest).toHaveBeenNthCalledWith(
      1,
      '/admin/media?page=1&per_page=40&type=all',
    );
    expect(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' }).every((button) => (
      (button as HTMLButtonElement).disabled
    ))).toBe(true);

    fireEvent.click(videoButton);
    expect(videoButton.getAttribute('aria-pressed')).toBe('true');
    expect(onUploaded).not.toHaveBeenCalled();
    expect(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' }).every((button) => (
      !(button as HTMLButtonElement).disabled
    ))).toBe(true);
    fireEvent.click(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' })[0]);

    expect(onUploaded).toHaveBeenCalledWith('/api/v1/media/76/preview#video', libraryVideo);
    expect(container.querySelector('video')?.getAttribute('poster')).toBe('/api/v1/media/76/thumbnail');
  });

  it('confirms a private WebM for a public video field and shows its selected preview', async () => {
    const privateVideo = {
      id: 91,
      name: 'wellhead-test.webm',
      url: '/api/v1/media/91/download',
      preview_url: '/api/v1/media/91/preview',
      thumbnail_url: '/api/v1/media/91/thumbnail',
      mime_type: 'video/webm',
      extension: 'webm',
      size_bytes: 4096,
      folder: 'hero',
      requires_auth: true,
      created_at: '2026-01-01T00:00:00Z',
    };
    const publicVideo = {
      ...privateVideo,
      url: '/storage/hero/wellhead-test.webm',
      requires_auth: false,
    };
    const onUploaded = vi.fn();
    mocks.apiRequest
      .mockResolvedValueOnce({ data: [privateVideo], meta: { last_page: 1 } })
      .mockResolvedValueOnce({ data: publicVideo });

    const ControlledUploader = () => {
      const [value, setValue] = useState('');
      return (
        <FileUploader
          accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm"
          currentUrl={value}
          onUploaded={(url, media) => {
            onUploaded(url, media);
            setValue(url);
          }}
          publicOnly
        />
      );
    };
    const { container } = render(<ControlledUploader />);
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب از کتابخانه رسانه' }));

    const videoSelection = await screen.findByRole('button', { name: /wellhead-test\.webm/ });
    expect(mocks.apiRequest).toHaveBeenNthCalledWith(
      1,
      '/admin/media?page=1&per_page=40&type=all',
    );
    fireEvent.click(videoSelection);
    expect(videoSelection.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' }).every((button) => (
      !(button as HTMLButtonElement).disabled
    ))).toBe(true);

    fireEvent.click(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' })[0]);

    await waitFor(() => {
      expect(mocks.apiRequest).toHaveBeenNthCalledWith(
        2,
        '/admin/media/91',
        { method: 'PUT', body: JSON.stringify({ requires_auth: false }) },
      );
      expect(onUploaded).toHaveBeenCalledWith(
        publicVideo.url,
        expect.objectContaining({ id: 91, requires_auth: false }),
      );
    });
    expect(container.querySelector('video[src="/storage/hero/wellhead-test.webm"]')).not.toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('includes private library media and updates its visibility for a public section', async () => {
    const privateMedia = {
      id: 82,
      name: 'equipment.webp',
      url: '/api/v1/media/82/download',
      mime_type: 'image/webp',
      extension: 'webp',
      size_bytes: 4096,
      folder: 'uploads',
      requires_auth: true,
      created_at: '2026-01-01T00:00:00Z',
    };
    const publicMedia = { ...privateMedia, url: '/storage/uploads/equipment.webp', requires_auth: false };
    const onUploaded = vi.fn();
    mocks.apiBlob.mockResolvedValue(new Blob(['thumbnail'], { type: 'image/webp' }));
    mocks.apiRequest
      .mockResolvedValueOnce({ data: [privateMedia], meta: { last_page: 1 } })
      .mockResolvedValueOnce({ data: publicMedia });

    render(<FileUploader accept=".webp" onUploaded={onUploaded} publicOnly />);
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب از کتابخانه رسانه' }));

    const fileButton = await screen.findByRole('button', { name: /equipment\.webp/ });
    expect(mocks.apiRequest).toHaveBeenCalledWith('/admin/media?page=1&per_page=40&type=images');
    fireEvent.click(fileButton);
    expect(onUploaded).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' })[0]);
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenNthCalledWith(
      2,
      '/admin/media/82',
      { method: 'PUT', body: JSON.stringify({ requires_auth: false }) },
    ));
    expect(onUploaded).toHaveBeenCalledWith(publicMedia.url, expect.objectContaining({
      id: privateMedia.id,
      requires_auth: false,
    }));
  });

  it('updates selected media to private when the target section requires authorization', async () => {
    const publicMedia = {
      id: 83,
      name: 'internal-image.png',
      url: '/storage/uploads/internal-image.png',
      mime_type: 'image/png',
      extension: 'png',
      size_bytes: 4096,
      folder: 'uploads',
      requires_auth: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    const privateMedia = { ...publicMedia, url: '/api/v1/media/83/download', requires_auth: true };
    const onUploaded = vi.fn();
    mocks.apiBlob.mockResolvedValue(new Blob(['thumbnail'], { type: 'image/webp' }));
    mocks.apiRequest
      .mockResolvedValueOnce({ data: [publicMedia], meta: { last_page: 1 } })
      .mockResolvedValueOnce({ data: privateMedia });

    render(<FileUploader accept=".png" onUploaded={onUploaded} requiresAuth />);
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب از کتابخانه رسانه' }));
    fireEvent.click(await screen.findByRole('button', { name: /internal-image\.png/ }));
    expect(onUploaded).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' })[0]);

    await waitFor(() => expect(mocks.apiRequest).toHaveBeenNthCalledWith(
      2,
      '/admin/media/83',
      { method: 'PUT', body: JSON.stringify({ requires_auth: true }) },
    ));
    expect(onUploaded).toHaveBeenCalledWith(privateMedia.url, expect.objectContaining({
      id: publicMedia.id,
      requires_auth: true,
    }));
  });

  it('uses the media-library thumbnail preview after selecting an image', async () => {
    const libraryImage = {
      id: 74,
      name: 'equipment.png',
      url: '/storage/uploads/equipment.png',
      preview_url: '/api/v1/media/74/preview?remove_white_background=1',
      mime_type: 'image/png',
      extension: 'png',
      size_bytes: 4096,
      folder: 'pages',
      requires_auth: false,
      remove_white_background: true,
      created_at: '2026-01-01T00:00:00Z',
    };
    const onUploaded = vi.fn();
    mocks.apiRequest.mockResolvedValue({
      data: [libraryImage],
      meta: { last_page: 1 },
    });
    mocks.apiBlob.mockResolvedValue(new Blob(['thumbnail'], { type: 'image/webp' }));

    const ControlledUploader = () => {
      const [value, setValue] = useState('');
      return (
        <FileUploader
          accept=".png"
          currentUrl={value}
          onUploaded={(url, media) => {
            onUploaded(url, media);
            setValue(url);
          }}
        />
      );
    };

    render(<ControlledUploader />);
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب از کتابخانه رسانه' }));

    const fileButton = await screen.findByRole('button', { name: /equipment\.png/ });
    mocks.apiBlob.mockClear();
    fireEvent.click(fileButton);
    expect(onUploaded).not.toHaveBeenCalled();

    mocks.apiBlob.mockClear();
    fireEvent.click(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' })[0]);
    await waitFor(() => {
      expect(mocks.apiBlob).toHaveBeenCalledWith('/admin/media/74/thumbnail');
    });
    expect(onUploaded).toHaveBeenCalledWith(libraryImage.preview_url, libraryImage);
  });
});
