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
}));

vi.mock('../../services/api.ts', () => ({
  apiBlob: mocks.apiBlob,
  apiMultipartRequest: mocks.apiMultipartRequest,
  apiRequest: mocks.apiRequest,
  fileToBase64: mocks.fileToBase64,
  mediaUrl: (path: string) => path,
}));

vi.mock('../../services/browserVideoOptimizer.ts', () => ({
  createVideoPosterInBrowser: mocks.createVideoPosterInBrowser,
}));

vi.mock('../../services/browserImageOptimizer.ts', () => ({
  createImageThumbnailInBrowser: mocks.createImageThumbnailInBrowser,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: { addToast: typeof mocks.addToast }) => unknown) =>
    selector({ addToast: mocks.addToast }),
}));

describe('FileUploader', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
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
    expect(endpoint).toBe('/admin/media/45/optimizer-variant');
    expect(form.get('variant')).toBe('poster');
    expect(form.get('file')).toBeInstanceOf(File);
    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith(uploadedMedia.url, uploadedMedia));
    expect(mocks.createVideoPosterInBrowser).toHaveBeenCalledWith(video, expect.any(Function));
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

    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith(uploadedMedia.url, uploadedMedia));

    const chunkRequests = mocks.apiMultipartRequest.mock.calls
      .filter(([endpoint]) => endpoint === '/admin/media/upload-chunk');
    expect(chunkRequests).toHaveLength(6);
    expect(chunkRequests.map(([, form]) => Number((form as FormData).get('chunk_index')))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(((chunkRequests[0][1] as FormData).get('file') as File).size).toBe(1024 * 1024);
    expect(((chunkRequests[5][1] as FormData).get('file') as File).size).toBe(1);
    expect(mocks.apiRequest).not.toHaveBeenCalled();
    expect(mocks.apiMultipartRequest).toHaveBeenCalledWith(
      '/admin/media/46/optimizer-variant',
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

    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith(uploadedMedia.url, uploadedMedia));

    const [endpoint, form] = mocks.apiMultipartRequest.mock.calls[0] as [string, FormData];
    expect(endpoint).toBe('/admin/media/48/optimizer-variant');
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

    expect(onUploaded).toHaveBeenCalledWith(libraryMedia.url, libraryMedia);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('uses the media-library thumbnail preview after selecting an image', async () => {
    const libraryImage = {
      id: 74,
      name: 'equipment.png',
      url: '/storage/uploads/equipment.png',
      mime_type: 'image/png',
      extension: 'png',
      size_bytes: 4096,
      folder: 'pages',
      requires_auth: false,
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

    await waitFor(() => {
      expect(mocks.apiBlob).toHaveBeenCalledWith('/admin/media/74/thumbnail');
    });
    expect(onUploaded).toHaveBeenCalledWith(libraryImage.url, libraryImage);
  });
});
