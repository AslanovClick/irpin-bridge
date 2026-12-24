import { timingSafeEqual } from "node:crypto";

/*
 * Захист створення першого адміністратора. Поки в базі немає користувачів, Payload дозволяє
 * будь-кому зареєструватися як перший. Тому ці адреси відкриваються лише за секретним посиланням
 * /admin/create-first-user?setup=<ADMIN_SETUP_TOKEN> (далі токен тримається в cookie).
 */
export const SETUP_COOKIE = "ib_setup";
export const SETUP_PATHS = ["/admin/create-first-user", "/api/users/first-register"];

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function isSetupRequestAllowed(input: {
  pathname: string;
  searchParams: URLSearchParams;
  cookie: string | undefined;
  token: string | undefined;
}): { allow: boolean; setCookie: boolean } {
  const { pathname, searchParams, cookie, token } = input;
  if (!SETUP_PATHS.includes(pathname)) return { allow: true, setCookie: false };
  // Без токена в оточенні створити першого користувача через веб неможливо
  if (!token) return { allow: false, setCookie: false };
  const fromQuery = searchParams.get("setup");
  if (fromQuery && same(fromQuery, token)) return { allow: true, setCookie: true };
  if (cookie && same(cookie, token)) return { allow: true, setCookie: false };
  return { allow: false, setCookie: false };
}
