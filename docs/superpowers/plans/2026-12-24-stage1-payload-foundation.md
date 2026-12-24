# Этап 1: Payload, Postgres, роли, деплой. План реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Встроить Payload CMS в существующий Next.js-сайт: админка на `/admin` с украинским интерфейсом, вход с ролями `admin`/`manager`, загрузка фото на постоянный том, Postgres, миграции, деплой в Dokploy. Публичный сайт выглядит и работает ровно как до этапа.

**Architecture:** Сайт переезжает в route group `src/app/(site)/` со своим root layout, админка Payload живёт в `src/app/(payload)/` (стандартная структура Payload 3). Payload работает в том же процессе через Local API. Первый админ создаётся только по секретной ссылке (`ADMIN_SETUP_TOKEN`), проверка в `src/proxy.ts`. В продакшене схема БД меняется только миграциями, которые применяются при старте контейнера.

**Tech Stack:** Next.js 16.4.5, React 19.3.1, Payload 3.97.0 (`payload`, `@payloadcms/next`, `@payloadcms/db-postgres`, `@payloadcms/richtext-lexical`, `@payloadcms/translations`), `sharp`, `graphql`, Postgres 17, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-23-backend-admin-design.md` (разделы 3, 6.1, 6.2 — `users`, `media`, 6.11; этап 1 из раздела 8).

Это первый из шести планов (по одному на этап раздела 8 спеки). План этапа 2 пишется после завершения этого: от того, как Payload уживётся с `cacheComponents`, зависят решения по кэшированию в этапах 2–6.

## Global Constraints

- Версии: `next` 16.4.5 (не менять), `react`/`react-dom` 19.3.1, все пакеты `payload`/`@payloadcms/*` строго одной версии 3.97.0 (точная версия, без `^`).
- Node 22 в продакшене (`NIXPACKS_NODE_VERSION=22` в Dokploy). Локально допустим Node 24.
- Язык админки — украинский, по умолчанию и единственный: `i18n: { supportedLanguages: { uk }, fallbackLanguage: 'uk' }`.
- `next build` не должен требовать доступной БД.
- Файлы загрузок — в каталоге из `MEDIA_DIR` (по умолчанию `./media` локально, `/app/media` в Dokploy). Каталог в `.gitignore`.
- Ключи и пароли не коммитятся; в `.env.example` только имена переменных с пустыми значениями.
- Публичные страницы, разметка и стили сайта в этом этапе не меняются (кроме переноса файлов в route group).
- Push в GitHub и любые изменения в Dokploy — только по явной команде пользователя.
- Сообщения коммитов на русском или украинском, как в истории репозитория.

## Review Focus

1. **Неизвестный URL сайта** после перехода на несколько root layout должен отдавать 404 со страницей «не знайдено» сайта (шапка, подвал), а не дефолтную страницу Next. → Тест в Task 1 (smoke: `/no-such-page` → 404 и текст из `not-found.tsx`).
2. **`cacheComponents: true` ломает админку Payload** (ошибки «uncached data accessed outside of Suspense», бесконечная загрузка). Ожидается: админка открывается, вход, создание пользователя и загрузка фото работают. → Ручная проверка и решение-fallback в Task 2, Step 6.
3. **Повторная регистрация «первого» пользователя** через `POST /api/users/first-register` без токена, когда пользователей ещё нет. Ожидается 404. → Тест в Task 3.
4. **Менеджер повышает себе роль** через `PATCH /api/users/<id>` с `{"roles":["admin"]}`. Ожидается: поле `roles` не меняется. → Тест в Task 2 (field-level access).
5. **Деплой стирает загруженные фото** (FS контейнера сбрасывается). Ожидается: файл, загруженный до редеплоя, доступен после. → Проверка в Task 5, Step 6.

---

## File Structure

```
src/app/(site)/            ← сюда переезжает всё, что сейчас в src/app (кроме robots.ts, sitemap.ts)
  layout.tsx               ← бывший src/app/layout.tsx (без изменений в содержимом)
  globals.css, not-found.tsx, not-found.module.css, icon.svg, opengraph-image.tsx, page.tsx, about/ … styleguide/
src/app/robots.ts          ← остаётся в корне app
src/app/sitemap.ts         ← остаётся в корне app
src/app/(payload)/         ← из официального blank-шаблона Payload 3.97.0
  layout.tsx, custom.scss
  admin/[[...segments]]/page.tsx, admin/[[...segments]]/not-found.tsx, admin/importMap.js
  api/[...slug]/route.ts, api/graphql/route.ts, api/graphql-playground/route.ts
src/payload.config.ts      ← конфиг Payload
src/payload/access.ts      ← функции доступа по ролям
src/payload/collections/Users.ts
src/payload/collections/Media.ts
src/payload-types.ts       ← генерируется `payload generate:types`, коммитится
src/migrations/            ← миграции Payload, коммитятся
src/server/setupGate.ts    ← чистая функция проверки доступа к созданию первого пользователя
src/proxy.ts               ← Next 16 proxy: применяет setupGate
scripts/smoke.mjs          ← smoke-проверка страниц сайта по HTTP
docker-compose.dev.yml     ← локальный Postgres
vitest.config.ts
tests/unit/*.test.ts
```

---

### Task 1: Сайт в route group `(site)`, Vitest и smoke-проверка

**Files:**
- Move: всё содержимое `src/app/` → `src/app/(site)/`, кроме `robots.ts` и `sitemap.ts` (через `git mv`, чтобы сохранить историю)
- Create: `scripts/smoke.mjs`, `vitest.config.ts`, `tests/unit/smoke-config.test.ts`
- Modify: `package.json` (scripts `test`, `smoke`; devDeps `vitest`)

**Interfaces:**
- Produces: `npm run smoke` — `BASE_URL=http://localhost:3000 node scripts/smoke.mjs`, выход 0 если все проверки прошли, иначе 1 со списком упавших путей. `npm test` — `vitest run`. Обе команды используются во всех следующих задачах и этапах.
- Produces: `scripts/smoke.mjs` экспортирует `export const CHECKS: { path: string; status: number; text: string }[]` (для теста конфигурации) и выполняет проверки только когда запущен напрямую.

- [ ] **Step 1: Снять эталон до переноса.** `npm run build && npm start` (порт 3000). Сохранить в scratchpad полностраничные скриншоты `/`, `/catalog`, `/product/futbolka-mistse-shcho-iednaie`, `/services/dtf-druk`, `/no-such-page` на ширинах 390 и 1440. Остановить сервер.

- [ ] **Step 2: Написать `scripts/smoke.mjs` с `CHECKS`** — для каждого пути ожидаемый статус и фрагмент текста, который точно есть в HTML страницы (взять из текущих компонентов):

```js
export const CHECKS = [
  { path: "/", status: 200, text: "IRPIN BRIDGE" },
  { path: "/catalog", status: 200, text: "Каталог" },
  { path: "/catalog/futbolky", status: 200, text: "<h1" },
  { path: "/product/futbolka-mistse-shcho-iednaie", status: 200, text: "<h1" },
  { path: "/services", status: 200, text: "<h1" },
  { path: "/services/dtf-druk", status: 200, text: "DTF" },
  { path: "/art", status: 200, text: "<h1" },
  { path: "/art/artists/olena-koval", status: 200, text: "<h1" },
  { path: "/about", status: 200, text: "<h1" },
  { path: "/business", status: 200, text: "<h1" },
  { path: "/customize", status: 200, text: "<h1" },
  { path: "/contacts", status: 200, text: "<h1" },
  { path: "/info/oferta", status: 200, text: "<h1" },
  { path: "/cart", status: 200, text: "<h1" },
  { path: "/checkout", status: 200, text: "<h1" },
  { path: "/search", status: 200, text: "<h1" },
  { path: "/sitemap.xml", status: 200, text: "<urlset" },
  { path: "/robots.txt", status: 200, text: "Sitemap" },
  { path: "/no-such-page", status: 404, text: 'id="nf-title"' },
];
```

Если на какой-то странице нет `<h1` (например, на клиентской `/checkout`), взять другой фрагмент, который есть в серверном HTML этой страницы. Скрипт делает `fetch(BASE_URL + path, { redirect: "manual" })`, сравнивает статус и `includes(text)`, печатает `OK`/`FAIL` по каждому пути.

- [ ] **Step 3: Установить Vitest и написать тест конфигурации**

`npm i -D vitest@5.1.2`. `vitest.config.ts`: `test.include = ["tests/unit/**/*.test.ts"]`, `environment: "node"`, alias `@` → `src`.

