/**
 * Ownership-isolation tests for /api/deals/[id].
 *
 * The threat model: this route uses the service-role client, so RLS is off.
 * The only thing stopping agent A from reading, updating, or deleting agent B's
 * deal is a hand-written `.eq("user_id", userId)` on every query. These tests
 * assert that filter is present and carries the *caller's* id.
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

const jsonRequest = (body: unknown) =>
  new Request("http://localhost/api/deals/x", {
    method: "PATCH",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  }) as never;

beforeEach(() => {
  currentUser = USER_A;
  vi.clearAllMocks();
});

describe("GET /api/deals/[id] — ownership isolation", () => {
  it("scopes the deal lookup to the calling user", async () => {
    mock = createAdminClientMock({
      results: { deals: { data: { id: DEAL_OWNED_BY_B }, error: null }, deal_activity: { data: [] } },
    });
    const { GET } = await import("../route");

    await GET({} as never, params(DEAL_OWNED_BY_B));

    const dealQuery = mock.forTable("deals")[0];
    expect(dealQuery, "route must query the deals table").toBeDefined();
    // The assertion that matters: filtered by the CALLER's id, not the row's.
    expect(dealQuery.eq).toContainEqual(["user_id", USER_A]);
    expect(dealQuery.eq).toContainEqual(["id", DEAL_OWNED_BY_B]);
  });

  it("returns 404 — not the row — when the ownership-filtered lookup misses", async () => {
    // A miss is what Postgres returns when the user_id filter excludes the row.
    mock = createAdminClientMock({
      results: {
        deals: { data: null, error: { message: "No rows found" } },
        deal_activity: { data: [{ id: "act-1", text: "B's private note" }] },
      },
    });
    const { GET } = await import("../route");

    const res = await GET({} as never, params(DEAL_OWNED_BY_B));

    expect(res.status).toBe(404);
    // Guard against leaking the sibling query's data in the 404 body.
    const body = await res.json();
    expect(JSON.stringify(body)).not.toContain("B's private note");
  });

  it("rejects unauthenticated callers before touching the database", async () => {
    currentUser = null;
    mock = createAdminClientMock();
    const { GET } = await import("../route");

    const res = await GET({} as never, params(DEAL_OWNED_BY_B));

    expect(res.status).toBe(401);
    expect(mock.queries, "must not query the DB when unauthenticated").toHaveLength(0);
  });
});

describe("PATCH /api/deals/[id] — ownership isolation", () => {
  it("scopes the update to the calling user", async () => {
    mock = createAdminClientMock({
      results: { deals: { data: { id: DEAL_OWNED_BY_B, contact_id: null }, error: null } },
    });
    const { PATCH } = await import("../route");

    await PATCH(jsonRequest({ stage: "reservation_fee_paid" }), params(DEAL_OWNED_BY_B));

    const update = mock.forTable("deals").find((q) => q.verb === "update");
    expect(update, "route must issue an update").toBeDefined();
    expect(update!.eq).toContainEqual(["user_id", USER_A]);
  });

  it("scopes the propagated contact update to the caller", async () => {
    // PATCH mirrors buyer_* fields onto the linked contact. That update must
    // carry the ownership filter too: the deal being the caller's does not
    // prove the contact it points at is. Without this the route is a
    // cross-tenant write against another agent's CRM record.
    mock = createAdminClientMock({
      results: {
        deals: { data: { id: "d1", contact_id: "contact-owned-by-b" }, error: null },
        contacts: { data: { id: "contact-owned-by-b" } },
      },
    });
    const { PATCH } = await import("../route");

    await PATCH(jsonRequest({ buyer_name: "Renamed By Attacker" }), params("d1"));

    const contactUpdate = mock.forTable("contacts").find((q) => q.verb === "update");
    expect(contactUpdate, "expected the buyer-field propagation to run").toBeDefined();
    expect(contactUpdate!.eq).toContainEqual(["user_id", USER_A]);
  });

  it("never lets the request body write user_id", async () => {
    mock = createAdminClientMock({
      results: { deals: { data: { id: "d1", contact_id: null }, error: null } },
    });
    const { PATCH } = await import("../route");

    await PATCH(jsonRequest({ stage: "reservation_fee_paid", user_id: USER_B }), params("d1"));

    const update = mock.forTable("deals").find((q) => q.verb === "update");
    expect(Object.keys(update!.payload as object)).not.toContain("user_id");
  });
});

describe("DELETE /api/deals/[id] — ownership isolation", () => {
  it("scopes the soft-delete to the calling user", async () => {
    mock = createAdminClientMock({ results: { deals: { data: null, error: null } } });
    const { DELETE } = await import("../route");

    await DELETE({} as never, params(DEAL_OWNED_BY_B));

    const del = mock.forTable("deals")[0];
    expect(del.eq).toContainEqual(["user_id", USER_A]);
  });
});
