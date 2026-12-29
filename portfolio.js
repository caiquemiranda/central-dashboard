import { feed } from "./sources.js";

const dayLength = 86400000;
const dayKey = (ms) => new Date(ms - 3 * 3600000).toISOString().slice(0, 10);
export function due(last, now) {
  if (!last) return true;
  const day = dayKey(now);
  return day > last.day && now >= Date.parse(day + "T22:00:00Z");
}

export function validPortfolio(p) {
  if (
    !p ||
    !Array.isArray(p.positions) ||
    !p.positions.length ||
    p.positions.length > 30
  )
    return false;
  if (
    p.averages &&
    !Object.entries(p.averages).every(
      ([symbol, average]) =>
        p.positions.some((r) => r?.symbol === symbol) &&
        Number.isFinite(average) &&
        average > 0,
    )
  )
    return false;
  if (
    p.asOf !== undefined &&
    (typeof p.asOf !== "string" || !/^\d{4}-\d\d-\d\d$/.test(p.asOf))
  )
    return false;
  if (
    p.reference &&
    (!Number.isSafeInteger(p.reference.cents) ||
      typeof p.reference.date !== "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(p.reference.date))
  )
    return false;
  return (
    new Set(p.positions.map((r) => r?.symbol)).size === p.positions.length &&
    p.positions.every(
      (r) =>
        r &&
        typeof r.symbol === "string" &&
        /^[A-Z0-9]{1,15}(\.SA|-USD)$/.test(r.symbol) &&
        Number.isFinite(r.quantity) &&
        r.quantity > 0 &&
        r.quantity <= 1e10 &&
        Number.isSafeInteger(r.cost) &&
        r.cost > 0 &&
        r.cost < 1e14 &&
        typeof r.category === "string" &&
        r.category.trim() &&
        r.category.length <= 30,
    )
  );
}

export function summarize(positions, quotes, now, previous) {
  const bySymbol = new Map(quotes.map((q) => [q.symbol, q]));
  const fx = bySymbol.get("BRL=X");
  let cost = 0,
    total = 0;
  const rows = positions
    .map((p) => {
      const q = bySymbol.get(p.symbol);
      const usd = p.symbol.endsWith("-USD");
      if (
        !q ||
        q.currency !== (usd ? "USD" : "BRL") ||
        (usd && fx?.currency !== "BRL")
      )
        throw Error("Moeda indisponível");
      const price = q.price * (usd ? fx.price : 1);
      const time = usd ? Math.min(q.time, fx.time) : q.time;
      const value = Math.round(p.quantity * price * 100);
      if (
        !Number.isFinite(time) ||
        !Number.isSafeInteger(value) ||
        !Number.isFinite(price) ||
        price <= 0
      )
        throw Error("Cotação incompleta");
      total += value;
      cost += p.cost;
      return { ...p, price, time, value, gain: value - p.cost };
    })
    .sort((a, b) => b.value - a.value);
  if (!total || !Number.isSafeInteger(total)) throw Error("Valor inválido");
  const groups = new Map();
  for (const r of rows)
    groups.set(r.category, (groups.get(r.category) || 0) + r.value);
  const allocation = Array.from(groups, ([category, value]) => ({
    category,
    value,
    weight: value / total,
  })).sort((a, b) => b.value - a.value);
  const day = dayKey(now);
  const comparable =
    previous?.day === dayKey(now - dayLength) &&
    JSON.stringify(previous.positions) === JSON.stringify(positions);
  return {
    day,
    calculatedAt: now,
    positions,
    rows,
    total,
    cost,
    gain: total - cost,
    rate: (total - cost) / cost,
    allocation,
    delta: comparable ? total - previous.total : null,
  };
}

export async function calculate(positions, previous, now = Date.now()) {
  const stocks = positions.map((p) => p.symbol);
  if (stocks.some((x) => x.endsWith("-USD"))) stocks.push("BRL=X");
  const quotes = [];
  for (let i = 0; i < stocks.length; i += 4) {
    quotes.push(
      ...(await feed("stocks", { stocks: stocks.slice(i, i + 4) }, "")),
    );
  }
  return summarize(positions, quotes, now, previous);
}

// The date is unique across all devices. A lease prevents concurrent updates.
export async function daily(db, portfolio, now = Date.now()) {
  const last = await db
    .prepare(
      "SELECT snapshot FROM portfolio_days WHERE snapshot IS NOT NULL ORDER BY day DESC LIMIT 1",
    )
    .first();
  const previous = last ? JSON.parse(last.snapshot) : null;
  if (!due(previous, now)) return previous;
  const day = dayKey(now);
  const lease = await db
    .prepare(
      "INSERT INTO portfolio_days(day,started) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET started=excluded.started WHERE snapshot IS NULL AND started < excluded.started-90000",
    )
    .bind(day, now)
    .run();
  if (!lease.meta.changes) return previous;
  try {
    const summary = await calculate(portfolio.positions, previous, now);
    await db
      .prepare("UPDATE portfolio_days SET snapshot=? WHERE day=? AND started=?")
      .bind(JSON.stringify(summary), day, now)
      .run();
    return summary;
  } catch {
    console.error(
      "Falha na atualização da carteira. Mantido o último resumo completo.",
    );
    return previous;
  }
}
