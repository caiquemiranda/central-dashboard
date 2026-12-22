import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
const url = "http://127.0.0.1:33279/";
const server = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: "33279",
    DASH_PASSWORD: "",
    DATA_DIR: mkdtempSync(join(tmpdir(), "central-")),
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Porta ocupada");
    }),
  ]);
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
  });
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/{videos,posts,stocks}", (route) =>
    route.fulfill({
      json: route.request().url().endsWith("posts") ? { enabled: false } : [],
    }),
  );
  let failing = true;
  await p.route("**/api/videos?*", (route) => {
    const channel = new URL(route.request().url()).searchParams.get("channel");
    if (failing && channel === "@CursoemVideo")
      return route.fulfill({ status: 503 });
    return route.fulfill({
      json: [
        {
          channel,
          items: [
            {
              id: "12345678901",
              author: channel,
              title: "Aula",
              published: Date.now() - 1000,
            },
          ],
        },
      ],
    });
  });
  await p.route("https://**", (route) => route.abort());
  await p.goto(url);
  await p.waitForSelector("#videos .video:nth-of-type(2)");
  await p.waitForSelector("#videos [data-refresh]");
  assert.equal(await p.locator("#videos .video").count(), 2);
  failing = false;
  await p.click("#videos [data-refresh]");
  await p.waitForSelector("#videos .video:nth-of-type(3)");
  assert.equal(await p.locator("#videos [data-refresh]").count(), 0);
  for (const width of [1366, 390, 320]) {
    await p.setViewportSize({ width, height: 844 });
    await p.waitForSelector(".add");
    const study = await p.locator("#study").boundingBox();
    const quick = await p.locator("#quick").boundingBox();
    const hero = await p.locator(".hero").boundingBox();
    assert.ok(study.y >= hero.y + hero.height);
    assert.ok(study.y + study.height <= quick.y);
    assert.equal(study.width, hero.width);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  }
  await p.click("#arrange");
  const drag = async (from, to, offset = 4) => {
    const a = await p.locator(from).boundingBox(),
      b = await p.locator(to).boundingBox();
    await p.mouse.move(a.x + 20, a.y + 15);
    await p.mouse.down();
    await p.mouse.move(b.x + 20, b.y + offset, { steps: 10 });
    await p.mouse.up();
  };
  await drag('[data-card="tasks"]', '[data-card="study"]');
  await p.click("#save-layout");
  await p.waitForSelector("#organizer", { state: "hidden" });
  await p.reload();
  await p.waitForSelector(".add");
  assert.equal(
    await p.locator("#board > section").first().getAttribute("id"),
    "tasks",
  );
  await p.setViewportSize({ width: 1366, height: 900 });
  await p.click("#arrange");
  await drag('[data-card="tasks"]', '[data-card="quick"]');
  await p.click("#save-layout");
  await p.waitForSelector("#organizer", { state: "hidden" });
  await p.reload();
  await p.waitForSelector(".add");
  assert.equal(
    await p
      .locator("#board > div:nth-child(2) > section")
      .first()
      .getAttribute("id"),
    "tasks",
  );
  await p.click("#arrange");
  await p.click("#restore-layout");
  await p.click("#save-layout");
  await p.waitForSelector("#organizer", { state: "hidden" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click(".add");
  await p.fill("[name=title]", "Atividade");
  await p.selectOption("[name=list]", "Estudos");
  await p.click(".primary");
  await p.check(".task input");
  await p.waitForSelector(".done");
  await p.reload();
  await p.click(".done button");
  await p.fill("[name=title]", "Revisar");
  await p.click(".primary");
  await p.getByText("Revisar").click();
  p.once("dialog", (d) => d.accept());
  await p.click("#delete");
  await p.waitForSelector(".tasks p");
  await p.click("[data-edit=ai]");
  await p.click("#muse");
  await p.locator("[name=url]").last().fill("https://example.org");
  await p.click(".primary");
  await p.waitForSelector('#ai a[href="https://example.org"]');
  await p.selectOption("#ask select", "2");
  assert.match(await p.textContent("#ask small"), /copiada/);
  await p.fill("#ask input", "Pergunta de teste");
  await p.click('[href="#estudos"]');
  await p.waitForSelector("#study");
  assert.equal(await p.inputValue("#ask input"), "Pergunta de teste");
  assert.equal(await p.inputValue("#ask select"), "2");
  const initial = await (await p.request.get(url + "api/state")).json();
  const write = () =>
    p.request.put(url + "api/state", {
      data: initial,
      headers: { "X-Central": "1" },
    });
  assert.equal((await write()).status(), 200);
  assert.equal((await write()).status(), 409);
  assert.deepEqual(errors, []);
  console.log("Fluxos de interface verificados.");
} finally {
  await browser?.close();
  server.kill();
}
