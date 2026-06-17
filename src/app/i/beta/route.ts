import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { origin } = new URL(req.url);
  const response = NextResponse.redirect(`${origin}/auth/otp`);

  response.cookies.set("pending_beta_code", "beta", {
    httpOnly: false,      // readable by client JS for the fallback input
    sameSite: "lax",
    maxAge: 3600,         // 1 hour — enough to complete signup
    path: "/",
  });

  return response;
}
