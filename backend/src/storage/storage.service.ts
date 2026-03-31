import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import * as path from 'path';
import { ZeroGService } from './zerog.service';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private s3!: S3Client;
  private bucket!: string;
  private publicBaseUrl!: string;

  constructor(private readonly zeroG: ZeroGService) {}

  onModuleInit() {
    const projectRef = process.env.SUPABASE_PROJECT_REF!;
    const accessKeyId = process.env.SUPABASE_S3_ACCESS_KEY_ID!;
    const secretAccessKey = process.env.SUPABASE_S3_SECRET_ACCESS_KEY!;
    this.bucket = process.env.SUPABASE_STORAGE_BUCKET ?? 'clue';

    this.s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${projectRef}.supabase.co/storage/v1/s3`,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
    });

    this.publicBaseUrl = `https://${projectRef}.supabase.co/storage/v1/object/public/${this.bucket}`;
    this.logger.log(`Storage ready → bucket: ${this.bucket}`);
  }

  private async upload(
    folder: string,
    buffer: Buffer,
    originalName: string,
    mimeType: string,
  ): Promise<string> {
    const ext = path.extname(originalName) || '';
    const key = `${folder}/${randomUUID()}${ext}`;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        CacheControl: 'max-age=31536000',
      }),
    );

    return `${this.publicBaseUrl}/${key}`;
  }

  async uploadImage(buffer: Buffer, originalName: string, mimeType: string): Promise<string> {
    return this.upload('assets', buffer, originalName, mimeType);
  }

  async uploadDocument(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
  ): Promise<{ url: string; rootHash: string }> {
    // Upload to Supabase (primary serving layer) in parallel with 0G (immutability layer)
    const [url, ogResult] = await Promise.all([
      this.upload('documents', buffer, originalName, mimeType),
      this.zeroG.upload(buffer).catch((err) => {
        this.logger.error(`0G upload failed for ${originalName}: ${err?.message ?? err}`);
        return null;
      }),
    ]);

    const rootHash = ogResult?.rootHash ?? '';
    if (rootHash) {
      this.logger.log(`Document ${originalName} stored on 0G: rootHash=${rootHash}`);
    }

    // TODO (production): before uploading, encrypt the buffer with AES-256-GCM.
    // Store the encryption key in a KMS (e.g. AWS KMS or Lit Protocol).
    // The rootHash already proves tamper-evidence; encryption ensures privacy.

    return { url, rootHash };
  }
}
