/*
 * Smoke-перевірка сайту по HTTP: статус і фрагмент серверного HTML для ключових сторінок.
 * Запуск: BASE_URL=http://localhost:3000 npm run smoke
 */
import { pathToFileURL } from "node:url";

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
  // Адмінка й захист створення першого адміністратора (без токена — 404, регістр шляху не важливий)
  { path: "/admin/login", status: 200, text: "<html" },
  { path: "/api/users/me", status: 200, text: '"user"' },
  { path: "/admin/create-first-user", status: 404, text: "" },
  { method: "POST", path: "/api/users/first-register", status: 404, text: "" },
  { method: "POST", path: "/api/users/First-Register", status: 404, text: "" },
];

async function run(base) {
  const failed = [];
  for (const c of CHECKS) {
    let status = 0;
    let ok = false;
    try {
      const res = await fetch(base + c.path, {
        method: c.method ?? "GET",
        redirect: "manual",
        ...(c.method === "POST" ? { headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "smoke@irpin.test", password: "smoke-check-0" }) } : {}),
      });
      status = res.status;
      ok = status === c.status && (await res.text()).includes(c.text);
    } catch (e) {
      status = `error: ${e.message}`;
    }
    console.log(`${ok ? "OK  " : "FAIL"} ${c.method ?? "GET"} ${c.path} (${status}, очікується ${c.status} і «${c.text}»)`);
    if (!ok) failed.push(c.path);
  }
  if (failed.length) {
    console.error(`\nНе пройшли: ${failed.join(", ")}`);
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  run((process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, ""));
}
