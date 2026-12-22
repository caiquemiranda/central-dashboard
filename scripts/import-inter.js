import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  copyFileSync,
} from "node:fs";
import { valid } from "../model.js";

const [file, mode] = process.argv.slice(2);
if (!file || !["preview", "local", "cloud"].includes(mode))
  throw Error("Informe o CSV e preview, local ou cloud");
const [header, ...lines] = readFileSync(file, "utf8")
  .replace(/^\uFEFF/, "")
  .trim()
  .split(/\r?\n/)
  .map((l) => l.split(";"));
const number = (s) => Number(s.replaceAll(".", "").replace(",", "."));
const cents = (s) => Math.round(number(s) * 100);
const date = (s) =>
  s
    .match(/\d{2}\/\d{2}\/\d{4}/)[0]
    .split("/")
    .reverse()
    .join("-");
const total = lines.find((r) => r[0] === "Resumo" && r[1] === "Total");
if (
  !total ||
  header[2] !== "Ativo" ||
  !header[4].startsWith("Quantidade") ||
  !header[6].startsWith("Custo")
)
  throw Error("Formato inesperado");
const positions = lines
  .filter((r) => r[0] === "Ativo")
  .map((r) => ({
    symbol: r[2] + (r[1] === "Cripto" ? "-USD" : ".SA"),
    quantity: number(r[4]),
    cost: cents(r[6]),
    category: r[3],
  }));
const cost = positions.reduce((sum, p) => sum + p.cost, 0);
if (cost !== cents(total[6])) throw Error("Custo inconsistente");
const portfolio = {
  positions,
  averages: Object.fromEntries(
    lines
      .filter((r) => r[0] === "Ativo")
      .map((r, i) => [positions[i].symbol, number(r[5])]),
  ),
  asOf: date(header[4]),
  reference: { date: date(header[8]), cents: cents(total[8]) },
};
const path = "data/dashboard.json";
const cloud = mode === "cloud";
const { DASH_PASSWORD, DASH_ORIGIN } = process.env;
if (cloud && (!DASH_PASSWORD || !DASH_ORIGIN?.startsWith("https://")))
  throw Error("Defina a URL HTTPS e a senha");
const url = DASH_ORIGIN + "/api/state";
const headers = {
  Authorization:
    "Basic " + Buffer.from("central:" + DASH_PASSWORD).toString("base64"),
  "Content-Type": "application/json",
  "X-Central": "1",
};
async function request(method, body) {
  const r = await fetch(url, { method, body, headers, redirect: "error" });
  if (!r.ok) throw Error("HTTP " + r.status);
  return r.json();
}
const db = cloud
  ? await request("GET")
  : existsSync(path)
    ? JSON.parse(readFileSync(path, "utf8"))
    : null;
if (!db) throw Error("Salve as preferências no painel antes de importar");
db.state.portfolio = portfolio;
db.state.stocks = positions.map((p) => p.symbol);
if (!valid(db.state)) throw Error("Posições inválidas");
if (cloud) {
  const saved = await request("PUT", JSON.stringify(db));
  if (JSON.stringify(saved.state.portfolio) !== JSON.stringify(portfolio))
    throw Error("Erro ao salvar");
} else if (mode === "local") {
  db.revision++;
  copyFileSync(path, path + ".bak");
  writeFileSync(path + ".tmp", JSON.stringify(db), { mode: 0o600 });
  renameSync(path + ".tmp", path);
}
console.log(mode, positions.length, "posições. Custo em centavos", cost);
