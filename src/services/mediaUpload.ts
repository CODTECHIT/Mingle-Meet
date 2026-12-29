import { apiRequest } from './apiClient';

export type UploadPurpose = 'avatar' | 'gallery' | 'kyc_id' | 'kyc_selfie' | 'chat' | 'banner';

export async function uploadMediaFile(params: {
  file: File | Blob;
  purpose: UploadPurpose;
  onboarding?: boolean;
  type?: 'photo' | 'video' | 'audio';
  locked?: boolean;
  caption?: string;
}): Promise<{ objectKey: string; url?: string }> {
  const contentType = params.file.type || 'image/jpeg';
  const endpoint = params.onboarding ? '/media/onboarding-upload-url' : '/media/upload-url';

  const { uploadUrl, objectKey } = await apiRequest<{ uploadUrl: string; objectKey: string }>(
    endpoint,
    {
      method: 'POST',
      body: JSON.stringify({
        purpose: params.purpose,
        contentType,
        type: params.type ?? 'photo',
        locked: params.locked,
        caption: params.caption,
      }),
    }
  );

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: params.file,
  });

  if (!putRes.ok) {
    throw new Error('Unable to upload file. Please try again.');
  }

  if (!params.onboarding && params.purpose !== 'banner') {
    const confirmed = await apiRequest<{ asset: { url: string } }>('/media/confirm', {
      method: 'POST',
      body: JSON.stringify({
        objectKey,
        purpose: params.purpose,
        contentType,
        type: params.type ?? 'photo',
        locked: params.locked,
        caption: params.caption,
      }),
    });
    return { objectKey, url: confirmed.asset.url };
  }

  return { objectKey };
}