```ts
// tests/unit/smoke-config.test.ts
import { CHECKS } from "../../scripts/smoke.mjs";
test("smoke покрывает 404 и ключевые страницы", () => {
  expect(CHECKS.find((c) => c.path === "/no-such-page")?.status).toBe(404);
  expect(CHECKS.map((c) => c.path)).toEqual(expect.arrayContaining(["/", "/checkout", "/sitemap.xml"]));
});
```

- [ ] **Step 4: Прогнать `npm test`** — Expected: 1 passed. Прогнать smoke против текущей сборки (`npm run build && npm start`, затем `npm run smoke`) — Expected: все `OK`. Это фиксирует, что скрипт верен до переноса.

- [ ] **Step 5: Перенести файлы в `src/app/(site)/`** через `git mv`. `robots.ts` и `sitemap.ts` остаются в `src/app/`. Пути импортов через `@/` не меняются; относительные импорты внутри `app/` (если есть) поправить.

- [ ] **Step 6: Проверить 404.** `npm run build && npm start && npm run smoke`. Если `/no-such-page` не проходит (при нескольких root layout Next может не применять `(site)/not-found.tsx` к несовпавшим URL) — добавить `src/app/global-not-found.tsx` по документации Next 16 (свои `<html>`/`<body>`, шрифты и `globals.css` как в `(site)/layout.tsx`, тот же контент, что в `not-found.tsx`, включая шапку и подвал) и, если документация требует, флаг в `next.config.ts`. Expected: все `OK`.

