import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "IMGBB_API_KEY is not configured on the server" },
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

    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");

    const imgbbForm = new URLSearchParams();
    imgbbForm.append("key", apiKey);
    imgbbForm.append("image", base64);

    const imgbbRes = await fetch("https://api.imgbb.com/1/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: imgbbForm.toString(),
    });

    const json = (await imgbbRes.json()) as {
      success?: boolean;
      data?: {
        url?: string;
        display_url?: string;
        thumb?: { url?: string };
        delete_url?: string;
      };
      error?: { message?: string };
    };

    if (!imgbbRes.ok || !json.success || !json.data?.url) {
      return NextResponse.json(
        { error: json.error?.message ?? "ImgBB upload failed" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      url: json.data.url,
      displayUrl: json.data.display_url ?? json.data.url,
      thumbUrl: json.data.thumb?.url ?? json.data.display_url ?? json.data.url,
      deleteUrl: json.data.delete_url,
    });
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload image" },
      { status: 500 }
    );
  }
}
