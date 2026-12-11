'use client';

import type { UserDto } from '@hangr/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ApiError, apiClient } from '@/lib/api-client';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export function useCurrentUser(initialData?: UserDto) {
  const router = useRouter();

  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      try {
        return await apiClient.getMe();
      } catch (err) {
        if (err instanceof ApiError && err.statusCode === 401) {
          router.replace('/');
        }
        throw err;
      }
    },
    initialData,
    retry: false,
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => apiClient.logout(),
    onSuccess: () => {
      queryClient.clear();
      router.replace('/');
    },
  });
}
