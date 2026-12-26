import { avatarFingerprints } from './avatar-fingerprints';

const sampleSize = 8;

export async function identifyAvatar(photo: Blob): Promise<string | undefined> {
  const image = await createImageBitmap(photo);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const sample = new Uint8Array(sampleSize * sampleSize * 3);

    // Auth Service меняет размер и заново кодирует PNG. Сверяем цвета после декодирования.
    for (let row = 0; row < sampleSize; row++) {
      const y = Math.floor((row + 0.5) * canvas.height / sampleSize);
      for (let column = 0; column < sampleSize; column++) {
        const x = Math.floor((column + 0.5) * canvas.width / sampleSize);
        const pixel = (y * canvas.width + x) * 4;
        const offset = (row * sampleSize + column) * 3;
        sample.set(data.subarray(pixel, pixel + 3), offset);
      }
    }

    let closest: string | undefined;
    let smallestDifference = 3 * sample.length;
    for (const [file, encoded] of Object.entries(avatarFingerprints)) {
      const reference = atob(encoded);
      let difference = 0;
      for (let channel = 0; channel < sample.length; channel++) {
        difference += Math.abs(sample[channel] - reference.charCodeAt(channel));
      }
      if (difference < smallestDifference) {
        closest = file;
        smallestDifference = difference;
      }
    }
    return closest;
  } finally {
    image.close();
  }
}
