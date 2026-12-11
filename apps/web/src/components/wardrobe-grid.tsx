'use client';

import type { ClothingItemDto } from '@hangr/shared';

interface WardrobeGridProps {
  items: ClothingItemDto[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  deletingId: string | null;
  onLoadMore: () => void;
  onDelete: (id: string) => void;
}

export function WardrobeGrid({
  items,
  isLoading,
  isError,
  errorMessage,
  hasNextPage,
  isFetchingNextPage,
  deletingId,
  onLoadMore,
  onDelete,
}: WardrobeGridProps) {
  if (isLoading) {
    return (
      <div className="rounded-md border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
        Loading wardrobe...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
        {errorMessage ?? 'Failed to load wardrobe items.'}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-gray-300 bg-white p-12 text-center text-sm text-gray-500">
        No clothes yet. Click &ldquo;Add clothes&rdquo; to upload your first items.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col overflow-hidden rounded-md border border-gray-200 bg-white"
          >
            <div className="aspect-square w-full bg-gray-100">
              <img
                src={item.cutoutUrl ?? item.imageUrl}
                alt={item.category ?? 'Clothing item'}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-2 p-2.5 text-xs">
              <div className="truncate text-gray-600">
                {item.category ?? 'Uncategorized'}
              </div>
              <button
                type="button"
                disabled={deletingId === item.id}
                onClick={() => onDelete(item.id)}
                className="rounded border border-gray-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {deletingId === item.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {hasNextPage && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {isFetchingNextPage ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  );
}
