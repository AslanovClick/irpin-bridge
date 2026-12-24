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
  const { searchParams, cookie, token } = input;
  // Payload зіставляє маршрути без урахування регістру й кінцевого слеша — нормалізуємо так само
  const pathname = input.pathname.toLowerCase().replace(/\/+$/, "");
  if (!SETUP_PATHS.includes(pathname)) return { allow: true, setCookie: false };
  // Без токена в оточенні створити першого користувача через веб неможливо
  if (!token) return { allow: false, setCookie: false };
  // Спершу cookie: якщо він уже вірний, повторний Set-Cookie не потрібен — у відповіді server action
  // він змушує Next перезавантажити сторінку, і форма Payload скидає введені значення
  if (cookie && same(cookie, token)) return { allow: true, setCookie: false };
  const fromQuery = searchParams.get("setup");
  if (fromQuery && same(fromQuery, token)) return { allow: true, setCookie: true };
  return { allow: false, setCookie: false };
}

/**
 * Другий рубіж усередині Payload (hook beforeOperation колекції users): незалежно від того,
 * яким маршрутом прийшов запит, анонімне створення користувача в порожній базі можливе
 * лише з cookie setup-токена. Коли користувачі вже є, анонімне створення забороняє access.create.
 */
export function firstUserCreateAllowed(input: {
  authenticated: boolean;
  existingUsers: number;
  cookieHeader: string | null;
  token: string | undefined;
}): boolean {
  const { authenticated, existingUsers, cookieHeader, token } = input;
  if (authenticated || existingUsers > 0) return true;
  if (!token) return false;
  const value = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SETUP_COOKIE}=`))
    ?.slice(SETUP_COOKIE.length + 1);
  return Boolean(value) && same(decodeURIComponent(value!), token);
}
