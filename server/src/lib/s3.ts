import crypto from 'node:crypto';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env.js';

export const s3Client = new S3Client({
  region: env.AWS_REGION,
  credentials: {
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  },
});

export type MediaPurpose =
  | 'avatar'
  | 'gallery'
  | 'kyc_id'
  | 'kyc_selfie'
  | 'chat'
  | 'banner';

const PURPOSE_PREFIX: Record<MediaPurpose, string> = {
  avatar: 'public/avatars',
  gallery: 'public/gallery',
  banner: 'public/banners',
  kyc_id: 'private/kyc/id',
  kyc_selfie: 'private/kyc/selfie',
  chat: 'private/chat-media',
};

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
};

export function isAllowedMime(contentType: string): boolean {
  return Boolean(EXT_BY_MIME[contentType]);
}

export function buildObjectKey(purpose: MediaPurpose, ownerId: string, contentType: string): string {
  const ext = EXT_BY_MIME[contentType] ?? 'bin';
  const id = crypto.randomUUID();
  return `${PURPOSE_PREFIX[purpose]}/${ownerId}/${id}.${ext}`;
}

export async function createPresignedUploadUrl(params: {
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: env.AWS_S3_BUCKET,
    Key: params.key,
    ContentType: params.contentType,
  });
  return getSignedUrl(s3Client, command, { expiresIn: params.expiresInSeconds ?? 120 });
}

const presignedViewCache = new Map<string, { url: string; hourBucket: number }>();

export async function createPresignedViewUrl(params: {
  key: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const now = new Date();
  const hourBucket = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    now.getUTCHours(),
    0,
    0
  );
  const cacheKey = params.key;
  const cached = presignedViewCache.get(cacheKey);
  if (cached && cached.hourBucket === hourBucket) {
    return cached.url;
  }

  const command = new GetObjectCommand({
    Bucket: env.AWS_S3_BUCKET,
    Key: params.key,
  });
  const url = await getSignedUrl(s3Client, command, {
    expiresIn: Math.max(params.expiresInSeconds ?? 21600, 21600),
    signingDate: new Date(hourBucket),
  });

  if (presignedViewCache.size > 2000) {
    presignedViewCache.clear();
  }
  presignedViewCache.set(cacheKey, { url, hourBucket });
  return url;
}

export async function verifyObjectExists(key: string): Promise<{ exists: boolean; contentLength: number }> {
  try {
    const head = await s3Client.send(
      new HeadObjectCommand({
        Bucket: env.AWS_S3_BUCKET,
        Key: key,
      })
    );
    return { exists: true, contentLength: head.ContentLength ?? 0 };
  } catch {
    return { exists: false, contentLength: 0 };
  }
}

export async function deleteS3Object(key: string): Promise<void> {
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: env.AWS_S3_BUCKET,
      Key: key,
    })
  );
}
