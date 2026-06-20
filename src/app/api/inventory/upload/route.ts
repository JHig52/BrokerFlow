import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";

const BUCKET = "inventory-photos";
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic"]);

/**
 * POST /api/inventory/upload
 * Accepts multipart/form-data with a single "file" field.
 * Uploads to Supabase Storage and returns the public URL.
 */
export async function POST(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart body" }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

  // Allow HEIC by checking extension too (iOS photos)
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const isHeic = ext === "heic" || ext === "heif";
  if (!ALLOWED_TYPES.has(file.type) && !isHeic) {
    return NextResponse.json({ error: "Only JPEG, PNG, WebP, and HEIC images are allowed" }, { status: 400 });
  }
  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: "File must be under 5 MB" }, { status: 400 });
  }

  const admin = await createAdminClient();

  // Build a unique, collision-free path: userId/timestamp-random.ext
  const safeExt = ext || "jpg";
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const bytes = await file.arrayBuffer();
  const { error: uploadError } = await admin.storage
    .from(BUCKET)
    .upload(path, bytes, {
      contentType: isHeic ? "image/heic" : file.type,
      upsert: false,
    });

  if (uploadError) {
    // Common cause: bucket doesn't exist yet — surface a clear message
    if (uploadError.message.includes("Bucket not found") || uploadError.message.includes("bucket")) {
      return NextResponse.json(
        { error: "Storage bucket not set up. Run the SQL migration to create it." },
        { status: 503 }
      );
    }
    return serverError(uploadError, "inventory/upload");
  }

  const { data: { publicUrl } } = admin.storage.from(BUCKET).getPublicUrl(path);
  return NextResponse.json({ url: publicUrl }, { status: 201 });
}

/**
 * DELETE /api/inventory/upload?path=userId/filename.jpg
 * Removes a photo from storage (called when a user removes a photo before saving).
 */
export async function DELETE(req: NextRequest) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const path = new URL(req.url).searchParams.get("path");
  if (!path) return NextResponse.json({ error: "path is required" }, { status: 400 });

  // Security: only allow deleting files owned by this user
  if (!path.startsWith(`${userId}/`)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = await createAdminClient();
  const { error } = await admin.storage.from(BUCKET).remove([path]);
  if (error) return serverError(error, "inventory/upload");
  return NextResponse.json({ ok: true });
}