- [ ] **Step 7: Сравнить со скриншотами Step 1** — те же страницы и ширины. Expected: визуально идентично.

- [ ] **Step 8: `npm run lint`** — Expected: без ошибок.

- [ ] **Step 9: Commit**

```bash
git add -A src/app scripts vitest.config.ts tests package.json package-lock.json
git commit -m "Сайт у route group (site), smoke-перевірка сторінок, Vitest"
```

---

### Task 2: Payload, Postgres, коллекции `users` и `media`, роли

**Files:**
- Create: `src/payload.config.ts`, `src/payload/access.ts`, `src/payload/collections/Users.ts`, `src/payload/collections/Media.ts`, `src/app/(payload)/**` (из шаблона), `docker-compose.dev.yml`, `tests/unit/access.test.ts`, `tests/unit/users.test.ts`
- Modify: `package.json`, `next.config.ts`, `tsconfig.json` (alias `@payload-config`), `.gitignore` (`/media`), `.env.example`

**Interfaces:**
- Consumes: `npm test`, `npm run smoke` из Task 1.
- Produces:
  - `type Role = "admin" | "manager"`; `export const ROLES: Role[]` в `src/payload/access.ts`.
  - `isAdmin: Access`, `isAdminOrManager: Access`, `isAdminFieldLevel: FieldAccess` (все из `payload`), а также `hasRole(user: { roles?: Role[] | null } | null | undefined, role: Role): boolean` — в `src/payload/access.ts`. Используются коллекциями всех следующих этапов.
  - `firstUserRoles(existingUsers: number, roles: Role[] | undefined): Role[]` в `src/payload/access.ts`: если пользователей ещё нет — `["admin"]`, иначе `roles` (или `["manager"]`, если пусто). Вызывается в хуке `beforeChange` коллекции `users` при `operation === "create"` с `await req.payload.count({ collection: "users" })`.
  - Коллекция `users` (slug `users`, `auth: true`), поле `roles: Role[]`, `saveToJWT: true`, по умолчанию `["manager"]`.
  - Коллекция `media` (slug `media`, upload в `process.env.MEDIA_DIR ?? "media"`), обязательное поле `alt: string`.
  - `getPayload({ config })` через `import config from "@payload-config"` — способ доступа к данным для серверных компонентов в следующих этапах.

