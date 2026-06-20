import { NextResponse } from "next/server";

/**
 * Use for internal/unexpected errors only.
 * Logs the real error server-side, sends a generic message to the client
 * so DB schema details never leak through error.message.
 */
export function serverError(error: unknown, context: string): NextResponse {
  console.error(`[api:${context}]`, error);
  return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
}
