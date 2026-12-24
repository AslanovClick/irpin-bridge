import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
  scripts: Record<string, string>;
  devDependencies: Record<string, string>;
};

/** Розгортає `npm run x` у командах скрипту, повертає всі слова ланцюжка */
function chain(name: string, seen = new Set<string>()): string[] {
  if (seen.has(name)) return [];
  seen.add(name);
  const words = pkg.scripts[name].split(/\s+|&&/).filter(Boolean);
  const out = [...words];
  words.forEach((w, i) => {
    if (w === "run" && words[i - 1] === "npm" && pkg.scripts[words[i + 1]]) out.push(...chain(words[i + 1], seen));
  });
  return out;
}

test("npm start не залежить від devDependencies (у контейнері їх може не бути)", () => {
  const dev = Object.keys(pkg.devDependencies);
  expect(chain("start").filter((w) => dev.includes(w))).toEqual([]);
});
