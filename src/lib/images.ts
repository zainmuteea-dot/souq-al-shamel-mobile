import { useQuery } from "@tanstack/react-query";
import { supabase } from "./supabase";

export const PRODUCT_BUCKET = "merchant-product-images";

/** Website stores `<base>-800.webp` and a `<base>-400.webp` twin. */
export function sizedPath(path: string, width: 400 | 800): string {
  const m = path.match(/^(.*)-(400|800|1200)\.webp$/i);
  return m ? `${m[1] ?? ""}-${width}.webp` : path;
}

export function useSignedImage(path: string | null | undefined, width: 400 | 800 = 400) {
  const usable = !!path && !path.endsWith("/__no_image__");
  return useQuery({
    queryKey: ["signed-image", path, width],
    enabled: usable && typeof window !== "undefined",
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase()
        .storage.from(PRODUCT_BUCKET)
        .createSignedUrl(sizedPath(path as string, width), 3600);
      if (error) return null;
      return data.signedUrl;
    },
  });
}

async function toWebp(file: File, maxWidth: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const q of [0.7, 0.6, 0.5, 0.4]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", q));
    if (blob && blob.size <= 300 * 1024) return blob;
  }
  throw new Error("too big");
}

/** Uploads 400px and 800px WebP copies like the website; returns the 800px path to save. */
export async function uploadProductImage(storeId: string, file: File): Promise<string> {
  const base = `${storeId}/${crypto.randomUUID()}`;
  const uploaded: string[] = [];
  try {
    for (const w of [400, 800] as const) {
      const blob = await toWebp(file, w);
      const path = `${base}-${w}.webp`;
      const { error } = await supabase().storage.from(PRODUCT_BUCKET).upload(path, blob, {
        contentType: "image/webp",
        cacheControl: "31536000",
        upsert: false,
      });
      if (error) throw error;
      uploaded.push(path);
    }
    return `${base}-800.webp`;
  } catch (e) {
    if (uploaded.length) await supabase().storage.from(PRODUCT_BUCKET).remove(uploaded);
    throw e;
  }
}
