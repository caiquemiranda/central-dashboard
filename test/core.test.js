import test from "node:test";
import assert from "node:assert/strict";
import { initial, valid } from "../model.js";
import { channelVideos, feed, parseVideos, recentVideos } from "../sources.js";
test("aceita preferências iniciais e tarefas com lista", () => {
  assert.ok(valid(initial));
  const task = {
    title: "Estudar",
    done: false,
    list: "Estudos",
    date: "2027-02-01",
  };
  assert.ok(valid({ ...initial, tasks: [task] }));
  assert.ok(!valid({ ...initial, tasks: [{ ...task, list: "Outra" }] }));
});
test("recusa scripts e identificadores inválidos", () => {
  for (const change of [
    { ai: [{ name: "Teste", url: "javascript:alert(1)" }] },
    { channels: ["@a/../../"] },
    { stocks: ["A?B"] },
    { profiles: ["a/b"] },
    { lists: [] },
  ])
    assert.ok(!valid({ ...initial, ...change }));
});
test("X não faz consultas sem configuração", async () =>
  assert.deepEqual(await feed("posts", initial, ""), { enabled: false }));
import { videos } from "../public/widgets.js";
test("usa o instante de publicação e ignora data desconhecida", () => {
  const entry = "<yt:videoId>12345678901</yt:videoId><title>Aula</title>";
  const items = parseVideos(
    "<feed><entry>" +
      entry +
      "<published>2026-01-10T10:00:00-03:00</published></entry><entry>" +
      entry +
      "</entry></feed>",
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].published, Date.parse("2026-01-10T13:00:00Z"));
});
test("limita vídeos a 15 dias mesmo no cache e na lista expandida", () => {
  const now = Date.now(),
    start = now - 15 * 86400000;
  const rows = [start, start - 1, now, now + 1, NaN].map((published, i) => ({
    published,
    title: "Aula" + i,
  }));
  assert.deepEqual(recentVideos(rows, now), [rows[2], rows[0]]);
  assert.deepEqual(recentVideos(rows, now + 2), [rows[3], rows[2]]);
  const html = videos([{ items: rows }], true, now);
  assert.match(html, /Aula0/);
  assert.doesNotMatch(html, /Aula[134]/);
  assert.match(videos([{ items: [] }], false), /Nenhum vídeo recente/);
});
test("uma falha do YouTube conserva somente os vídeos ainda válidos", async (t) => {
  const now = Date.now();
  const record = {
    channel_id: "UC" + "a".repeat(22),
    updated: now - 901000,
    resolved: now,
    items: JSON.stringify([
      { title: "Atual", published: now - 5000 },
      { title: "Antigo", published: now - 16 * 86400000 },
    ]),
  };
  const db = {
    prepare: () => ({ bind: () => ({ first: async () => record }) }),
  };
  const requests = t.mock.method(globalThis, "fetch", async () => {
    throw Error("offline");
  });
  const result = await channelVideos("@canal", db, now);
  assert.equal(result.stale, true);
  assert.deepEqual(
    result.items.map((i) => i.title),
    ["Atual"],
  );
  assert.equal(requests.mock.callCount(), 1);
  record.updated = now;
  assert.equal((await channelVideos("@canal", db, now)).items.length, 1);
  assert.equal(requests.mock.callCount(), 1);
});
