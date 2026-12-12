import { randomUUID } from 'node:crypto';
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  AllowedImageMimeType,
  MAX_IMAGE_SIZE_BYTES,
  MIME_TYPE_TO_EXT,
  UploadKind,
} from '@hangr/shared';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '../config/env.schema';

export interface CreatePresignedUploadParams {
  userId: string;
  kind: UploadKind;
  contentType: string;
  size: number;
}

@Injectable()
export class S3Service {
  private readonly s3Client: S3Client;
  private readonly bucket: string;

  constructor(private readonly configService: ConfigService<EnvConfig, true>) {
    const endpoint = this.configService.get('S3_ENDPOINT', { infer: true });
    const region = this.configService.get('S3_REGION', { infer: true });
    const accessKeyId = this.configService.get('S3_ACCESS_KEY', { infer: true });
    const secretAccessKey = this.configService.get('S3_SECRET_KEY', { infer: true });
    const forcePathStyle = this.configService.get('S3_FORCE_PATH_STYLE', { infer: true });

    this.bucket = this.configService.get('S3_BUCKET', { infer: true });

    this.s3Client = new S3Client({
      region,
      ...(endpoint ? { endpoint } : {}),
      forcePathStyle,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }

  buildObjectKey(userId: string, kind: UploadKind, contentType: AllowedImageMimeType): string {
    const ext = MIME_TYPE_TO_EXT[contentType];
    return `users/${userId}/${kind}/${randomUUID()}.${ext}`;
  }

  async createPresignedUploadUrl(
    params: CreatePresignedUploadParams,
  ): Promise<{ uploadUrl: string; key: string }> {
    const { userId, kind, contentType, size } = params;

    if (!ALLOWED_IMAGE_MIME_TYPES.includes(contentType as AllowedImageMimeType)) {
      throw new BadRequestException(
        `Unsupported contentType "${contentType}". Allowed types: ${ALLOWED_IMAGE_MIME_TYPES.join(', ')}`,
      );
    }

    if (!Number.isInteger(size) || size <= 0 || size > MAX_IMAGE_SIZE_BYTES) {
      throw new BadRequestException(
        `File size must be between 1 and ${MAX_IMAGE_SIZE_BYTES} bytes`,
      );
    }

    const key = this.buildObjectKey(userId, kind, contentType as AllowedImageMimeType);
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: size,
    });

    const uploadUrl = await getSignedUrl(this.s3Client, command, { expiresIn: 300 });
    return { uploadUrl, key };
  }

  async createPresignedDownloadUrl(key: string): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    return getSignedUrl(this.s3Client, command, { expiresIn: 600 });
  }

  async deleteObject(key: string): Promise<void> {
    await this.s3Client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  async deletePrefix(prefix: string): Promise<void> {
    let continuationToken: string | undefined;

    do {
      const listed = await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        }),
      );

      const objects = (listed.Contents ?? [])
        .map((item) => item.Key)
        .filter((key): key is string => Boolean(key))
        .map((Key) => ({ Key }));

      if (objects.length > 0) {
        await this.s3Client.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: { Objects: objects, Quiet: true },
          }),
        );
      }

      continuationToken = listed.IsTruncated ? listed.NextContinuationToken : undefined;
    } while (continuationToken);
  }
}
