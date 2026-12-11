'use client';

import { CLOTHING_CATEGORIES, type ClothingCategory } from '@hangr/shared';

interface CategoryTabsProps {
  selectedCategory: ClothingCategory | undefined;
  onSelect: (category: ClothingCategory | undefined) => void;
}

const CATEGORY_LABELS: Record<ClothingCategory, string> = {
  TOP: 'Tops',
  BOTTOM: 'Bottoms',
  DRESS: 'Dresses',
  OUTERWEAR: 'Outerwear',
  FOOTWEAR: 'Footwear',
  ACCESSORY: 'Accessories',
};

export function CategoryTabs({
  selectedCategory,
  onSelect,
}: CategoryTabsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onSelect(undefined)}
        className={`rounded-md px-3 py-1.5 text-sm font-medium ${
          selectedCategory === undefined
            ? 'bg-gray-900 text-white'
            : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
        }`}
      >
        All
      </button>
      {CLOTHING_CATEGORIES.map((category) => (
        <button
          key={category}
          type="button"
          onClick={() => onSelect(category)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium ${
            selectedCategory === category
              ? 'bg-gray-900 text-white'
              : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          {CATEGORY_LABELS[category]}
        </button>
      ))}
    </div>
  );
}
