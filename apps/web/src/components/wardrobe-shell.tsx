'use client';

import type { ClothingCategory, UserDto } from '@hangr/shared';
import { useState } from 'react';
import { CategoryTabs } from '@/components/category-tabs';
import { Header } from '@/components/header';
import { WardrobeGrid } from '@/components/wardrobe-grid';
import { WardrobeUpload } from '@/components/wardrobe-upload';
import { useCurrentUser, useLogout } from '@/hooks/use-auth';
import {
  useDeleteClothingItem,
  useUploadClothes,
  useWardrobeItems,
} from '@/hooks/use-wardrobe';

interface WardrobeShellProps {
  initialUser: UserDto;
}

export function WardrobeShell({ initialUser }: WardrobeShellProps) {
  const [category, setCategory] = useState<ClothingCategory | undefined>(
    undefined,
  );

  const { data: user } = useCurrentUser(initialUser);
  const logout = useLogout();
  const wardrobe = useWardrobeItems(category);
  const upload = useUploadClothes();
  const deleteItem = useDeleteClothingItem();

  const items = wardrobe.data?.pages.flatMap((page) => page.items) ?? [];
  const activeUser = user ?? initialUser;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        user={activeUser}
        onLogout={() => logout.mutate()}
        isLoggingOut={logout.isPending}
      />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-semibold text-gray-900">My Wardrobe</h1>
          <WardrobeUpload
            uploads={upload.uploads}
            validationErrors={upload.validationErrors}
            isUploading={upload.isUploading}
            onFilesSelected={(files) => {
              void upload.uploadFiles(files);
            }}
            onClearStatus={upload.clearStatus}
          />
        </div>

        <CategoryTabs selectedCategory={category} onSelect={setCategory} />

        <WardrobeGrid
          items={items}
          isLoading={wardrobe.isLoading}
          isError={wardrobe.isError}
          errorMessage={
            wardrobe.error instanceof Error ? wardrobe.error.message : undefined
          }
          hasNextPage={Boolean(wardrobe.hasNextPage)}
          isFetchingNextPage={wardrobe.isFetchingNextPage}
          deletingId={
            deleteItem.isPending ? (deleteItem.variables ?? null) : null
          }
          onLoadMore={() => {
            void wardrobe.fetchNextPage();
          }}
          onDelete={(id) => {
            deleteItem.mutate(id);
          }}
        />
      </main>
    </div>
  );
}
