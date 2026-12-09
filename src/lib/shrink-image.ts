const MAX_IMAGE_SIDE = 1600;
export const MAX_UPLOAD_BYTES = 3.8 * 1024 * 1024;

export async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`${file.name} can't be read by this browser. Save it as JPG or PNG and try again.`);
  }
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
}

export async function shrinkAllImages(formData: FormData): Promise<number> {
  const entries = [...formData.entries()].filter(([, v]) => v instanceof File);
  const keys = [...new Set(entries.map(([k]) => k))];
  let total = 0;
  for (const key of keys) {
    const files = formData.getAll(key).filter((f): f is File => f instanceof File && f.size > 0);
    formData.delete(key);
    for (const file of files) {
      const small = await shrinkImage(file);
      total += small.size;
      formData.append(key, small);
    }
  }
  return total;
}
