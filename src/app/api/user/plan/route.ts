import { NextResponse } from "next/server";
import { getUserPlanId, isFree } from "@/lib/subscription";

// GET /api/user/plan — returns the current user's plan info
// Used by client components that need to gate features.
export async function GET() {
  const planId = await getUserPlanId();
  return NextResponse.json({
    planId,        // null = free
    isFree: isFree(planId),
  });
}
