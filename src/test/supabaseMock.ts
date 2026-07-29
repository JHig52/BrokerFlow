/**
 * Test harness for the Supabase *admin* (service-role) client.
 *
 * Why this exists: every route in src/app/api/** uses createAdminClient(), which
 * bypasses RLS. Tenant isolation is therefore enforced entirely by hand-written
 * query filters inside each route. This harness records the query chain a route
 * builds so a test can assert the ownership filter is actually there.
 *
 * What this can and cannot prove:
 *   CAN  — that a route sends the ownership predicate it is supposed to send,
 *          and that it refuses to proceed when an ownership pre-check misses.
 *   CANNOT — that Postgres would reject the query. These are mocks; there is no
 *          database. A route that filters on the wrong column would still look
 *          "filtered" here, so assertions name the exact column and value.
 */

export type RecordedOp = { op: string; args: unknown[] };

export type RecordedQuery = {
  table: string;
  ops: RecordedOp[];
  /** Convenience: the `.eq()` pairs on this query, as [column, value]. */
  eq: Array<[string, unknown]>;
  /** The mutating verb used, if any. */
  verb?: "select" | "insert" | "update" | "delete" | "upsert";
  /** Payload passed to insert/update/upsert. */
  payload?: unknown;
};

/** Result to hand back for a given table, per call index. */
export type TableResult = { data?: unknown; error?: unknown };

export type MockConfig = {
  /**
   * Results keyed by table name. A single object is reused for every call to
   * that table; an array is consumed in order (call 0, call 1, ...).
   */
  results?: Record<string, TableResult | TableResult[]>;
  /** Fallback when a table has no configured result. */
  defaultResult?: TableResult;
};

const CHAIN_METHODS = new Set([
  "select", "insert", "update", "delete", "upsert",
  "eq", "neq", "gt", "gte", "lt", "lte", "like", "ilike", "is", "in", "not",
  "or", "and", "filter", "match", "order", "limit", "range", "returns",
  "contains", "overlaps", "textSearch",
]);

const TERMINAL_METHODS = new Set(["single", "maybeSingle", "csv", "then"]);

export function createAdminClientMock(config: MockConfig = {}) {
  const queries: RecordedQuery[] = [];
  const callCountByTable: Record<string, number> = {};

  function resolveResult(table: string, callIndex: number): TableResult {
    const configured = config.results?.[table];
    if (Array.isArray(configured)) {
      return configured[callIndex] ?? config.defaultResult ?? { data: null, error: null };
    }
    if (configured) return configured;
    return config.defaultResult ?? { data: null, error: null };
  }

  function makeQuery(table: string, callIndex: number) {
    const record: RecordedQuery = { table, ops: [], eq: [] };
    queries.push(record);

    const settle = () => {
      const r = resolveResult(table, callIndex);
      return Promise.resolve({ data: r.data ?? null, error: r.error ?? null });
    };

    const handler: ProxyHandler<object> = {
      get(_t, prop: string) {
        if (prop === "then") {
          // PostgREST builders are thenable — `await query` must resolve.
          return (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
            settle().then(onFulfilled, onRejected);
        }
        if (TERMINAL_METHODS.has(prop)) {
          return (...args: unknown[]) => {
            record.ops.push({ op: prop, args });
            return settle();
          };
        }
        if (CHAIN_METHODS.has(prop)) {
          return (...args: unknown[]) => {
            record.ops.push({ op: prop, args });
            if (prop === "eq") record.eq.push([args[0] as string, args[1]]);
            // A mutation reads back via a trailing .select(), e.g.
            //   .update(x).eq(...).select().single()
            // so `select` must never clobber an already-recorded mutation verb.
            if (prop === "insert" || prop === "update" || prop === "delete" || prop === "upsert") {
              record.verb = prop;
              if (prop !== "delete") record.payload = args[0];
            } else if (prop === "select" && !record.verb) {
              record.verb = "select";
            }
            return proxy;
          };
        }
        return undefined;
      },
    };

    const proxy: Record<string, unknown> = new Proxy({}, handler) as Record<string, unknown>;
    return proxy;
  }

  const client = {
    from(table: string) {
      const idx = callCountByTable[table] ?? 0;
      callCountByTable[table] = idx + 1;
      return makeQuery(table, idx);
    },
  };

  return {
    client,
    queries,
    /** All recorded queries against a table, in call order. */
    forTable(table: string) {
      return queries.filter((q) => q.table === table);
    },
    /** True if any query on `table` carried `.eq(column, value)`. */
    hasOwnershipFilter(table: string, column: string, value: unknown) {
      return queries.some(
        (q) => q.table === table && q.eq.some(([c, v]) => c === column && v === value)
      );
    },
  };
}

export type AdminClientMock = ReturnType<typeof createAdminClientMock>;
