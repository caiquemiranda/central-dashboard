import test from "node:test";
import assert from "node:assert/strict";
import { initial, valid } from "../model.js";
import { feed, parseVideos } from "../sources.js";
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
test("extrai vídeos apenas da aba selecionada", () => {
  const content = {
    videoRenderer: {
      videoId: "12345678901",
      title: { runs: [{ text: "Aula" }] },
    },
  };
  const tabRenderer = {
    selected: true,
    content: {
      richGridRenderer: { contents: [{ richItemRenderer: { content } }] },
    },
  };
  const data = {
    contents: { twoColumnBrowseResultsRenderer: { tabs: [{ tabRenderer }] } },
  };
  assert.equal(
    parseVideos("var ytInitialData = " + JSON.stringify(data) + ";</script>")[0]
      .title,
    "Aula",
  );
});
