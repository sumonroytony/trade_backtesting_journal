/**
 * Aggressively optimizes chart screenshots in the browser using an HTML5 Canvas
 * to WebP format while preserving crisp text and candle edges.
 * - Caps dimensions to 1920x1200 (4K -> 1080p/2K sharp, 4x fewer pixels)
 * - Uses adaptive WebP quality (0.80 -> 0.72 -> 0.65) targeting <= 220 KB
 */
export async function compressImageToWebP(
  file: File,
  maxWidth = 1920,
  maxHeight = 1200
): Promise<File> {
  if (typeof window === "undefined") return file;

  const bitmap = await createImageBitmap(file);
  try {
    const widthRatio = maxWidth / bitmap.width;
    const heightRatio = maxHeight / bitmap.height;
    const scale = Math.min(1, widthRatio, heightRatio);

    const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
    const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    const targetBytes = 220 * 1024;
    const qualities = [0.8, 0.72, 0.65];
    let bestBlob: Blob | null = null;

    for (const q of qualities) {
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), "image/webp", q);
      });
      if (!blob) continue;
      bestBlob = blob;
      if (blob.size <= targetBytes) break;
    }

    if (!bestBlob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "chart";
    return new File([bestBlob], `${baseName}.webp`, { type: "image/webp" });
  } finally {
    bitmap.close();
  }
}
