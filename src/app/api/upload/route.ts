import { NextResponse } from "next/server";
import { del, get, put } from "@vercel/blob";
import { getSession } from "@/lib/auth";

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const pathname = searchParams.get("pathname") ?? "";

    if (!pathname.startsWith(`charts/${session.userId}/`)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return new NextResponse(result.stream, {
      status: 200,
      headers: {
        "Content-Type": result.blob.contentType || "image/webp",
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("GET /api/upload error:", err);
    return NextResponse.json(
      { error: "Failed to load image" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json(
        {
          error:
            "BLOB_READ_WRITE_TOKEN is not configured. Connect Vercel Blob in your project storage settings.",
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported image format. Use PNG, JPEG, WebP, or GIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image exceeds maximum size of 15 MB" },
        { status: 400 }
      );
    }

    const safeName = (file.name || "chart.webp").replace(/[^a-zA-Z0-9._-]/g, "_");
    const pathname = `charts/${session.userId}/${Date.now()}-${safeName}`;

    try {
      const blob = await put(pathname, file, {
        access: "private",
        contentType: file.type,
      });
      const proxyUrl = `/api/upload?pathname=${encodeURIComponent(blob.pathname)}`;
      return NextResponse.json({
        url: proxyUrl,
        displayUrl: proxyUrl,
        thumbUrl: proxyUrl,
      });
    } catch (privateErr) {
      const msg =
        privateErr instanceof Error ? privateErr.message : String(privateErr);
      if (!msg.toLowerCase().includes("public store")) {
        throw privateErr;
      }
      const blob = await put(pathname, file, {
        access: "public",
        contentType: file.type,
      });
      return NextResponse.json({
        url: blob.url,
        displayUrl: blob.url,
        thumbUrl: blob.url,
      });
    }
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload image to Vercel Blob" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json({ success: true });
    }

    const body = (await request.json()) as { url?: unknown };
    const rawUrl = typeof body.url === "string" ? body.url : "";

    if (rawUrl.startsWith("/api/upload?")) {
      const params = new URLSearchParams(rawUrl.split("?")[1] ?? "");
      const pathname = params.get("pathname") ?? "";
      if (pathname.startsWith(`charts/${session.userId}/`)) {
        await del(pathname);
      }
    } else if (
      rawUrl.includes(".public.blob.vercel-storage.com/") &&
      rawUrl.includes(`/charts/${session.userId}/`)
    ) {
      await del(rawUrl);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/upload error:", err);
    return NextResponse.json(
      { error: "Failed to delete image" },
      { status: 500 }
    );
  }
}
