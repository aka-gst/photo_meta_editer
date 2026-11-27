// Общий модуль «НА САЙТ» (п.38а): копия в vendor/ побайтно равна тегу v1.1.0 по его манифесту; сборка встраивает его в каждый вход.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
const dir = new URL("../src/standalone/vendor/site-shell@v1.1.0/", import.meta.url);
test("vendor site-shell совпадает с манифестом тега", async () => {
  const man = JSON.parse(await readFile(new URL("MANIFEST.json", dir), "utf8"));
  assert.equal(man.version, "1.1.0");
  for (const [f, sha] of Object.entries(man.files)) {
    const got = createHash("sha256").update(await readFile(new URL(f, dir))).digest("hex");
    assert.equal(got, sha, f);
  }
});
test("каждый вход несёт SiteShell и кнопку на сайт", async () => {
  for (const f of ["PhotoDate.html", "start.html", "public/PhotoDate.html"]) {
    const html = await readFile(new URL(`../${f}`, import.meta.url), "utf8");
    assert.match(html, /window\.SiteShell=\{createPulse,attachExit/, f);
    assert.match(html, /attachExit\(home,\{started:\(\)=>P\.length>0/, f);
    assert.match(html, /class="home-link" href="https:\/\/aka-gst\.ru\/"/, f);
  }
});
