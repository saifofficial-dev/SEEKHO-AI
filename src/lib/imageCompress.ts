const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB source limit
const MAX_DATA_URL_LENGTH = 640000; // safely under Firestore rule limit (650000)

export interface CompressedReceiptResult {
  fileName: string;
  imageData: string;
  approxKB: number;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file. Please choose a valid screenshot.'));
    };
    img.src = objectUrl;
  });
}

export async function compressReceiptImage(file: File): Promise<CompressedReceiptResult> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WebP screenshot image.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Screenshot file is too large (max 10 MB).');
  }

  const img = await loadImageFromFile(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser could not process the image. Please try another screenshot.');
  }

  const attempts: { maxDim: number; quality: number }[] = [
    { maxDim: 1100, quality: 0.72 },
    { maxDim: 920, quality: 0.62 },
    { maxDim: 760, quality: 0.52 },
    { maxDim: 620, quality: 0.44 },
  ];

  let dataUrl = '';
  for (const { maxDim, quality } of attempts) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
      break;
    }
  }

  if (!dataUrl || dataUrl.length > MAX_DATA_URL_LENGTH) {
    throw new Error('Screenshot could not be compressed small enough. Please upload a cropped receipt screenshot.');
  }

  const cleanName = (file.name || 'jazzcash-receipt.jpg')
    .replace(/[^\w.\- ]/g, '')
    .slice(0, 120) || 'jazzcash-receipt.jpg';

  return {
    fileName: cleanName,
    imageData: dataUrl,
    approxKB: Math.round((dataUrl.length * 0.75) / 1024),
  };
}
