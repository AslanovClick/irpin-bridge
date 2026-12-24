import { expect, test } from "vitest";
import { isSetupRequestAllowed } from "@/server/setupGate";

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
] as const)("%s %s cookie=%s", (pathname, searchParams, cookie, token, expected) => {
  expect(isSetupRequestAllowed({ pathname, searchParams, cookie, token })).toEqual(expected);
});
