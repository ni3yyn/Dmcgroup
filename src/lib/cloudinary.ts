const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

export const isCloudinaryConfigured = Boolean(CLOUD_NAME?.trim() && UPLOAD_PRESET?.trim());
export const MAX_MEDIA_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export type CloudinaryImage = {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
};

type CloudinaryResponse = {
  secure_url?: string;
  public_id?: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
  error?: { message?: string };
};

export async function uploadCloudinaryImage(file: File, tag: "projects" | "gallery" | "content"): Promise<CloudinaryImage> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) throw new Error("Cloudinary is not configured.");
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) throw new Error("صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WebP أو AVIF.");
  if (file.size > MAX_MEDIA_FILE_SIZE) throw new Error("يجب ألا يتجاوز حجم الصورة 8 ميغابايت.");

  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", UPLOAD_PRESET);
  body.append("tags", `dmc-group,${tag}`);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`, {
    method: "POST",
    body,
  });

  const result = await response.json() as CloudinaryResponse;
  if (!response.ok || !result.secure_url || !result.public_id) {
    throw new Error(result.error?.message || "تعذر رفع الصورة إلى Cloudinary.");
  }

  return {
    secureUrl: result.secure_url,
    publicId: result.public_id,
    width: result.width || 0,
    height: result.height || 0,
    format: result.format || "",
    bytes: result.bytes || file.size,
  };
}
