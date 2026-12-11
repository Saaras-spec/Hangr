import { MAX_IMAGE_SIZE_BYTES } from '@hangr/shared';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EnvConfig } from '../config/env.schema';
import { S3Service } from './s3.service';

const mockGetSignedUrl = vi.fn().mockResolvedValue('https://minio.local/presigned-url');

vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: (...args: unknown[]) => mockGetSignedUrl(...args),
}));

describe('S3Service', () => {
  let service: S3Service;

  beforeEach(() => {
    vi.clearAllMocks();
    const envMap: Record<string, unknown> = {
      S3_ENDPOINT: 'http://localhost:9000',
      S3_REGION: 'us-east-1',
      S3_BUCKET: 'hangr-media',
      S3_ACCESS_KEY: 'minioadmin',
      S3_SECRET_KEY: 'minioadmin',
      S3_FORCE_PATH_STYLE: true,
    };

    const configService = {
      get: (key: keyof EnvConfig) => envMap[key],
    } as unknown as ConfigService<EnvConfig, true>;

    service = new S3Service(configService);
  });

  it('generates namespaced keys for clothes and photos', () => {
    const clothesKey = service.buildObjectKey('user-123', 'clothes', 'image/jpeg');
    expect(clothesKey).toMatch(/^users\/user-123\/clothes\/[0-9a-f-]+\.jpg$/);

    const photosKey = service.buildObjectKey('user-123', 'photos', 'image/webp');
    expect(photosKey).toMatch(/^users\/user-123\/photos\/[0-9a-f-]+\.webp$/);
  });

  it('creates a presigned upload URL with ContentLength and 5-minute expiry', async () => {
    const result = await service.createPresignedUploadUrl({
      userId: 'user-abc',
      kind: 'clothes',
      contentType: 'image/png',
      size: 2048,
    });

    expect(result.uploadUrl).toBe('https://minio.local/presigned-url');
    expect(result.key).toMatch(/^users\/user-abc\/clothes\/[0-9a-f-]+\.png$/);

    expect(mockGetSignedUrl).toHaveBeenCalledTimes(1);
    const [, command, options] = mockGetSignedUrl.mock.calls[0] as [
      unknown,
      { input: { Bucket: string; Key: string; ContentType: string; ContentLength: number } },
      { expiresIn: number },
    ];
    expect(command.input).toEqual({
      Bucket: 'hangr-media',
      Key: result.key,
      ContentType: 'image/png',
      ContentLength: 2048,
    });
    expect(options).toEqual({ expiresIn: 300 });
  });

  it('rejects disallowed content types', async () => {
    await expect(
      service.createPresignedUploadUrl({
        userId: 'user-abc',
        kind: 'clothes',
        contentType: 'image/gif',
        size: 1024,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects files exceeding 10 MB or zero/negative size', async () => {
    await expect(
      service.createPresignedUploadUrl({
        userId: 'user-abc',
        kind: 'clothes',
        contentType: 'image/jpeg',
        size: MAX_IMAGE_SIZE_BYTES + 1,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createPresignedUploadUrl({
        userId: 'user-abc',
        kind: 'clothes',
        contentType: 'image/jpeg',
        size: 0,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
