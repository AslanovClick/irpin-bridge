import { expect, test } from "vitest";
import { firstUserRoles, hasRole, isAdmin, isAdminFieldLevel, isAdminOrManager } from "@/payload/access";

const admin = { roles: ["admin"] };
const manager = { roles: ["manager"] };
const req = (user: unknown) => ({ req: { user } }) as never;

test("hasRole", () => {
  expect(hasRole(admin as never, "admin")).toBe(true);
  expect(hasRole(manager as never, "admin")).toBe(false);
  expect(hasRole(null, "manager")).toBe(false);
  expect(hasRole({ roles: null } as never, "manager")).toBe(false);
});

test("isAdmin / isAdminOrManager", () => {
  expect(isAdmin(req(admin))).toBe(true);
  expect(isAdmin(req(manager))).toBe(false);
  expect(isAdmin(req(null))).toBe(false);
  expect(isAdminOrManager(req(manager))).toBe(true);
  expect(isAdminOrManager(req(null))).toBe(false);
});

test("перший користувач — адміністратор", () => {
  expect(firstUserRoles(0, undefined)).toEqual(["admin"]);
  expect(firstUserRoles(0, ["manager"])).toEqual(["admin"]);
  expect(firstUserRoles(1, undefined)).toEqual(["manager"]);
  expect(firstUserRoles(1, [])).toEqual(["manager"]);
  expect(firstUserRoles(3, ["admin"])).toEqual(["admin"]);
});

test("ролі змінює лише адміністратор", () => {
  expect(isAdminFieldLevel(req(admin))).toBe(true);
  expect(isAdminFieldLevel(req(manager))).toBe(false);
});
