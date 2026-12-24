import { expect, test } from "vitest";
import { CHECKS } from "../../scripts/smoke.mjs";

test("smoke покриває 404 і ключові сторінки", () => {
  expect(CHECKS.find((c) => c.path === "/no-such-page")?.status).toBe(404);
  expect(CHECKS.map((c) => c.path)).toEqual(expect.arrayContaining(["/", "/checkout", "/sitemap.xml"]));
});
