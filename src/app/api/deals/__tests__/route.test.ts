/**
 * Ownership-isolation tests for /api/deals (collection).
 *
 * GET must only ever list the caller's deals. POST must stamp the caller's id
 * and must not let the body override it.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createAdminClientMock, type AdminClientMock } from "@/test/supabaseMock";

const USER_A = "aaaaaaaa-0000-0000-0000-000000000001";
const USER_B = "bbbbbbbb-0000-0000-0000-000000000002";
const CONTACT_OWNED_BY_B = "cccccccc-cccc-cccc-cccc-cccccccccccb";

let mock: AdminClientMock;
let currentUser: string | null = USER_A;

vi.mock("@/lib/supabase/server", () => ({
  createAdminClient: vi.fn(async () => mock.client),
  createClient: vi.fn(async () => mock.client),
}));

vi.mock("@/lib/auth", () => ({
  resolveUserId: vi.fn(async () => currentUser),
}));

const getRequest = (url = "http://localhost/api/deals") =>
  ({ url, nextUrl: new URL(url), headers: new Headers() }) as never;

const postRequest = (body: unknown) =>
  ({
    url: "http://localhost/api/deals",
    nextUrl: new URL("http://localhost/api/deals"),
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => body,
  }) as never;

beforeEach(() => {
  currentUser = USER_A;
  vi.clearAllMocks();
});

describe("GET /api/deals", () => {
  it("filters the list by the calling user", async () => {
    mock = createAdminClientMock({ results: { deals: { data: [] } } });
    const { GET } = await import("../route");

    await GET(getRequest());

    expect(mock.forTable("deals")[0].eq).toContainEqual(["user_id", USER_A]);
  });

  it("keeps the ownership filter on the archived view", async () => {
    mock = createAdminClientMock({ results: { deals: { data: [] } } });
    const { GET } = await import("../route");

    await GET(getRequest("http://localhost/api/deals?archived=1"));

    expect(mock.forTable("deals")[0].eq).toContainEqual(["user_id", USER_A]);
  });

  it("surfaces a database error instead of silently degrading", async () => {
    // This route used to catch /does not exist/ and re-query without the
    // lifecycle filters — a migration-008 workaround that outlived its
    // migration and had started swallowing unrelated errors. It is gone; a
    // failing query must now produce a 500, not a quietly wrong result set.
    mock = createAdminClientMock({
      results: { deals: { data: null, error: { message: 'column "archived_at" does not exist' } } },
    });
    const { GET } = await import("../route");

    const res = await GET(getRequest());

    expect(res.status).toBe(500);
    expect(mock.forTable("deals"), "must not re-query on failure").toHaveLength(1);
  });

  it("401s without touching the database when unauthenticated", async () => {
    currentUser = null;
    mock = createAdminClientMock();
    const { GET } = await import("../route");

    const res = await GET(getRequest());
    expect(res.status).toBe(401);
    expect(mock.queries).toHaveLength(0);
  });
});

describe("POST /api/deals", () => {
  it("stamps the new deal with the caller's id", async () => {
    mock = createAdminClientMock({
      results: { contacts: { data: [] }, deals: { data: { id: "d1" } } },
    });
    const { POST } = await import("../route");

    await POST(postRequest({ buyer_name: "Maria Santos" }));

    const insert = mock.forTable("deals").find((q) => q.verb === "insert");
    expect((insert!.payload as Record<string, unknown>).user_id).toBe(USER_A);
  });

  it("ignores a user_id supplied in the request body", async () => {
    mock = createAdminClientMock({
      results: { contacts: { data: [] }, deals: { data: { id: "d1" } } },
    });
    const { POST } = await import("../route");

    await POST(postRequest({ buyer_name: "Maria Santos", user_id: USER_B }));

    const insert = mock.forTable("deals").find((q) => q.verb === "insert");
    expect((insert!.payload as Record<string, unknown>).user_id).toBe(USER_A);
  });

  it("scopes contact auto-matching to the caller's own contacts", async () => {
    // Auto-match looks up contacts by phone. If that lookup were unscoped it
    // would link the new deal to a stranger's contact record.
    mock = createAdminClientMock({
      results: { contacts: { data: [] }, deals: { data: { id: "d1" } } },
    });
    const { POST } = await import("../route");

    await POST(postRequest({ buyer_name: "Maria Santos", buyer_phone: "+639171234567" }));

    const lookup = mock.forTable("contacts")[0];
    expect(lookup.eq).toContainEqual(["user_id", USER_A]);
  });

  it("stamps auto-created contacts with the caller's id", async () => {
    mock = createAdminClientMock({
      results: {
        contacts: [{ data: [] }, { data: { id: "new-contact" } }],
        deals: { data: { id: "d1" } },
      },
    });
    const { POST } = await import("../route");

    await POST(postRequest({ buyer_name: "Maria Santos", buyer_phone: "+639171234567" }));

    const insert = mock.forTable("contacts").find((q) => q.verb === "insert");
    expect((insert!.payload as Record<string, unknown>).user_id).toBe(USER_A);
  });

  /**
   * Closed in migration-026's accompanying code change.
   *
   * `contact_id` is client-supplied and validated only as a UUID shape by
   * pickDealFields. Without an ownership check a deal could be created
   * pointing at another agent's contact row — inert alone, but combined with
   * PATCH /api/deals/[id]'s buyer-field propagation it became a cross-tenant
   * WRITE. Both halves are now guarded; this test covers the create half.
   */
  it("rejects a contact_id belonging to another agent", async () => {
    // The ownership pre-check finds no row, because the contact isn't theirs.
    mock = createAdminClientMock({
      results: { contacts: { data: null }, deals: { data: { id: "d1" } } },
    });
    const { POST } = await import("../route");

    const res = await POST(
      postRequest({ buyer_name: "Maria Santos", contact_id: CONTACT_OWNED_BY_B })
    );

    expect(res.status).toBe(400);
    expect(
      mock.forTable("deals").find((q) => q.verb === "insert"),
      "must not create the deal when the contact is not the caller's"
    ).toBeUndefined();
  });

  it("scopes the contact_id ownership pre-check to the caller", async () => {
    mock = createAdminClientMock({
      results: { contacts: { data: { id: "c1" } }, deals: { data: { id: "d1" } } },
    });
    const { POST } = await import("../route");

    await POST(postRequest({ buyer_name: "Maria Santos", contact_id: CONTACT_OWNED_BY_B }));

    const check = mock.forTable("contacts")[0];
    expect(check.eq).toContainEqual(["user_id", USER_A]);
    expect(check.eq).toContainEqual(["id", CONTACT_OWNED_BY_B]);
  });
});
