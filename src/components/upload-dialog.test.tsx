import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '@/lib/api';
import type { MediaAssetView } from '@/lib/types';
import { UploadDialog } from './upload-dialog';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      mintUpload: vi.fn(),
      completeUpload: vi.fn(),
    },
  };
});

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock('sonner', () => ({ toast }));

const mintUpload = vi.mocked(api.mintUpload);
const completeUpload = vi.mocked(api.completeUpload);

const asset: MediaAssetView = {
  id: 'asset-1',
  kind: 'video',
  status: 'uploaded',
  progress: 100,
  originalName: 'clip.mp4',
  mimeType: 'video/mp4',
  sizeBytes: 3,
  publicUrl: null,
  playbackUrl: 'https://cdn.example/clip/master.m3u8',
  durationSeconds: null,
  errorMessage: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function renderDialog(overrides: Partial<Parameters<typeof UploadDialog>[0]> = {}) {
  const props = {
    open: true,
    onClose: vi.fn(),
    onUploaded: vi.fn(),
    uploadFile: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  const utils = render(<UploadDialog {...props} />);
  return { ...utils, props };
}

beforeEach(() => {
  mintUpload.mockReset();
  completeUpload.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
});

describe('UploadDialog', () => {
  it('renders nothing when closed', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mints, streams the PUT with progress, then finalizes the asset', async () => {
    const user = userEvent.setup();
    mintUpload.mockResolvedValue({ assetId: 'asset-1', uploadUrl: 'https://s3/put' });

    let reportProgress: (percent: number) => void = () => {};
    let finishUpload: () => void = () => {};
    const uploadFile = vi.fn(
      (_url: string, _file: File, onProgress: (p: number) => void) => {
        reportProgress = onProgress;
        return new Promise<void>((resolve) => {
          finishUpload = resolve;
        });
      },
    );
    let finishProcessing: (value: typeof asset) => void = () => {};
    completeUpload.mockReturnValue(
      new Promise((resolve) => {
        finishProcessing = resolve;
      }),
    );

    const { props } = renderDialog({ uploadFile });
    const input = screen.getByLabelText(/^file/i);
    const file = new File(['abc'], 'clip.mp4', { type: 'video/mp4' });

    await user.upload(input, file);

    await waitFor(() => expect(uploadFile).toHaveBeenCalledOnce());
    expect(mintUpload).toHaveBeenCalledWith({
      kind: 'video',
      filename: 'clip.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 3,
    });
    expect(uploadFile.mock.calls[0][0]).toBe('https://s3/put');
    expect(input).toBeDisabled();

    await act(async () => reportProgress(42));
    expect(screen.getByText('Uploading… 42%')).toBeInTheDocument();

    await act(async () => finishUpload());
    expect(await screen.findByText('Finalizing asset…')).toBeInTheDocument();
    expect(completeUpload).toHaveBeenCalledWith('asset-1');

    await act(async () => finishProcessing(asset));

    await waitFor(() => expect(props.onUploaded).toHaveBeenCalledOnce());
    expect(props.onClose).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledOnce();
    expect(input).not.toBeDisabled();
  });

  it('shows the API error and resets the form when minting fails', async () => {
    const user = userEvent.setup();
    mintUpload.mockRejectedValue(
      new ApiError(413, 'file_too_large', 'That file is too large.'),
    );

    const { props } = renderDialog();
    await user.upload(
      screen.getByLabelText(/^file/i),
      new File(['abc'], 'clip.mp4', { type: 'video/mp4' }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('That file is too large.'),
    );
    expect(screen.queryByText(/uploading/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^file/i)).not.toBeDisabled();
    expect(props.onUploaded).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('reports transport failures instead of closing the dialog', async () => {
    const user = userEvent.setup();
    mintUpload.mockResolvedValue({ assetId: 'asset-1', uploadUrl: 'https://s3/put' });
    const uploadFile = vi.fn().mockRejectedValue(new Error('Network error during upload.'));

    const { props } = renderDialog({ uploadFile });
    await user.upload(
      screen.getByLabelText(/^file/i),
      new File(['abc'], 'clip.mp4', { type: 'video/mp4' }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Network error during upload.'),
    );
    expect(completeUpload).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
    expect(props.onUploaded).not.toHaveBeenCalled();
  });
});
