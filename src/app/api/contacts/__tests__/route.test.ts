/**
 * Ownership-isolation tests for /api/contacts (collection).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createAdminClientMock, type AdminClientMock } from "@/test/supabaseMock";

const USER_A = "aaaaaaaa-0000-0000-0000-000000000001";
const USER_B = "bbbbbbbb-0000-0000-0000-000000000002";

let mock: AdminClientMock;
let currentUser: string | null = USER_A;

vi.mock("@/lib/supabase/server", () => ({
  createAdminClient: vi.fn(async () => mock.client),
  createClient: vi.fn(async () => mock.client),
}));

vi.mock("@/lib/auth", () => ({
  resolveUserId: vi.fn(async () => currentUser),
}));

const getRequest = (url = "http://localhost/api/contacts") =>
  ({ url, nextUrl: new URL(url), headers: new Headers() }) as never;

const postRequest = (body: unknown) =>
  ({
    url: "http://localhost/api/contacts",
    nextUrl: new URL("http://localhost/api/contacts"),
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => body,
  }) as never;

beforeEach(() => {
  currentUser = USER_A;
  vi.clearAllMocks();
});

describe("GET /api/contacts", () => {
  it("filters the list by the calling user", async () => {
    mock = createAdminClientMock({ results: { contacts: { data: [] } } });
    const { GET } = await import("../route");

    await GET(getRequest());

    expect(mock.forTable("contacts")[0].eq).toContainEqual(["user_id", USER_A]);
  });

  it("keeps the ownership filter when a search term is applied", async () => {
    // The search adds an .or() of ilike predicates. Because PostgREST `or` is
    // OR'd internally but AND'd with the preceding filters, the ownership
    // filter must still be present — a regression that moved user_id INTO the
    // or() would silently match every agent's contacts.
    mock = createAdminClientMock({ results: { contacts: { data: [] } } });
    const { GET } = await import("../route");

    await GET(getRequest("http://localhost/api/contacts?q=santos"));

    const q = mock.forTable("contacts")[0];
    expect(q.eq).toContainEqual(["user_id", USER_A]);
    const orOp = q.ops.find((o) => o.op === "or");
    expect(orOp, "expected the search to use .or()").toBeDefined();
    expect(String(orOp!.args[0])).not.toContain("user_id");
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

describe("POST /api/contacts", () => {
  it("stamps the new contact with the caller's id", async () => {
    mock = createAdminClientMock({ results: { contacts: { data: { id: "c1" } } } });
    const { POST } = await import("../route");

    await POST(postRequest({ full_name: "Maria Santos" }));

    const insert = mock.forTable("contacts").find((q) => q.verb === "insert");
    expect((insert!.payload as Record<string, unknown>).user_id).toBe(USER_A);
  });

  it("ignores a user_id supplied in the request body", async () => {
    mock = createAdminClientMock({ results: { contacts: { data: { id: "c1" } } } });
    const { POST } = await import("../route");

    await POST(postRequest({ full_name: "Maria Santos", user_id: USER_B }));

    const insert = mock.forTable("contacts").find((q) => q.verb === "insert");
    expect((insert!.payload as Record<string, unknown>).user_id).toBe(USER_A);
  });
});
