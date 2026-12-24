# IRPIN BRIDGE — сайт та інтернет-магазин

Сайт креативної студії IRPIN BRIDGE (соціальне підприємство БФ «Єдність світу», Ірпінь): магазин мерчу, кастомізація одягу, бізнес-мерч, послуги друку й вишивки, арт-мерч, сторінки про студію.

**Стан:** йде підключення бекенду. Уже є адмінка Payload CMS (`/admin`) з користувачами, ролями й медіа. Товари, замовлення й заявки поки працюють на демо-даних у браузері (localStorage), оплата й Нова пошта змодельовані — їх переносимо в бекенд поетапно (див. `docs/superpowers/specs/2026-12-23-backend-admin-design.md`).

## Стек

Next.js 16 (App Router), React 19, TypeScript, CSS Modules. Без сторонніх UI-бібліотек.

Адмінка й дані: Payload CMS 3 у тому ж Next.js-застосунку, Postgres. Тести: Vitest.

## Запуск

```bash
npm install
docker compose -f docker-compose.dev.yml up -d   # локальний Postgres
cp .env.example .env.local                        # і заповнити (див. нижче)
npm run dev      # http://localhost:3000, адмінка — /admin
npm run build    # продакшн-збірка (база під час збірки не потрібна)
npm start        # застосувати міграції й запустити збірку
npm test         # юніт-тести
npm run lint
BASE_URL=http://localhost:3000 npm run smoke   # перевірка ключових сторінок працюючого сайту
```

### Перший адміністратор

Створення першого користувача відкривається лише за секретним посиланням: `/admin/create-first-user?setup=<ADMIN_SETUP_TOKEN>`. Перший користувач автоматично отримує роль «Адміністратор»; далі нових користувачів додає адміністратор у розділі «Користувачі». Ролі: **адміністратор** — усе; **менеджер** — контент, товари, замовлення й заявки, без користувачів і налаштувань.

### Міграції

У `npm run dev` Payload сам підганяє схему бази під код. У продакшені схема змінюється лише міграціями:

1. Змінили колекції чи поля → `npm run payload migrate:create <назва>` (на базі без dev-змін, напр. свіжій із `docker compose … down -v && … up -d`).
2. Закомітили файли з `src/migrations/`.
3. `npm start` застосовує нові міграції перед запуском сайту.

Після `npm run dev` перевіряйте `npm start` на свіжій базі: якщо в базу вже писав dev-режим, `payload migrate` питає підтвердження.

## Змінні оточення

Скопіюйте `.env.example` у `.env.local` (або задайте в налаштуваннях хостингу):

| Змінна | Призначення |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Адреса сайту для sitemap, canonical, schema.org |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4 (вантажиться лише після згоди на cookies) |
| `NEXT_PUBLIC_META_PIXEL_ID` | Meta Pixel (вантажиться лише після згоди на cookies) |
| `DATABASE_URL` | Postgres для Payload. Локально: `postgres://irpin:irpin@localhost:5432/irpin` |
| `PAYLOAD_SECRET` | Секрет Payload (сесії) — `openssl rand -hex 32` |
| `MEDIA_DIR` | Каталог завантажених фото. Локально `media`, у Dokploy `/app/media` (постійний том) |
| `ADMIN_SETUP_TOKEN` | Токен посилання для створення першого адміністратора — `openssl rand -hex 16` |

`NEXT_PUBLIC_*` необовʼязкові: без них аналітика просто вимкнена. `DATABASE_URL`, `PAYLOAD_SECRET`, `MEDIA_DIR` потрібні для роботи адмінки; `ADMIN_SETUP_TOKEN` — лише поки не створено першого адміністратора.

## Деплой

VPS із Dokploy, автодеплой гілки `main` з GitHub, збірка Nixpacks.

1. **База:** у проєкті Dokploy — Database → PostgreSQL 17. Внутрішній connection string (Internal) — у `DATABASE_URL` застосунку. Порт бази назовні не відкривати.
2. **Змінні застосунку (Environment):** `DATABASE_URL`, `PAYLOAD_SECRET`, `MEDIA_DIR=/app/media`, `ADMIN_SETUP_TOKEN`, `NIXPACKS_NODE_VERSION=22`, `NEXT_PUBLIC_SITE_URL` (адреса сайту без `/` у кінці). Ключі вносяться лише тут, не пересилаються в месенджерах.
3. **Постійний том:** Advanced → Mounts → Volume з mount path `/app/media` — інакше завантажені фото зникнуть після наступного деплою.
4. **Команда запуску** — `npm start` (застосовує міграції, потім запускає сайт).
5. **Перший адміністратор:** після деплою відкрити `https://<домен>/admin/create-first-user?setup=<ADMIN_SETUP_TOKEN>`.
6. **Бекапи:** Database → Backups — щоденний бекап у S3-сумісне сховище (Cloudflare R2 / Backblaze B2).
7. **Домен:** Domains → домен, порт контейнера `3000`, HTTPS (Let's Encrypt).

## Структура

```
src/app/(site)    сторінки сайту (маршрути)
src/app/(payload) адмінка й API Payload
src/payload       колекції й права доступу адмінки
src/migrations    міграції бази
src/server        серверні модулі
src/components  компоненти за розділами
src/data        демо-дані: товари, колекції, митці, послуги, юр. документи
src/lib         кошик, заявки, згода на cookies, аналітика
src/styles      дизайн-токени й теми
public          логотипи й фото-заглушки
```

Сторінка `/styleguide` — дизайн-система (кольори, типографіка, компоненти), закрита від індексації.
