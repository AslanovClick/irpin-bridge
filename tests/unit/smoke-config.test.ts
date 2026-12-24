import { expect, test } from "vitest";
import { CHECKS } from "../../scripts/smoke.mjs";

test("smoke покриває 404 і ключові сторінки", () => {
  expect(CHECKS.find((c) => c.path === "/no-such-page")?.status).toBe(404);
  expect(CHECKS.map((c) => c.path)).toEqual(expect.arrayContaining(["/", "/checkout", "/sitemap.xml"]));
});

test("smoke перевіряє адмінку й захист першого адміна", () => {
  const has = (method: string, path: string, status: number) =>
    CHECKS.some((c) => (c.method ?? "GET") === method && c.path === path && c.status === status);
  expect(has("POST", "/api/users/first-register", 404)).toBe(true);
  expect(has("POST", "/api/users/First-Register", 404)).toBe(true);
  expect(has("GET", "/admin/create-first-user", 404)).toBe(true);
  expect(has("GET", "/api/users/me", 200)).toBe(true);
  expect(has("GET", "/admin/login", 200)).toBe(true);
});
