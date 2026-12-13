import { MAX_IMAGE_SIZE_BYTES } from '@hangr/shared';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EnvConfig } from '../config/env.schema';
import { S3Service } from './s3.service';

const mockGetSignedUrl = vi.fn().mockResolvedValue('https://storage.example.com/presigned-url');

vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: (...args: unknown[]) => mockGetSignedUrl(...args),
}));

describe('S3Service', () => {
  let service: S3Service;

  beforeEach(() => {
    vi.clearAllMocks();
    const envMap: Record<string, unknown> = {
      S3_ENDPOINT: 'https://example-project.storage.supabase.co/storage/v1/s3',
      S3_REGION: 'us-east-1',
      S3_BUCKET: 'hangr-media',
      S3_ACCESS_KEY: 'test-access-key',
      S3_SECRET_KEY: 'test-secret-key',
      S3_FORCE_PATH_STYLE: true,
    };

    const configService = {
      get: (key: keyof EnvConfig) => envMap[key],
    } as unknown as ConfigService<EnvConfig, true>;

    service = new S3Service(configService);
  });

  it('configures S3Client with WHEN_REQUIRED checksum calculation and validation', async () => {
    const client = (service as unknown as {
      s3Client: {
        config: {
          requestChecksumCalculation?: () => Promise<string>;
          responseChecksumValidation?: () => Promise<string>;
        };
      };
    }).s3Client;

    await expect(client.config.requestChecksumCalculation?.()).resolves.toBe('WHEN_REQUIRED');
    await expect(client.config.responseChecksumValidation?.()).resolves.toBe('WHEN_REQUIRED');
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

    expect(result.uploadUrl).toBe('https://storage.example.com/presigned-url');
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

  it('rejects and deletes uploaded object when content type, size, or magic bytes are invalid', async () => {
    const sendSpy = vi.spyOn(
      (service as unknown as { s3Client: { send: (cmd: unknown) => Promise<unknown> } }).s3Client,
      'send',
    );

    // Case 1: oversized object
    sendSpy.mockResolvedValueOnce({
      ContentLength: MAX_IMAGE_SIZE_BYTES + 10,
      ContentType: 'image/jpeg',
    });
    sendSpy.mockResolvedValueOnce({}); // DeleteObjectCommand
    await expect(service.verifyUploadedImage('users/u1/clothes/bad.jpg')).rejects.toThrow(
      BadRequestException,
    );
    expect(sendSpy).toHaveBeenCalledTimes(2);

    vi.clearAllMocks();

    // Case 2: wrong magic bytes (e.g. plain text disguised as image/jpeg)
    sendSpy.mockResolvedValueOnce({
      ContentLength: 100,
      ContentType: 'image/jpeg',
    });
    sendSpy.mockResolvedValueOnce({
      Body: {
        transformToByteArray: async () => new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74]),
      },
    });
    sendSpy.mockResolvedValueOnce({}); // DeleteObjectCommand
    await expect(service.verifyUploadedImage('users/u1/clothes/fake.jpg')).rejects.toThrow(
      BadRequestException,
    );
    expect(sendSpy).toHaveBeenCalledTimes(3);

    vi.clearAllMocks();

    // Case 3: valid PNG magic bytes
    sendSpy.mockResolvedValueOnce({
      ContentLength: 1024,
      ContentType: 'image/png',
    });
    sendSpy.mockResolvedValueOnce({
      Body: {
        transformToByteArray: async () =>
          new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
      },
    });
    await expect(service.verifyUploadedImage('users/u1/clothes/ok.png')).resolves.toBeUndefined();
    expect(sendSpy).toHaveBeenCalledTimes(2);
  });
});
