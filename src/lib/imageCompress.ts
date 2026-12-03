/**
 * Compresses an image File/Blob in the browser using an HTML5 Canvas
 * to WebP format (quality: 0.82, max width: 2560px) before uploading.
 */
export async function compressImageToWebP(
  file: File,
  maxWidth = 2560,
  quality = 0.9
): Promise<File> {
  if (typeof window === "undefined") return file;

  const bitmap = await createImageBitmap(file);
  try {
    let targetWidth = bitmap.width;
    let targetHeight = bitmap.height;

    if (targetWidth > maxWidth) {
      const ratio = maxWidth / targetWidth;
      targetWidth = maxWidth;
      targetHeight = Math.round(bitmap.height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/webp", quality);
    });

    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "chart";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } finally {
    bitmap.close();
  }
}
