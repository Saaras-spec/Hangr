import type {
  ApiErrorResponse,
  ClothingCategory,
  ClothingItemDto,
  CreateClothingItemInput,
  PaginatedWardrobeResponse,
  RequestUploadUrlInput,
  UploadUrlResponse,
  UserDto,
} from '@hangr/shared';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errBody = (await response.json()) as Partial<ApiErrorResponse>;
      if (Array.isArray(errBody.message)) {
        message = errBody.message.join(', ');
      } else if (typeof errBody.message === 'string') {
        message = errBody.message;
      }
    } catch {
      // Fallback to default message
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export function uploadFileToPresignedUrl(
  uploadUrl: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading file to storage'));
    };

    xhr.send(file);
  });
}

export const apiClient = {
  getMe: (): Promise<UserDto> => request<UserDto>('/auth/me'),

  logout: (): Promise<{ ok: true }> =>
    request<{ ok: true }>('/auth/logout', { method: 'POST' }),

  listWardrobeItems: (params: {
    category?: ClothingCategory;
    cursor?: string;
    limit?: number;
  }): Promise<PaginatedWardrobeResponse> => {
    const search = new URLSearchParams();
    if (params.category) search.set('category', params.category);
    if (params.cursor) search.set('cursor', params.cursor);
    if (params.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return request<PaginatedWardrobeResponse>(
      `/wardrobe/items${qs ? `?${qs}` : ''}`,
    );
  },

  requestUploadUrl: (input: RequestUploadUrlInput): Promise<UploadUrlResponse> =>
    request<UploadUrlResponse>('/wardrobe/upload-url', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  createWardrobeItem: (input: CreateClothingItemInput): Promise<ClothingItemDto> =>
    request<ClothingItemDto>('/wardrobe/items', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  deleteWardrobeItem: (id: string): Promise<{ deleted: true }> =>
    request<{ deleted: true }>(`/wardrobe/items/${id}`, {
      method: 'DELETE',
    }),
};
