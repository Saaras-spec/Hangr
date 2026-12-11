'use client';

import {
  ALLOWED_IMAGE_MIME_TYPES,
  type AllowedImageMimeType,
  type ClothingCategory,
  DEFAULT_WARDROBE_LIMIT,
  MAX_IMAGE_SIZE_BYTES,
} from '@hangr/shared';
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { apiClient, uploadFileToPresignedUrl } from '@/lib/api-client';

export interface FileUploadState {
  id: string;
  fileName: string;
  progress: number;
  status: 'pending' | 'uploading' | 'saving' | 'done' | 'error';
  error?: string;
}

export function wardrobeQueryKey(category?: ClothingCategory) {
  return ['wardrobe', 'items', category ?? 'ALL'] as const;
}

export function useWardrobeItems(category?: ClothingCategory) {
  return useInfiniteQuery({
    queryKey: wardrobeQueryKey(category),
    queryFn: ({ pageParam }) =>
      apiClient.listWardrobeItems({
        category,
        cursor: pageParam,
        limit: DEFAULT_WARDROBE_LIMIT,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useDeleteClothingItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.deleteWardrobeItem(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['wardrobe', 'items'] });
    },
  });
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as AllowedImageMimeType)) {
    return `${file.name}: unsupported type (${file.type || 'unknown'}). Use JPEG, PNG, or WebP.`;
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    return `${file.name}: file size must be between 1 byte and 10 MB.`;
  }
  return null;
}

export function useUploadClothes() {
  const queryClient = useQueryClient();
  const [uploads, setUploads] = useState<FileUploadState[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const updateUpload = useCallback(
    (id: string, patch: Partial<FileUploadState>) => {
      setUploads((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    },
    [],
  );

  const uploadFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;

      const errors: string[] = [];
      const validFiles: File[] = [];

      for (const file of files) {
        const error = validateImageFile(file);
        if (error) {
          errors.push(error);
        } else {
          validFiles.push(file);
        }
      }

      setValidationErrors(errors);
      if (validFiles.length === 0) return;

      const initialStates: FileUploadState[] = validFiles.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${file.name}`,
        fileName: file.name,
        progress: 0,
        status: 'pending',
      }));

      setUploads(initialStates);
      setIsUploading(true);

      try {
        await Promise.all(
          validFiles.map(async (file, idx) => {
            const stateId = initialStates[idx].id;
            try {
              updateUpload(stateId, { status: 'uploading', progress: 0 });
              const { uploadUrl, key } = await apiClient.requestUploadUrl({
                contentType: file.type as AllowedImageMimeType,
                size: file.size,
              });

              await uploadFileToPresignedUrl(uploadUrl, file, (progress) => {
                updateUpload(stateId, { progress });
              });

              updateUpload(stateId, { status: 'saving', progress: 100 });
              await apiClient.createWardrobeItem({ key });

              updateUpload(stateId, { status: 'done', progress: 100 });
            } catch (err) {
              const message =
                err instanceof Error ? err.message : 'Upload failed';
              updateUpload(stateId, { status: 'error', error: message });
            }
          }),
        );

        await queryClient.invalidateQueries({ queryKey: ['wardrobe', 'items'] });
      } finally {
        setIsUploading(false);
      }
    },
    [queryClient, updateUpload],
  );

  const clearStatus = useCallback(() => {
    setUploads([]);
    setValidationErrors([]);
  }, []);

  return {
    uploads,
    validationErrors,
    isUploading,
    uploadFiles,
    clearStatus,
  };
}
