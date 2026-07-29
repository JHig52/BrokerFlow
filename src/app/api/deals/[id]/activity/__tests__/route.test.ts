/**
 * Ownership-isolation tests for POST /api/deals/[id]/activity.
 *
 * Same transitive-ownership pattern as documents: `deal_activity` has a user_id
 * column, but the deal_id it points at is caller-supplied, so the route must
 * verify the parent deal belongs to the caller before inserting. Without that
 * guard an agent could append entries to another agent's deal timeline.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createAdminClientMock, type AdminClientMock } from "@/test/supabaseMock";

const USER_A = "aaaaaaaa-0000-0000-0000-000000000001";
const USER_B = "bbbbbbbb-0000-0000-0000-000000000002";
const DEAL_OWNED_BY_B = "dddddddd-0000-0000-0000-00000000000b";

let mock: AdminClientMock;
let currentUser: string | null = USER_A;

vi.mock("@/lib/supabase/server", () => ({
  createAdminClient: vi.fn(async () => mock.client),
  createClient: vi.fn(async () => mock.client),
}));

vi.mock("@/lib/auth", () => ({
  resolveUserId: vi.fn(async () => currentUser),
}));

const params = (id: string) => ({ params: Promise.resolve({ id }) });

const postRequest = (body: unknown) =>
  new Request("http://localhost/api/deals/x/activity", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  }) as never;

const validBody = { type: "note", text: "a note" };

beforeEach(() => {
  currentUser = USER_A;
  vi.clearAllMocks();
});

describe("POST /api/deals/[id]/activity — parent-deal guard", () => {
  it("verifies deal ownership before inserting", async () => {
    mock = createAdminClientMock({
      results: { deals: { data: { id: "d1" } }, deal_activity: { data: { id: "a1" } } },
    });
    const { POST } = await import("../route");

    await POST(postRequest(validBody), params("d1"));

    const guard = mock.forTable("deals")[0];
    expect(guard, "must check the parent deal first").toBeDefined();
    expect(guard.eq).toContainEqual(["user_id", USER_A]);
    expect(mock.queries[0].table).toBe("deals");
  });

  it("does not insert activity onto another agent's deal", async () => {
    mock = createAdminClientMock({ results: { deals: { data: null } } });
    const { POST } = await import("../route");

    const res = await POST(postRequest(validBody), params(DEAL_OWNED_BY_B));

    expect(res.status).toBe(404);
    expect(
      mock.forTable("deal_activity"),
      "must not insert after a failed ownership guard"
    ).toHaveLength(0);
  });

  it("stamps the row with the caller's id, not anything from the body", async () => {
    mock = createAdminClientMock({
      results: { deals: { data: { id: "d1" } }, deal_activity: { data: { id: "a1" } } },
    });
    const { POST } = await import("../route");

    await POST(postRequest({ ...validBody, user_id: USER_B }), params("d1"));

    const insert = mock.forTable("deal_activity").find((q) => q.verb === "insert");
    expect((insert!.payload as Record<string, unknown>).user_id).toBe(USER_A);
  });

  it("401s without touching the database when unauthenticated", async () => {
    currentUser = null;
    mock = createAdminClientMock();
    const { POST } = await import("../route");

    const res = await POST(postRequest(validBody), params("d1"));
    expect(res.status).toBe(401);
    expect(mock.queries).toHaveLength(0);
  });
});
