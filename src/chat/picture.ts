/** Enough to read a label on a product. */
const LONGEST_SIDE = 1280;
const QUALITY = 0.82;
/** What the API accepts together with a picture. */
export const MAX_CAPTION = 300;

/**
 * Makes a photo of a phone small enough to send. Drawing it again also removes the place where it
 * was taken, which phones write into the file.
 */
export async function shrinkPicture(file: Blob): Promise<Blob> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot draw');
  // JPEG has no transparency, and black would hide a dark logo.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be saved'))),
      'image/jpeg',
      QUALITY,
    ),
  );
}
