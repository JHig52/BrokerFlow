/**
 * resolveUserId() — the DEV_USER_ID bypass.
 *
 * This helper decides who every API route thinks the caller is. The bypass it
 * carries must be inert outside development: if DEV_USER_ID were ever honoured
 * in production, any request would be served as that user. These tests pin that
 * gate. Phase 3 consolidates three drifted copies of this logic onto this
 * helper, so the guarantee needs to be locked down first.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const DEV_ID = "dev-user-00000000-0000-0000-0000-000000000000";
const SESSION_ID = "session-user-1111-1111-1111-111111111111";

let sessionUser: { id: string } | null = null;

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: async () => ({ data: { user: sessionUser } }) },
  })),
}));

/** NODE_ENV is readonly in the Next types; vi.stubEnv drives it safely. */
const setNodeEnv = (value: string) => vi.stubEnv("NODE_ENV", value);
const setDevUserId = (value: string) => vi.stubEnv("DEV_USER_ID", value);

beforeEach(() => {
  sessionUser = null;
  vi.stubEnv("DEV_USER_ID", "");
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("resolveUserId — no session", () => {
  it("returns null when there is no session and no bypass", async () => {
    setNodeEnv("production");
    const { resolveUserId } = await import("../auth");
    await expect(resolveUserId()).resolves.toBeNull();
  });

  it("returns the session user id when signed in", async () => {
    setNodeEnv("production");
    sessionUser = { id: SESSION_ID };
    const { resolveUserId } = await import("../auth");
    await expect(resolveUserId()).resolves.toBe(SESSION_ID);
  });
});

describe("resolveUserId — DEV_USER_ID bypass", () => {
  it("honours DEV_USER_ID in development", async () => {
    setNodeEnv("development");
    setDevUserId(DEV_ID);
    const { resolveUserId } = await import("../auth");
    await expect(resolveUserId()).resolves.toBe(DEV_ID);
  });

  it("IGNORES DEV_USER_ID in production and falls back to the real session", async () => {
    setNodeEnv("production");
    setDevUserId(DEV_ID);
    sessionUser = { id: SESSION_ID };
    const { resolveUserId } = await import("../auth");

    const resolved = await resolveUserId();

    expect(resolved).toBe(SESSION_ID);
    expect(resolved).not.toBe(DEV_ID);
  });

  it("returns null — never DEV_USER_ID — in production with no session", async () => {
    setNodeEnv("production");
    setDevUserId(DEV_ID);
    sessionUser = null;
    const { resolveUserId } = await import("../auth");
    await expect(resolveUserId()).resolves.toBeNull();
  });

  it("logs a [SECURITY] error when DEV_USER_ID is set in production", async () => {
    setNodeEnv("production");
    setDevUserId(DEV_ID);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { resolveUserId } = await import("../auth");

    await resolveUserId();

    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0][0])).toContain("[SECURITY]");
  });

  it("does not honour the bypass in test/staging environments either", async () => {
    // Only the literal string "development" opens the gate.
    setNodeEnv("test");
    setDevUserId(DEV_ID);
    sessionUser = null;
    const { resolveUserId } = await import("../auth");
    await expect(resolveUserId()).resolves.toBeNull();
  });
});
