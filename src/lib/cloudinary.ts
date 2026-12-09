const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;
const ENQUIRY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_ENQUIRY_UPLOAD_PRESET as string | undefined;

export const isCloudinaryConfigured = Boolean(CLOUD_NAME?.trim() && UPLOAD_PRESET?.trim());
export const isEnquiryUploadConfigured = Boolean(CLOUD_NAME?.trim() && ENQUIRY_UPLOAD_PRESET?.trim());
export const MAX_MEDIA_FILE_SIZE = 8 * 1024 * 1024;
export const MAX_ENQUIRY_IMAGE_SIZE = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const MAX_ENQUIRY_IMAGE_DIMENSION = 1920;
const ENQUIRY_IMAGE_QUALITY = 0.7;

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

type UploadTag = "projects" | "gallery" | "content" | "enquiries";

async function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("IMAGE_COMPRESSION_FAILED"));
    }, type, quality);
  });
}

/**
 * Compresses contact images in the browser before any network request.
 * Output is WebP at quality 0.70 and is downscaled to a maximum 1920px edge.
 */
export async function compressEnquiryImage(file: File): Promise<File> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) throw new Error("IMAGE_TYPE_NOT_SUPPORTED");
  if (file.size > MAX_ENQUIRY_IMAGE_SIZE) throw new Error("IMAGE_FILE_TOO_LARGE");

  let source: CanvasImageSource;
  let sourceWidth = 0;
  let sourceHeight = 0;
  let closeSource = () => {};

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      source = bitmap;
      sourceWidth = bitmap.width;
      sourceHeight = bitmap.height;
      closeSource = () => bitmap.close();
    } catch {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.src = objectUrl;
      try {
        await image.decode();
        source = image;
        sourceWidth = image.naturalWidth;
        sourceHeight = image.naturalHeight;
        closeSource = () => URL.revokeObjectURL(objectUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        throw new Error("IMAGE_DECODE_FAILED");
      }
    }
  } else {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.src = objectUrl;
    try {
      await image.decode();
      source = image;
      sourceWidth = image.naturalWidth;
      sourceHeight = image.naturalHeight;
      closeSource = () => URL.revokeObjectURL(objectUrl);
    } catch {
      URL.revokeObjectURL(objectUrl);
      throw new Error("IMAGE_DECODE_FAILED");
    }
  }

  try {
    if (!sourceWidth || !sourceHeight) throw new Error("IMAGE_DECODE_FAILED");
    const scale = Math.min(1, MAX_ENQUIRY_IMAGE_DIMENSION / Math.max(sourceWidth, sourceHeight));
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("IMAGE_COMPRESSION_FAILED");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(source, 0, 0, width, height);

    let blob = await canvasBlob(canvas, "image/webp", ENQUIRY_IMAGE_QUALITY);
    if (!ALLOWED_IMAGE_TYPES.has(blob.type)) throw new Error("IMAGE_COMPRESSION_FAILED");
    if (blob.size > MAX_ENQUIRY_IMAGE_SIZE) {
      blob = await canvasBlob(canvas, "image/jpeg", ENQUIRY_IMAGE_QUALITY);
    }
    if (blob.size > MAX_ENQUIRY_IMAGE_SIZE) throw new Error("IMAGE_FILE_TOO_LARGE");

    const extension = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 100) || "contact-image";
    return new File([blob], baseName + "." + extension, { type: blob.type, lastModified: file.lastModified });
  } finally {
    closeSource();
  }
}

async function uploadWithPreset(file: File, tag: UploadTag, preset: string | undefined, onProgress?: (progress: number) => void): Promise<CloudinaryImage> {
  if (!CLOUD_NAME || !preset) throw new Error("Cloudinary is not configured.");
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) throw new Error("صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WebP أو AVIF.");
  if (file.size > MAX_MEDIA_FILE_SIZE) throw new Error("يجب ألا يتجاوز حجم الصورة 8 ميغابايت.");

  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", preset);
  body.append("tags", `dmc-group,${tag}`);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`;
  let result: CloudinaryResponse;

  if (onProgress) {
    result = await new Promise<CloudinaryResponse>((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("POST", endpoint);
      request.responseType = "json";
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      };
      request.onload = () => {
        const payload = (request.response || {}) as CloudinaryResponse;
        if (request.status < 200 || request.status >= 300 || !payload.secure_url || !payload.public_id) {
          reject(new Error(payload.error?.message || "تعذر رفع الصورة إلى Cloudinary."));
          return;
        }
        onProgress(100);
        resolve(payload);
      };
      request.onerror = () => reject(new Error("UPLOAD_NETWORK_ERROR"));
      request.ontimeout = () => reject(new Error("UPLOAD_TIMEOUT"));
      request.timeout = 120000;
      request.send(body);
    });
  } else {
    const response = await fetch(endpoint, { method: "POST", body });
    result = await response.json() as CloudinaryResponse;
    if (!response.ok || !result.secure_url || !result.public_id) {
      throw new Error(result.error?.message || "تعذر رفع الصورة إلى Cloudinary.");
    }
  }

  if (!result.secure_url || !result.public_id) throw new Error("تعذر رفع الصورة إلى Cloudinary.");

  return {
    secureUrl: result.secure_url,
    publicId: result.public_id,
    width: result.width || 0,
    height: result.height || 0,
    format: result.format || "",
    bytes: result.bytes || file.size,
  };
}

export function uploadCloudinaryImage(file: File, tag: "projects" | "gallery" | "content"): Promise<CloudinaryImage> {
  return uploadWithPreset(file, tag, UPLOAD_PRESET);
}

export function uploadEnquiryImage(file: File, onProgress?: (progress: number) => void): Promise<CloudinaryImage> {
  return uploadWithPreset(file, "enquiries", ENQUIRY_UPLOAD_PRESET, onProgress);
}
