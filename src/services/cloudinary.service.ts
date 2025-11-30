import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env';
import { logger } from '../utils/logger';

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true,
});

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

export class CloudinaryService {
  static async uploadImage(
    buffer: Buffer,
    options?: { folder?: string; resourceType?: 'image' | 'auto' }
  ): Promise<CloudinaryUploadResult> {
    return new Promise((resolve, reject) => {
      const uploadOptions = {
        resource_type: options?.resourceType || 'image',
        folder: options?.folder || 'foodsnap',
        use_filename: true,
        unique_filename: true,
        overwrite: false,
      };

      cloudinary.uploader
        .upload_stream(uploadOptions, (error, result) => {
          if (error) {
            logger.error({ error }, 'Cloudinary upload error');
            reject(new Error('Failed to upload image to Cloudinary'));
            return;
          }

          if (!result || !result.secure_url || !result.public_id) {
            reject(new Error('Invalid response from Cloudinary'));
            return;
          }

          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        })
        .end(buffer);
    });
  }

  static async deleteImage(publicId: string): Promise<boolean> {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      logger.info({ publicId, result }, 'Cloudinary delete result');
      return result.result === 'ok';
    } catch (error) {
      logger.error({ error, publicId }, 'Cloudinary delete error');
      return false;
    }
  }
}