- [ ] **Step 1: Локальный Postgres.** `docker-compose.dev.yml`: сервис `postgres:17`, порт `5432`, БД/пользователь/пароль `irpin`/`irpin`/`irpin`, именованный volume. `docker compose -f docker-compose.dev.yml up -d`. В `.env.local` (не коммитится): `DATABASE_URL=postgres://irpin:irpin@localhost:5432/irpin`, `PAYLOAD_SECRET=<случайные 32+ байта>`, `MEDIA_DIR=media`.

- [ ] **Step 2: Написать падающие тесты доступа**

```ts
// tests/unit/access.test.ts
import { firstUserRoles, hasRole, isAdmin, isAdminOrManager, isAdminFieldLevel } from "@/payload/access";
const admin = { roles: ["admin"] }, manager = { roles: ["manager"] };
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
test("первый пользователь — админ", () => {
  expect(firstUserRoles(0, undefined)).toEqual(["admin"]);
  expect(firstUserRoles(0, ["manager"])).toEqual(["admin"]);
  expect(firstUserRoles(1, undefined)).toEqual(["manager"]);
  expect(firstUserRoles(3, ["admin"])).toEqual(["admin"]);
});
test("роли меняет только админ", () => {
  expect(isAdminFieldLevel(req(admin))).toBe(true);
  expect(isAdminFieldLevel(req(manager))).toBe(false);
});
```

```ts
// tests/unit/users.test.ts
import { Users } from "@/payload/collections/Users";
test("users: роли, доступ, JWT", () => {
  const roles = Users.fields.find((f) => "name" in f && f.name === "roles") as any;
  expect(roles.defaultValue).toEqual(["manager"]);
  expect(roles.saveToJWT).toBe(true);
  expect(roles.access.update({ req: { user: { roles: ["manager"] } } })).toBe(false);
  expect(roles.access.create({ req: { user: { roles: ["manager"] } } })).toBe(false);
  expect(Users.access?.delete?.({ req: { user: { roles: ["manager"] } } } as never)).toBe(false);
});
```

- [ ] **Step 3: `npm test`** — Expected: FAIL, модули не найдены.

- [ ] **Step 4: Установить зависимости**

```bash
npm i react@19.3.1 react-dom@19.3.1 payload@3.97.0 @payloadcms/next@3.97.0 @payloadcms/db-postgres@3.97.0 @payloadcms/richtext-lexical@3.97.0 @payloadcms/translations@3.97.0 sharp graphql@^16.8.1 --save-exact
```

- [ ] **Step 5: Реализовать доступ, коллекции и конфиг**
  - `src/payload/access.ts`: `ROLES`, `hasRole`, `isAdmin`, `isAdminOrManager`, `isAdminFieldLevel`, `firstUserRoles` с сигнатурами из Interfaces.
  - `Users.ts`: `auth: true`, `admin.useAsTitle: "email"`, украинские `labels` (`Користувач`/`Користувачі`). Поле `name` (text) и `roles` (select, `hasMany`, options `admin` → «Адміністратор», `manager` → «Менеджер», `defaultValue: ["manager"]`, `required`, `saveToJWT`, `access: { create: isAdminFieldLevel, update: isAdminFieldLevel }`). Доступ коллекции: `read` — админ всех, менеджер только себя (`{ id: { equals: user.id } }`); `create`/`delete` — `isAdmin`; `update` — админ всех, менеджер себя. `admin.hidden` для менеджера: `({ user }) => !hasRole(user, "admin")`. Хук `beforeChange` на создание: `data.roles = firstUserRoles(count, data.roles)`.
  - `Media.ts`: `upload: { staticDir: process.env.MEDIA_DIR ?? "media", imageSizes: [] , mimeTypes: ["image/*"] }`, поле `alt` (text, required, label «Опис зображення (alt)»), `access.read: () => true`, `create/update/delete: isAdminOrManager`, labels `Медіафайл`/`Медіа`.
  - `src/payload.config.ts`: `buildConfig` с `admin.user: "users"`, `collections: [Users, Media]`, `editor: lexicalEditor()`, `db: postgresAdapter({ pool: { connectionString: process.env.DATABASE_URL }, push: process.env.NODE_ENV !== "production", migrationDir: path.resolve(dirname, "migrations") })`, `secret: process.env.PAYLOAD_SECRET`, `sharp`, `i18n` из Global Constraints (`import { uk } from "@payloadcms/translations/languages/uk"`), `typescript.outputFile: path.resolve(dirname, "payload-types.ts")`, `admin.meta.titleSuffix: " — IRPIN BRIDGE"`.
  - `src/app/(payload)/`: скопировать файлы из `templates/blank/src/app/(payload)` репозитория `payloadcms/payload` на теге `v3.97.0` без изменений, кроме импорта конфига `@payload-config`.
  - `next.config.ts`: обернуть экспорт в `withPayload(nextConfig)` из `@payloadcms/next/withPayload`. `tsconfig.json`: `"@payload-config": ["./src/payload.config.ts"]` в `paths`.
  - `package.json` scripts: `"payload": "cross-env NODE_OPTIONS=--no-deprecation payload"`, `"generate:types": "npm run payload generate:types"`, `"generate:importmap": "npm run payload generate:importmap"` (`npm i -D cross-env`).
  - `.gitignore`: `/media`. `.env.example`: `DATABASE_URL=`, `PAYLOAD_SECRET=`, `MEDIA_DIR=` с украинскими комментариями.

