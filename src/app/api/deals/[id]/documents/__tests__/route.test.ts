/**
 * Ownership-isolation tests for /api/deals/[id]/documents and .../activity.
 *
 * These two tables have NO user_id column of their own — `deal_documents` and
 * `deal_activity` are owned transitively, through their parent deal. So the
 * isolation pattern is different from deals/contacts: instead of filtering by
 * user_id, the route must FIRST verify the parent deal belongs to the caller,
 * then bail out before touching the child table.
 *
 * That makes the pre-check itself the security boundary. If it is removed, the
 * subsequent `.eq("deal_id", ...)` query looks perfectly normal while operating
 * on another agent's documents — so these tests assert the guard runs, that it
 * is scoped to the caller, and that a failed guard stops the request.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createAdminClientMock, type AdminClientMock } from "@/test/supabaseMock";

const USER_A = "aaaaaaaa-0000-0000-0000-000000000001";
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

const jsonRequest = (body: unknown, method = "PATCH") =>
  new Request("http://localhost/api/deals/x/documents", {
    method,
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  }) as never;

beforeEach(() => {
  currentUser = USER_A;
  vi.clearAllMocks();
});

describe("GET /api/deals/[id]/documents — parent-deal guard", () => {
  it("verifies deal ownership before reading documents", async () => {
    mock = createAdminClientMock({
      results: {
        deals: { data: { id: DEAL_OWNED_BY_B, financing_type: "bank_loan", checked_docs: [] } },
        deal_documents: { data: [{ id: "doc1" }] },
      },
    });
    const { GET } = await import("../route");

    await GET({} as never, params(DEAL_OWNED_BY_B));

    const guard = mock.forTable("deals")[0];
    expect(guard, "must check the parent deal first").toBeDefined();
    expect(guard.eq).toContainEqual(["user_id", USER_A]);
    // Ordering matters: the guard must precede the document read.
    expect(mock.queries[0].table).toBe("deals");
  });

  it("does not read documents at all when the deal is not the caller's", async () => {
    mock = createAdminClientMock({
      results: { deals: { data: null }, deal_documents: { data: [{ id: "leaked" }] } },
    });
    const { GET } = await import("../route");

    const res = await GET({} as never, params(DEAL_OWNED_BY_B));

    expect(res.status).toBe(404);
    expect(
      mock.forTable("deal_documents"),
      "must not query deal_documents after a failed ownership guard"
    ).toHaveLength(0);
  });
});

describe("PATCH /api/deals/[id]/documents — parent-deal guard", () => {
  it("verifies deal ownership before updating a document", async () => {
    mock = createAdminClientMock({
      results: { deals: { data: { id: "d1" } }, deal_documents: { data: { id: "doc1" } } },
    });
    const { PATCH } = await import("../route");

    await PATCH(jsonRequest({ doc_key: "valid_id", status: "received" }), params("d1"));

    const guard = mock.forTable("deals")[0];
    expect(guard.eq).toContainEqual(["user_id", USER_A]);
    expect(mock.queries[0].table).toBe("deals");
  });

  it("does not write to deal_documents when the guard fails", async () => {
    mock = createAdminClientMock({ results: { deals: { data: null } } });
    const { PATCH } = await import("../route");

    const res = await PATCH(
      jsonRequest({ doc_key: "valid_id", status: "received" }),
      params(DEAL_OWNED_BY_B)
    );

    expect(res.status).toBe(404);
    expect(mock.forTable("deal_documents")).toHaveLength(0);
  });

  it("401s without touching the database when unauthenticated", async () => {
    currentUser = null;
    mock = createAdminClientMock();
    const { PATCH } = await import("../route");

    const res = await PATCH(jsonRequest({ doc_key: "k", status: "received" }), params("d1"));
    expect(res.status).toBe(401);
    expect(mock.queries).toHaveLength(0);
  });
});
