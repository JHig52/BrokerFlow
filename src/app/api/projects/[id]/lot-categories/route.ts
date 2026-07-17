import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/api-error";
import { createAdminClient } from "@/lib/supabase/server";
import { resolveUserId } from "@/lib/auth";
import { pickLotCategoryFields } from "@/lib/validate";

// POST /api/projects/[id]/lot-categories — add a lot category to a project
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await resolveUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: projectId } = await params;
  const body = await req.json().catch(() => null);
  const { fields, error: validationError } = pickLotCategoryFields(body);
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

  const admin = await createAdminClient();

  // Confirm the project belongs to this user before inserting under it —
  // lot_categories has no user_id of its own, RLS alone won't catch a
  // cross-user project_id passed via the URL.
  const { data: project } = await admin
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("user_id", userId)
    .single();
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const { data, error } = await admin
    .from("lot_categories")
    .insert({ ...fields, project_id: projectId })
    .select()
    .single();

  if (error) return serverError(error, "projects/[id]/lot-categories");
  return NextResponse.json(data, { status: 201 });
}