- [ ] **Step 6: Запустить и проверить вручную.** `npm run generate:importmap && npm run generate:types && npm run dev`. Открыть `http://localhost:3000/admin`. Expected: интерфейс на украинском, экран создания первого пользователя. Создать первого пользователя (тестовые данные: записать в `.env.local` как комментарий, не в чат), убедиться, что у него роль «Адміністратор», войти, создать менеджера, загрузить фото в «Медіа» с alt, убедиться, что файл появился в `./media` и открывается по `/api/media/file/<имя>`. Войти менеджером: раздела «Користувачі» не видно, поле ролей в своём профиле только для чтения.
  **Если админка падает из-за `cacheComponents`** (ошибки про uncached data / Suspense, зависание): поставить в `next.config.ts` `cacheComponents: false` и убрать `partialPrefetching`, повторить проверку, прогнать smoke. Решение записать в раздел «Отклонения» в конце этого файла — от него зависит кэширование в этапе 2.

- [ ] **Step 7: Проверка повышения роли через API.** Под менеджером (cookie сессии из браузера или `POST /api/users/login`) выполнить `PATCH /api/users/<свой id>` с `{"roles":["admin"]}`. Expected: ответ без ошибки доступа к документу, но `roles` осталось `["manager"]` (`GET /api/users/me`).

- [ ] **Step 8: `npm test`** — Expected: все тесты PASS. **`npm run build && npm start && npm run smoke`** — Expected: все `OK`. `npm run lint` — без ошибок.

- [ ] **Step 9: Commit**

```bash
git add -A src package.json package-lock.json next.config.ts tsconfig.json .gitignore .env.example docker-compose.dev.yml tests
git commit -m "Payload CMS: адмінка /admin українською, користувачі з ролями, медіа"
```

---

### Task 3: Создание первого админа только по секретной ссылке

**Files:**
- Create: `src/server/setupGate.ts`, `src/proxy.ts`, `tests/unit/setupGate.test.ts`
- Modify: `.env.example` (`ADMIN_SETUP_TOKEN=`)

**Interfaces:**
- Consumes: маршруты Payload из Task 2: `/admin/create-first-user`, `/api/users/first-register`.
- Produces: `isSetupRequestAllowed(input: { pathname: string; searchParams: URLSearchParams; cookie: string | undefined; token: string | undefined }): { allow: boolean; setCookie: boolean }` и `const SETUP_COOKIE = "ib_setup"` в `src/server/setupGate.ts`.

Логика: пути, не связанные с первым пользователем → `allow: true`. Для `/admin/create-first-user` и `/api/users/first-register`: если `token` не задан (пустая env) → `allow: false` (в продакшене без токена создать первого пользователя через веб нельзя); если `?setup=` равен токену → `allow: true, setCookie: true`; если cookie равна токену → `allow: true`; иначе `allow: false`. Сравнение строк — через `crypto.timingSafeEqual` по равной длине.

- [ ] **Step 1: Написать падающий тест**

