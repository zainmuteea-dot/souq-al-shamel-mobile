import { SUPABASE_URL, supabase } from "./supabase";

export const AVATAR_BUCKET = "avatars";
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const PUBLIC_PREFIX = `${SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${AVATAR_BUCKET}/`;

/** يقبل فقط روابط صور من مجلد الصور الشخصية في Supabase، ويتجاهل أي قيمة أخرى. */
export function avatarUrlOf(meta: Record<string, unknown> | undefined | null): string | null {
  const url = meta?.["avatar_url"];
  return typeof url === "string" && url.startsWith(PUBLIC_PREFIX) ? url : null;
}

export function validateAvatarFile(file: File): string | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) return "الصورة يجب أن تكون JPEG أو PNG أو WEBP.";
  if (file.size > AVATAR_MAX_BYTES) return "حجم الصورة أكبر من 2MB.";
  return null;
}

/** يقص الصورة مربعًا من الوسط ويصغّرها إلى 256px بصيغة WebP. */
async function toSquareWebp(file: File, size = 256): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  canvas
    .getContext("2d")
    ?.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close?.();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
  if (!blob) throw new Error("تعذر تجهيز الصورة.");
  return blob;
}

/** يرفع الصورة إلى avatars/<user id>/ ويحفظ رابطها في بيانات المستخدم، ثم يحذف الصورة القديمة. */
export async function uploadAvatar(userId: string, file: File, previousUrl: string | null): Promise<string> {
  const invalid = validateAvatarFile(file);
  if (invalid) throw new Error(invalid);
  const sb = supabase();
  const blob = await toSquareWebp(file);
  const path = `${userId}/avatar-${Date.now()}.webp`;
  const up = await sb.storage.from(AVATAR_BUCKET).upload(path, blob, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (up.error) throw new Error("تعذر رفع الصورة، حاول مرة أخرى.");
  const url = sb.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
  const saved = await sb.auth.updateUser({ data: { avatar_url: url } });
  if (saved.error) {
    await sb.storage.from(AVATAR_BUCKET).remove([path]).then(() => undefined, () => undefined);
    throw new Error("تعذر حفظ الصورة في حسابك، حاول مرة أخرى.");
  }
  if (previousUrl?.startsWith(PUBLIC_PREFIX)) {
    const old = previousUrl.slice(PUBLIC_PREFIX.length);
    if (old.startsWith(`${userId}/`)) await sb.storage.from(AVATAR_BUCKET).remove([old]).then(() => undefined, () => undefined);
  }
  return url;
}
