import { UploadApiErrorResponse, UploadApiResponse, v2 as cloudinary } from 'cloudinary';

let cloudinaryConfigured = false;

function ensureCloudinaryConfig() {
  if (cloudinaryConfigured) return;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Cloudinary env variables are missing');
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  cloudinaryConfigured = true;
}

export async function uploadImageBufferToCloudinary(params: {
  fileBuffer: Buffer;
  folder?: string;
  publicId?: string;
}) {
  ensureCloudinaryConfig();

  const folder = params.folder || process.env.CLOUDINARY_UPLOAD_FOLDER || 'enfermeria';

  return new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'image',
        folder,
        public_id: params.publicId,
        overwrite: true,
      },
      (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
        if (error || !result) {
          reject(error || new Error('cloudinary_upload_failed'));
          return;
        }
        resolve(result);
      }
    );

    stream.end(params.fileBuffer);
  });
}

export async function deleteImageFromCloudinary(publicId: string) {
  ensureCloudinaryConfig();

  if (!publicId || !publicId.trim()) {
    return { result: 'not_found' };
  }

  return cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true,
  });
}