```ts
// tests/unit/setupGate.test.ts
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
])("%s %s cookie=%s", (pathname, searchParams, cookie, token, expected) => {
  expect(isSetupRequestAllowed({ pathname, searchParams, cookie, token })).toEqual(expected);
});
```

- [ ] **Step 2: `npm test`** — Expected: FAIL, модуль не найден.
- [ ] **Step 3: Реализовать `src/server/setupGate.ts`** по описанию выше.
- [ ] **Step 4: Реализовать `src/proxy.ts`** (Next 16 proxy): `matcher: ["/admin/create-first-user", "/api/users/first-register"]`; при `allow: false` → `new NextResponse(null, { status: 404 })`; при `setCookie: true` → `NextResponse.next()` с cookie `ib_setup` (`httpOnly`, `secure` в продакшене, `sameSite: "lax"`, `path: "/"`, `maxAge` 3600).
- [ ] **Step 5: `npm test`** — Expected: PASS.
- [ ] **Step 6: Проверка вживую на пустой БД.** `docker compose -f docker-compose.dev.yml down -v && docker compose -f docker-compose.dev.yml up -d`, в `.env.local` задать `ADMIN_SETUP_TOKEN`, `npm run dev`. Expected: `/admin` редиректит на `/admin/create-first-user` → 404; `curl -X POST localhost:3000/api/users/first-register -H "content-type: application/json" -d '{"email":"a@b.c","password":"x"}'` → 404; `/admin/create-first-user?setup=<токен>` → форма, создание проходит, дальше админка работает без токена.
- [ ] **Step 7: Commit**

```bash
git add src/server/setupGate.ts src/proxy.ts tests/unit/setupGate.test.ts .env.example
git commit -m "Створення першого адміна лише за секретним посиланням"
```

---

### Task 4: Миграции, старт контейнера, сборка без БД, документация

**Files:**
- Create: `src/migrations/<timestamp>_initial.ts` (+ `index.ts`, генерируются Payload)
- Modify: `package.json` (scripts `start`, `migrate`), `README.md`, `.env.example`, `src/payload-types.ts`

**Interfaces:**
- Consumes: конфиг Payload из Task 2 (`push` выключен при `NODE_ENV=production`, `migrationDir`).
- Produces: `npm start` = `npm run migrate && next start`; `npm run migrate` = `npm run payload migrate`. Dokploy (Task 5) использует `npm start` как команду запуска. Каждый следующий этап, меняющий схему, добавляет миграцию через `npm run payload migrate:create <имя>`.

- [ ] **Step 1: Создать начальную миграцию.** На пустой локальной БД (`down -v`/`up -d`) выполнить `npm run payload migrate:create initial`. Expected: файлы в `src/migrations/`.
- [ ] **Step 2: Проверить применение с нуля в production-режиме.** Снова пустая БД; `npm run build`; затем `NODE_ENV=production npm start`. Expected: в логе применена миграция `initial`, сервер слушает 3000, `/admin/create-first-user?setup=<токен>` открывает форму. Повторный `npm start` — миграция не применяется второй раз, старт без ошибок.
- [ ] **Step 3: Проверить сборку без БД.** `docker compose -f docker-compose.dev.yml stop`, затем `DATABASE_URL=postgres://x:x@127.0.0.1:1/none npm run build`. Expected: сборка успешна. Если падает из-за обращения к БД на этапе сборки — найти источник (страница/route, вызывающие Payload при пререндере) и сделать его динамическим; не добавлять заглушки подключения.
- [ ] **Step 4: Обновить `README.md`** (по-украински, в стиле существующего): раздел «Бекенд і адмінка» — локальный запуск (`docker compose -f docker-compose.dev.yml up -d`, `.env.local`, `npm run dev`, `/admin/create-first-user?setup=<ADMIN_SETUP_TOKEN>`), миграции (`migrate:create` при изменении схемы, применяются при `npm start`), таблица новых переменных (`DATABASE_URL`, `PAYLOAD_SECRET`, `MEDIA_DIR`, `ADMIN_SETUP_TOKEN`); раздел «Деплой» заменить на Dokploy (шаги из Task 5). Убрать из «Стан» фразу, что бекенду нет, заменить на текущее состояние. Обновить `.env.example`, у `NEXT_PUBLIC_SITE_URL` пример `https://irpin-bridge.com`.
- [ ] **Step 5: Полный прогон.** `npm test` — PASS; `npm run lint` — без ошибок; `npm run build && npm start && npm run smoke` — все `OK`.
- [ ] **Step 6: Commit**

