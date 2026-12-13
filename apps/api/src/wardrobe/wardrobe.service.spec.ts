import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import type { S3Service } from '../storage/s3.service';
import { WardrobeService } from './wardrobe.service';

describe('WardrobeService', () => {
  const mockPrismaClient = {
    clothingItem: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  const mockS3Service = {
    createPresignedUploadUrl: vi.fn(),
    createPresignedDownloadUrl: vi.fn(),
    verifyUploadedImage: vi.fn(),
    deleteObject: vi.fn(),
  };

  let service: WardrobeService;

  beforeEach(() => {
    vi.clearAllMocks();
    mockS3Service.createPresignedDownloadUrl.mockResolvedValue('https://storage.example.com/download');
    mockS3Service.verifyUploadedImage.mockResolvedValue(undefined);
    service = new WardrobeService(
      { client: mockPrismaClient } as unknown as PrismaService,
      mockS3Service as unknown as S3Service,
    );
  });

  it('prevents user A from creating an item with user B storage key', async () => {
    await expect(
      service.createItem('user-a', { key: 'users/user-b/clothes/item.jpg' }),
    ).rejects.toThrow(ForbiddenException);

    expect(mockPrismaClient.clothingItem.create).not.toHaveBeenCalled();
  });

  it('does not expose userId or raw storage keys in returned DTO', async () => {
    const now = new Date();
    mockPrismaClient.clothingItem.create.mockResolvedValue({
      id: 'item-1',
      userId: 'user-a',
      originalKey: 'users/user-a/clothes/1.jpg',
      cutoutKey: 'users/user-a/clothes/1-cutout.png',
      category: 'TOP',
      colors: [],
      pattern: null,
      seasons: [],
      tags: [],
      status: 'PENDING',
      timesWorn: 0,
      lastWornAt: null,
      createdAt: now,
    });

    const dto = await service.createItem('user-a', { key: 'users/user-a/clothes/1.jpg' });
    expect(dto).not.toHaveProperty('userId');
    expect(dto).not.toHaveProperty('originalKey');
    expect(dto).not.toHaveProperty('cutoutKey');
    expect(dto).not.toHaveProperty('key');
    expect(dto.imageUrl).toBe('https://storage.example.com/download');
    expect(dto.cutoutUrl).toBe('https://storage.example.com/download');
  });

  it('prevents user B from reading user A item', async () => {
    mockPrismaClient.clothingItem.findFirst.mockResolvedValue(null);

    await expect(service.getItem('user-b', 'item-owned-by-a')).rejects.toThrow(NotFoundException);
    expect(mockPrismaClient.clothingItem.findFirst).toHaveBeenCalledWith({
      where: { id: 'item-owned-by-a', userId: 'user-b' },
    });
  });

  it('prevents user B from updating user A item', async () => {
    mockPrismaClient.clothingItem.findFirst.mockResolvedValue(null);

    await expect(
      service.updateItem('user-b', 'item-owned-by-a', { category: 'TOP' }),
    ).rejects.toThrow(NotFoundException);

    expect(mockPrismaClient.clothingItem.update).not.toHaveBeenCalled();
  });

  it('prevents user B from deleting user A item', async () => {
    mockPrismaClient.clothingItem.findFirst.mockResolvedValue(null);

    await expect(service.deleteItem('user-b', 'item-owned-by-a')).rejects.toThrow(NotFoundException);

    expect(mockPrismaClient.clothingItem.delete).not.toHaveBeenCalled();
    expect(mockS3Service.deleteObject).not.toHaveBeenCalled();
  });

  it('deletes both DB row and S3 object when owner deletes item', async () => {
    mockPrismaClient.clothingItem.findFirst.mockResolvedValue({
      id: 'item-1',
      userId: 'user-a',
      originalKey: 'users/user-a/clothes/1.jpg',
      cutoutKey: null,
    });
    mockPrismaClient.clothingItem.delete.mockResolvedValue({ id: 'item-1' });
    mockS3Service.deleteObject.mockResolvedValue(undefined);

    const result = await service.deleteItem('user-a', 'item-1');
    expect(result).toEqual({ deleted: true });
    expect(mockPrismaClient.clothingItem.delete).toHaveBeenCalledWith({
      where: { id: 'item-1' },
    });
    expect(mockS3Service.deleteObject).toHaveBeenCalledWith('users/user-a/clothes/1.jpg');
  });
});
