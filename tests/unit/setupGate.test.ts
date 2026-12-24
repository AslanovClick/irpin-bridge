import { expect, test } from "vitest";
import { firstUserCreateAllowed, isSetupRequestAllowed } from "@/server/setupGate";

const q = (s = "") => new URLSearchParams(s);
const T = "s3cr3t-token-value";

test.each([
  ["/catalog", q(), undefined, T, { allow: true, setCookie: false }],
  ["/admin", q(), undefined, T, { allow: true, setCookie: false }],
  ["/admin/create-first-user", q(), undefined, T, { allow: false, setCookie: false }],
  ["/admin/create-first-user", q("setup=wrong"), undefined, T, { allow: false, setCookie: false }],
  ["/admin/create-first-user", q(`setup=${T}`), undefined, T, { allow: true, setCookie: true }],
  ["/api/users/first-register", q(), T, T, { allow: true, setCookie: false }],
  ["/api/users/first-register", q(), "other", T, { allow: false, setCookie: false }],
  ["/api/users/first-register", q(), undefined, undefined, { allow: false, setCookie: false }],
  ["/admin/create-first-user", q("setup="), undefined, "", { allow: false, setCookie: false }],
  ["/admin/create-first-user", q(), "", "", { allow: false, setCookie: false }],
  // Payload зіставляє шляхи без урахування регістру й кінцевого слеша
  ["/api/users/First-Register", q(), undefined, T, { allow: false, setCookie: false }],
  ["/api/users/FIRST-REGISTER", q(), undefined, T, { allow: false, setCookie: false }],
  ["/api/users/first-register/", q(), undefined, T, { allow: false, setCookie: false }],
  ["/admin/Create-First-User", q(), undefined, T, { allow: false, setCookie: false }],
  ["/admin/create-first-user/", q(`setup=${T}`), undefined, T, { allow: true, setCookie: true }],
  // Cookie вже вірний — не ставимо повторно: Set-Cookie у відповіді server action змушує Next
  // перезавантажити сторінку, і форма створення першого адміна скидає введені значення
  ["/admin/create-first-user", q(`setup=${T}`), T, T, { allow: true, setCookie: false }],
  ["/admin/create-first-user", q(`setup=${T}`), "stale", T, { allow: true, setCookie: true }],
] as const)("%s %s cookie=%s", (pathname, searchParams, cookie, token, expected) => {
  expect(isSetupRequestAllowed({ pathname, searchParams, cookie, token })).toEqual(expected);
});

test.each([
  // [автентифікований, користувачів у базі, cookie-заголовок, токен, дозволено]
  [false, 0, null, T, false],
  [false, 0, "ib_setup=wrong", T, false],
  [false, 0, `foo=1; ib_setup=${T}; bar=2`, T, true],
  [false, 0, `ib_setup=${T}`, undefined, false],
  [false, 0, "ib_setup=", "", false],
  [false, 1, `ib_setup=${T}`, T, true],
  [true, 0, null, T, true],
] as const)("створення користувача: auth=%s users=%s cookie=%s", (authenticated, existingUsers, cookieHeader, token, expected) => {
  expect(firstUserCreateAllowed({ authenticated, existingUsers, cookieHeader, token })).toBe(expected);
});
