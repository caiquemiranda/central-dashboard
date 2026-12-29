import test from "node:test";
import assert from "node:assert/strict";
import { due, summarize, validPortfolio } from "../portfolio.js";
const positions = [
  { symbol: "ABC3.SA", quantity: 2, cost: 2000, category: "Ação" },
  { symbol: "XYZ-USD", quantity: 0.2, cost: 500, category: "Cripto" },
];
const quotes = [
  { symbol: "ABC3.SA", price: 11, time: 1, currency: "BRL" },
  { symbol: "XYZ-USD", price: 3, time: 1, currency: "USD" },
  { symbol: "BRL=X", price: 5, time: 1, currency: "BRL" },
];
const now = Date.parse("2026-04-04T22:00:00Z");
test("avalia frações em reais e compara apenas posições equivalentes", () => {
  const d = summarize(positions, quotes, now);
  assert.equal(d.total, 2500);
  assert.equal(d.cost, 2500);
  assert.equal(d.rows[1].gain, -200);
  assert.equal(d.delta, null);
  assert.equal(d.allocation[0].weight, 0.88);
  assert.equal(summarize(positions, quotes, now + 86400000, d).delta, 0);
  assert.equal(summarize(positions, quotes, now + 2 * 86400000, d).delta, null);
  assert.equal(
    summarize(positions.slice(0, 1), quotes, now + 86400000, d).delta,
    null,
  );
});
test("bloqueia soma parcial, posições inválidas e duplicatas", () => {
  assert.throws(() => summarize(positions, quotes.slice(0, 2), now));
  assert.throws(() => summarize(positions, quotes.slice(1), now));
  assert.ok(validPortfolio({ positions }));
  assert.ok(!validPortfolio({ positions: [...positions, ...positions] }));
  assert.ok(!validPortfolio({ positions: [{ ...positions[0], quantity: 0 }] }));
});
test("faz a primeira leitura e espera até 19h de Brasília do dia seguinte", () => {
  assert.ok(due(null, now));
  const d = { day: "2026-04-04" };
  assert.equal(due(d, now), false);
  assert.equal(due(d, now + 86400000 - 1), false);
  assert.equal(due(d, now + 86400000), true);
});
import { market } from "../public/widgets.js";
test("olho fechado mostra cotações e variação sobre o preço médio sem expor posições", () => {
  const daily = summarize(positions, quotes, now);
  const html = market({ daily }, { positions }, true);
  assert.match(html, /ABC3/);
  assert.match(html, /XYZ/);
  assert.match(html, /11,00/);
  assert.match(html, /positive">\+10,00%/);
  assert.match(html, /negative">-40,00%/);
  assert.match(html, /amount-change">\+R\$\s1,00/);
  assert.match(html, /amount-change">-R\$\s10,00/);
  const averaged = market(
    { daily },
    { positions, averages: { "ABC3.SA": 11 } },
    true,
  );
  assert.match(averaged, /neutral">0,00%/);
  assert.match(html, /15,00/);
  assert.doesNotMatch(html, /25,00|Custo|Patrimônio|×|Cripto|Ação/);
});