```bash
git add -A src/migrations src/payload-types.ts package.json README.md .env.example
git commit -m "Міграції Payload під час старту, документація запуску й деплою"
```

---

### Task 5: Деплой в Dokploy (тестовый адрес sslip.io)

Выполняется вместе с пользователем: push и каждое действие в Dokploy — после его явного «да». Ключи и пароли вводит пользователь сам в Environment Dokploy; агент их не видит и не пересылает.

**Files:**
- Modify: `README.md` (уточнения, если по ходу деплоя что-то отличалось)

**Interfaces:**
- Consumes: `npm start` (Task 4), `ADMIN_SETUP_TOKEN` (Task 3), `MEDIA_DIR` (Task 2), `npm run smoke` (Task 1).
- Produces: рабочее тестовое окружение `https://irpin-bridge-ux5cfa-el5vr4-aba332-201-58-242-237.sslip.io/` с базой и админкой — основа для этапов 2–6.

- [ ] **Step 1: Ветка деплоя.** Предложить пользователю: на время разработки переключить приложение в Dokploy на ветку `feature/backend-admin` (Autodeploy остаётся), `main` не трогать до приёмки. С его разрешения — `git push -u origin feature/backend-admin`.
- [ ] **Step 2: Postgres в Dokploy.** В проекте IRPIN BRIDGE создать сервис Database → PostgreSQL 17 (имя `irpin-db`). Внутренний connection string (Internal) — в `DATABASE_URL` приложения. Наружу порт БД не публиковать.
- [ ] **Step 3: Переменные приложения** (вводит пользователь): `DATABASE_URL`, `PAYLOAD_SECRET` (сгенерировать, например `openssl rand -hex 32`), `MEDIA_DIR=/app/media`, `ADMIN_SETUP_TOKEN` (сгенерировать так же), `NIXPACKS_NODE_VERSION=22`, `NEXT_PUBLIC_SITE_URL=https://irpin-bridge-ux5cfa-el5vr4-aba332-201-58-242-237.sslip.io`. Start command — `npm start` (если Nixpacks не подхватывает из package.json).
- [ ] **Step 4: Том для медиа.** Application → Advanced → Mounts: Volume, mount path `/app/media`.
- [ ] **Step 5: Деплой и первый админ.** Запустить деплой. Expected: в логах применена миграция `initial`, `Ready`. `BASE_URL=https://irpin-bridge-…sslip.io npm run smoke` — все `OK`. Пользователь открывает `/admin/create-first-user?setup=<токен>` и создаёт админа для клиентки/себя.
- [ ] **Step 6: Медиа переживает редеплой.** Загрузить фото в «Медіа», сделать Redeploy. Expected: фото открывается по той же ссылке.
- [ ] **Step 7: Бэкапы.** Если у клиентки уже есть S3-хранилище (R2/Backblaze) — в Dokploy добавить Destination и расписание бэкапа `irpin-db` (ежедневно, хранить 14). Если нет — записать в «Отклонения» как открытый пункт до запуска в продакшен; этап не блокирует.
- [ ] **Step 8: Commit** (если README уточнялся)

```bash
git add README.md
git commit -m "Деплой у Dokploy: уточнення інструкції"
```

---

## Отклонения

- **`cacheComponents`** оставлен включённым: продакшен-сборка проходит, админка в продакшене работает без ошибок. В `next dev` Next показывает предупреждения про `new Date()` и `generateMetadata` в `/admin` — это проверки dev-режима, на работу не влияют.
- **`package.json` → `"type": "module"`**, как в шаблоне Payload: без этого CLI Payload на Node 24 падает при загрузке конфига.
- **404 для неизвестных адресов** — `src/app/global-not-found.tsx` + `experimental.globalNotFound`; каркас страницы вынесен в `src/components/layout/SiteShell.tsx`.
- `@types/node` поднят до ^22 (требование Vitest 5).
