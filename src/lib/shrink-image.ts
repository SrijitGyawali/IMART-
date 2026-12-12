export const MAX_UPLOAD_BYTES = 3.8 * 1024 * 1024;

const LEVELS = [{ side: 1600, quality: 0.85 }, { side: 1200, quality: 0.8 }, { side: 900, quality: 0.75 }, { side: 700, quality: 0.7 }];

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality));

async function shrinkImage(file: File, { side, quality }: { side: number; quality: number }): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`${file.name} can't be read by this browser. Save it as JPG or PNG and try again.`);
  }
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  context?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let blob = await toBlob(canvas, "image/webp", quality);
  if (blob && blob.type !== "image/webp" && context) {
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    blob = await toBlob(canvas, "image/jpeg", quality);
  }
  if (!blob || blob.size >= file.size) return file;
  const extension = blob.type === "image/webp" ? ".webp" : ".jpg";
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + extension, { type: blob.type });
}

export async function shrinkAllImages(formData: FormData): Promise<number> {
  const originals = [...formData.entries()].filter((entry): entry is [string, File] => entry[1] instanceof File);
  for (const [key] of originals) formData.delete(key);
  const photos = originals.filter(([, file]) => file.size > 0);
  let shrunk: [string, File][] = [];
  let total = 0;
  for (const level of LEVELS) {
    shrunk = [];
    for (const [key, file] of photos) shrunk.push([key, await shrinkImage(file, level)]);
    total = shrunk.reduce((sum, [, file]) => sum + file.size, 0);
    if (total <= MAX_UPLOAD_BYTES) break;
  }
  for (const [key, file] of shrunk) formData.append(key, file);
  return total;
}
