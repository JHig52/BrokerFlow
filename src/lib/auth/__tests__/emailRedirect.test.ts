import { describe, it, expect } from "vitest";
import { buildEmailRedirectTo } from "../emailRedirect";

describe("buildEmailRedirectTo", () => {
  it("routes through /auth/callback rather than a bare path", () => {
    const url = buildEmailRedirectTo("http://localhost:3000", "/dashboard/pipeline");
    expect(url).toBe("http://localhost:3000/auth/callback?next=%2Fdashboard%2Fpipeline");
  });

  it("encodes the next param", () => {
    const url = buildEmailRedirectTo("https://brokerflow-two.vercel.app", "/dashboard/deals/123?tab=docs");
    expect(url).toBe(
      "https://brokerflow-two.vercel.app/auth/callback?next=%2Fdashboard%2Fdeals%2F123%3Ftab%3Ddocs"
    );
  });
});
