import { uploadBackgroundImage } from "@/api";

export const acceptedImageTypes = ["image/jpeg", "image/png", "image/webp"];

const maxImageWidth = 3840;
const thumbnailWidth = 320;

type Size = { width: number; height: number };

export function downscaledSize({ width, height }: Size, maxWidth: number): Size {
  if (width <= maxWidth) return { width, height };
  return { width: maxWidth, height: Math.max(1, Math.round((height * maxWidth) / width)) };
}

export const backgroundImageUrl = (id: number) => `/api/background-images/${id}`;

export const backgroundThumbnailUrl = (id: number) => `${backgroundImageUrl(id)}/thumbnail`;

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));

async function encode(bitmap: ImageBitmap, maxWidth: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, downscaledSize(bitmap, maxWidth));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not process that image.");
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  let blob = await toBlob(canvas, "image/webp");
  // Safari cannot encode WebP and silently returns a much larger PNG
  if (blob?.type !== "image/webp") {
    // JPEG has no alpha, so transparency would otherwise encode as black
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    blob = await toBlob(canvas, "image/jpeg");
  }
  if (!blob) throw new Error("Could not process that image.");
  return blob;
}

const uploadErrors: Record<number, string> = {
  413: "That image is too large. The limit is 5 MB.",
  415: "Choose a JPEG, PNG or WebP image.",
};

/** Downscales and re-encodes a picture, stores it and returns its id. Rejects with a message fit to show the User. */
export async function uploadImage(file: File): Promise<number> {
  if (!acceptedImageTypes.includes(file.type)) throw new Error(uploadErrors[415]);
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Could not read that image.");
  });
  try {
    const body = { image: await encode(bitmap, maxImageWidth), thumbnail: await encode(bitmap, thumbnailWidth) };
    const { data, response } = await uploadBackgroundImage({ body });
    if (!data) throw new Error(uploadErrors[response?.status ?? 0] ?? "Could not upload. Try again.");
    return data.id;
  } finally {
    bitmap.close();
  }
}
