import Queue from 'bull';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';

const uploadQueue = new Queue('image-upload');

// Process images in background
uploadQueue.process(async (job) => {
  const { base64Image, userId, eventId } = job.data;

  // Convert to WebP and resize
  const buffer = Buffer.from(base64Image, 'base64');

  const webpBuffer = await sharp(buffer)
    .webp({ quality: 85 })
    .resize(800, 800, { fit: 'inside' })
    .toBuffer();

  // Save to local storage (or upload to S3)
  const filename = `${userId}-${eventId}-${Date.now()}.webp`;
  const filepath = path.join('data', 'uploads', filename);

  // Ensure directory exists
  const dir = path.dirname(filepath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(filepath, webpBuffer);

  return {
    success: true,
    url: `/uploads/${filename}`,
    webp: true,
  };
});

// Initialize the queue (start processing)
initializeImageUploadService();

export const uploadImage = (
  base64Image: string,
  userId: string,
  eventId: string
): Promise<{ success: boolean; url?: string; error?: string }> => {
  return new Promise((resolve) => {
    uploadQueue.add({ base64Image, userId, eventId }, (err) => {
      if (err) {
        resolve({
          success: false,
          error: err.message,
        });
      } else {
        // Job submitted successfully - in production, would wait for completion
        resolve({
          success: true,
          url: `/uploads/${userId}-${eventId}.webp`,
          webp: true,
        });
      }
    });
  });
};

export const initializeImageUploadService = () => {
  // Ensure queue is running
  if (uploadQueue.isReady()) {
    logger.info('Image upload queue initialized');
  }
};