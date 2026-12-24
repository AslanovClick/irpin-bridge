import { expect, test, vi } from "vitest";
import type { FieldAccess, SelectField } from "payload";
import { Users } from "@/payload/collections/Users";

const asManager = { req: { user: { id: 2, roles: ["manager"] } } } as never;

test("users: ролі, доступ, JWT", () => {
  const roles = Users.fields.find((f) => "name" in f && f.name === "roles") as SelectField & {
    access: { create: FieldAccess; update: FieldAccess };
  };
  expect(roles.defaultValue).toEqual(["manager"]);
  expect(roles.saveToJWT).toBe(true);
  expect(roles.access.update(asManager)).toBe(false);
  expect(roles.access.create(asManager)).toBe(false);
  expect(Users.access?.delete?.(asManager)).toBe(false);
  expect(Users.access?.create?.(asManager)).toBe(false);
  expect(Users.access?.read?.(asManager)).toEqual({ id: { equals: 2 } });
});

test("cookie сесії адмінки Secure у продакшені", async () => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  const { Users: ProdUsers } = await import("@/payload/collections/Users");
  vi.unstubAllEnvs();
  const auth = ProdUsers.auth as { cookies?: { secure?: boolean; sameSite?: string } };
  expect(auth.cookies?.secure).toBe(true);
  expect(auth.cookies?.sameSite).toBe("Lax");
});

test("hook beforeOperation захищає створення першого користувача", () => {
  expect(Users.hooks?.beforeOperation?.length).toBeGreaterThan(0);
});
