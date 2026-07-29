/**
 * Ownership-isolation tests for /api/contacts/[id].
 *
 * Contacts hold the bulk of the app's PII — buyer names, phone numbers, home
 * addresses, occupations. The service-role client bypasses RLS, so the only
 * barrier between agents is `.eq("user_id", userId)` on each query.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createAdminClientMock, type AdminClientMock } from "@/test/supabaseMock";

const USER_A = "aaaaaaaa-0000-0000-0000-000000000001";
const USER_B = "bbbbbbbb-0000-0000-0000-000000000002";
const CONTACT_OWNED_BY_B = "cccccccc-0000-0000-0000-00000000000b";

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

const patchRequest = (body: unknown) =>
  new Request("http://localhost/api/contacts/x", {
    method: "PATCH",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  }) as never;

beforeEach(() => {
  currentUser = USER_A;
  vi.clearAllMocks();
});

describe("GET /api/contacts/[id]", () => {
  it("scopes the lookup to the calling user", async () => {
    mock = createAdminClientMock({ results: { contacts: { data: { id: CONTACT_OWNED_BY_B } } } });
    const { GET } = await import("../route");

    await GET({} as never, params(CONTACT_OWNED_BY_B));

    const q = mock.forTable("contacts")[0];
    expect(q.eq).toContainEqual(["user_id", USER_A]);
    expect(q.eq).toContainEqual(["id", CONTACT_OWNED_BY_B]);
  });

  it("404s rather than returning another agent's contact", async () => {
    mock = createAdminClientMock({
      results: { contacts: { data: null, error: { message: "No rows found" } } },
    });
    const { GET } = await import("../route");

    const res = await GET({} as never, params(CONTACT_OWNED_BY_B));
    expect(res.status).toBe(404);
  });

  it("401s without touching the database when unauthenticated", async () => {
    currentUser = null;
    mock = createAdminClientMock();
    const { GET } = await import("../route");

    const res = await GET({} as never, params(CONTACT_OWNED_BY_B));
    expect(res.status).toBe(401);
    expect(mock.queries).toHaveLength(0);
  });
});

describe("PATCH /api/contacts/[id]", () => {
  it("scopes the update to the calling user", async () => {
    mock = createAdminClientMock({ results: { contacts: { data: { id: "c1" } } } });
    const { PATCH } = await import("../route");

    await PATCH(patchRequest({ full_name: "Renamed" }), params(CONTACT_OWNED_BY_B));

    const update = mock.forTable("contacts").find((q) => q.verb === "update");
    expect(update).toBeDefined();
    expect(update!.eq).toContainEqual(["user_id", USER_A]);
  });

  it("ignores user_id in the request body", async () => {
    mock = createAdminClientMock({ results: { contacts: { data: { id: "c1" } } } });
    const { PATCH } = await import("../route");

    await PATCH(patchRequest({ full_name: "X", user_id: USER_B }), params("c1"));

    const update = mock.forTable("contacts").find((q) => q.verb === "update");
    expect(Object.keys(update!.payload as object)).not.toContain("user_id");
  });
});

describe("DELETE /api/contacts/[id]", () => {
  it("scopes the delete to the calling user", async () => {
    mock = createAdminClientMock({ results: { contacts: { data: null, error: null } } });
    const { DELETE } = await import("../route");

    await DELETE({} as never, params(CONTACT_OWNED_BY_B));

    const del = mock.forTable("contacts").find((q) => q.verb === "delete");
    expect(del, "route must issue a delete").toBeDefined();
    expect(del!.eq).toContainEqual(["user_id", USER_A]);
  });
});
