import { describe, it, expect } from "vitest";
import { matchNav } from "../navItems";

// Must reproduce SideNav/BottomNav active-route logic exactly:
// Pipeline active on /dashboard/pipeline OR /dashboard/deals;
// Settings active on /dashboard/settings OR /dashboard/broker.
describe("matchNav (single source of active-route truth)", () => {
  const cases: [string, string | null][] = [
    ["/dashboard/pipeline", "pipeline"],
    ["/dashboard/pipeline?filter=x", "pipeline"],
    ["/dashboard/deals/abc-123", "pipeline"],
    ["/dashboard/contacts", "contacts"],
    ["/dashboard/contacts/xyz", "contacts"],
    ["/dashboard/inventory", "inventory"],
    ["/dashboard/team", "team"],
    ["/dashboard/settings", "settings"],
    ["/dashboard/settings/billing", "settings"],
    ["/dashboard/broker", "settings"],
    ["/dashboard/broker/agent-1", "settings"],
    ["/dashboard/unknown", null],
    ["/dashboard", null],
    ["/", null],
  ];

  for (const [path, expected] of cases) {
    it(`${path} → ${expected}`, () => {
      expect(matchNav(path)).toBe(expected);
    });
  }
});
