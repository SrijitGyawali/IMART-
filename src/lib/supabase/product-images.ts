import type { createServiceClient } from "./server";

type Service = ReturnType<typeof createServiceClient>;

export async function uploadProductImages(service: Service, files: File[], folder: string): Promise<{ ok: true; urls: string[] } | { ok: false; error: string }> {
  const urls: string[] = [];
  for (const file of files) {
    if (!file.type.startsWith("image/")) return { ok: false, error: `${file.name} is not a photo.` };
    if (file.size > 5 * 1024 * 1024) return { ok: false, error: `${file.name} is over 5 MB` };
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await service.storage.from("product-images").upload(path, file, { contentType: file.type });
    if (error) return { ok: false, error: `Upload failed: ${error.message}` };
    urls.push(service.storage.from("product-images").getPublicUrl(path).data.publicUrl);
  }
  return { ok: true, urls };
}

export const filesIn = (formData: FormData, key: string) => formData.getAll(key).filter((f): f is File => f instanceof File && f.size > 0);
