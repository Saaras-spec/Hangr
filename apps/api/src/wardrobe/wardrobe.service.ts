import type { ClothingItem } from '@hangr/db';
import type {
  ClothingItemDto,
  CreateClothingItemInput,
  ListWardrobeQuery,
  PaginatedWardrobeResponse,
  RequestUploadUrlInput,
  UpdateClothingItemInput,
  UploadUrlResponse,
} from '@hangr/shared';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../storage/s3.service';

@Injectable()
export class WardrobeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
  ) {}

  private async toDto(item: ClothingItem): Promise<ClothingItemDto> {
    const [imageUrl, cutoutUrl] = await Promise.all([
      this.s3Service.createPresignedDownloadUrl(item.originalKey),
      item.cutoutKey ? this.s3Service.createPresignedDownloadUrl(item.cutoutKey) : Promise.resolve(null),
    ]);

    return {
      id: item.id,
      userId: item.userId,
      originalKey: item.originalKey,
      cutoutKey: item.cutoutKey,
      imageUrl,
      cutoutUrl,
      category: item.category,
      colors: item.colors,
      pattern: item.pattern,
      seasons: item.seasons,
      tags: item.tags,
      status: item.status,
      timesWorn: item.timesWorn,
      lastWornAt: item.lastWornAt ? item.lastWornAt.toISOString() : null,
      createdAt: item.createdAt.toISOString(),
    };
  }

  async createUploadUrl(userId: string, input: RequestUploadUrlInput): Promise<UploadUrlResponse> {
    return this.s3Service.createPresignedUploadUrl({
      userId,
      kind: 'clothes',
      contentType: input.contentType,
      size: input.size,
    });
  }

  async createItem(userId: string, input: CreateClothingItemInput): Promise<ClothingItemDto> {
    const expectedPrefix = `users/${userId}/clothes/`;
    if (!input.key.startsWith(expectedPrefix)) {
      throw new ForbiddenException('Storage key does not belong to the authenticated user');
    }

    const item = await this.prisma.client.clothingItem.create({
      data: {
        userId,
        originalKey: input.key,
        status: 'PENDING',
        colors: [],
        seasons: [],
        tags: [],
      },
    });

    return this.toDto(item);
  }

  async listItems(userId: string, query: ListWardrobeQuery): Promise<PaginatedWardrobeResponse> {
    const { category, cursor, limit } = query;

    const rows = await this.prisma.client.clothingItem.findMany({
      where: {
        userId,
        ...(category ? { category } : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor
        ? {
            cursor: { id: cursor },
            skip: 1,
          }
        : {}),
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? pageRows[pageRows.length - 1].id : null;

    const items = await Promise.all(pageRows.map((row) => this.toDto(row)));

    return {
      items,
      nextCursor,
    };
  }

  async getItem(userId: string, id: string): Promise<ClothingItemDto> {
    const item = await this.prisma.client.clothingItem.findFirst({
      where: { id, userId },
    });

    if (!item) {
      throw new NotFoundException('Clothing item not found');
    }

    return this.toDto(item);
  }

  async updateItem(
    userId: string,
    id: string,
    input: UpdateClothingItemInput,
  ): Promise<ClothingItemDto> {
    const existing = await this.prisma.client.clothingItem.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Clothing item not found');
    }

    const updated = await this.prisma.client.clothingItem.update({
      where: { id: existing.id },
      data: {
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.colors !== undefined ? { colors: input.colors } : {}),
        ...(input.pattern !== undefined ? { pattern: input.pattern } : {}),
        ...(input.seasons !== undefined ? { seasons: input.seasons } : {}),
        ...(input.tags !== undefined ? { tags: input.tags } : {}),
      },
    });

    return this.toDto(updated);
  }

  async deleteItem(userId: string, id: string): Promise<{ deleted: true }> {
    const existing = await this.prisma.client.clothingItem.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Clothing item not found');
    }

    await this.prisma.client.clothingItem.delete({
      where: { id: existing.id },
    });

    await Promise.all([
      this.s3Service.deleteObject(existing.originalKey),
      existing.cutoutKey ? this.s3Service.deleteObject(existing.cutoutKey) : Promise.resolve(),
    ]);

    return { deleted: true };
  }
}
