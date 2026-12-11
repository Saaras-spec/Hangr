'use client';

import { ALLOWED_IMAGE_MIME_TYPES } from '@hangr/shared';
import { type ChangeEvent, useRef } from 'react';
import type { FileUploadState } from '@/hooks/use-wardrobe';

interface WardrobeUploadProps {
  uploads: FileUploadState[];
  validationErrors: string[];
  isUploading: boolean;
  onFilesSelected: (files: File[]) => void;
  onClearStatus: () => void;
}

export function WardrobeUpload({
  uploads,
  validationErrors,
  isUploading,
  onFilesSelected,
  onClearStatus,
}: WardrobeUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (fileList && fileList.length > 0) {
      onFilesSelected(Array.from(fileList));
    }
    event.target.value = '';
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_IMAGE_MIME_TYPES.join(',')}
          onChange={handleChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {isUploading ? 'Uploading...' : 'Add clothes'}
        </button>
        {(uploads.length > 0 || validationErrors.length > 0) && !isUploading && (
          <button
            type="button"
            onClick={onClearStatus}
            className="text-xs text-gray-500 underline hover:text-gray-700"
          >
            Clear status
          </button>
        )}
      </div>

      {validationErrors.length > 0 && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <ul className="list-disc space-y-1 pl-4">
            {validationErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {uploads.length > 0 && (
        <div className="space-y-2 rounded-md border border-gray-200 bg-white p-3">
          {uploads.map((item) => (
            <div key={item.id} className="space-y-1 text-sm">
              <div className="flex items-center justify-between">
                <span className="truncate font-medium text-gray-800">
                  {item.fileName}
                </span>
                <span className="text-xs text-gray-500">
                  {item.status === 'error'
                    ? item.error
                    : item.status === 'done'
                      ? 'Uploaded'
                      : `${item.status} (${item.progress}%)`}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded bg-gray-100">
                <div
                  className={`h-full transition-all ${
                    item.status === 'error' ? 'bg-red-500' : 'bg-gray-900'
                  }`}
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
