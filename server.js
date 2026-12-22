import { calculate, due } from "./portfolio.js";
import { createServer } from "node:http";
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
} from "node:fs";
import { extname, join } from "node:path";
import { timingSafeEqual, createHash } from "node:crypto";
import { initial, valid } from "./model.js";
import { feed } from "./sources.js";

const {
  PORT = 3270,
  HOST = "127.0.0.1",
  DATA_DIR = "data",
  DASH_PASSWORD = "",
} = process.env;
if (HOST !== "127.0.0.1" && DASH_PASSWORD.length < 16)
  throw Error("Defina DASH_PASSWORD com pelo menos 16 caracteres.");
mkdirSync(DATA_DIR, { recursive: true });
const path = join(DATA_DIR, "dashboard.json");
let db = existsSync(path)
  ? JSON.parse(readFileSync(path, "utf8"))
  : { revision: 0, state: initial };
if (!valid(db.state)) throw Error("Dados inválidos. Confira o backup.");
const snapshotPath = join(DATA_DIR, "portfolio.json");
let snapshot = existsSync(snapshotPath)
  ? JSON.parse(readFileSync(snapshotPath, "utf8"))
  : null;
let updating;
async function portfolioSnapshot(p) {
  if (!due(snapshot, Date.now())) return snapshot;
  if (!updating)
    updating = calculate(p.positions, snapshot)
      .then((next) => {
        writeFileSync(snapshotPath + ".tmp", JSON.stringify(next), {
          mode: 0o600,
        });
        renameSync(snapshotPath + ".tmp", snapshotPath);
        snapshot = next;
      })
      .catch(() => {})
      .finally(() => {
        updating = null;
      });
  await updating;
  return snapshot;
}
const hash = (value) => createHash("sha256").update(value).digest();
const auth = hash(
  "Basic " + Buffer.from("central:" + DASH_PASSWORD).toString("base64"),
);
const vendor = {
  "/icons.js": "lucide/dist/umd/lucide.min.js",
  "/inter.woff2":
    "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
};
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};
createServer(async (req, res) => {
  const send = (status, data) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' https://i.ytimg.com https://www.google.com; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  );
  if (
    !DASH_PASSWORD &&
    !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host)
  )
    return send(403, {});
  if (
    DASH_PASSWORD &&
    !timingSafeEqual(hash(req.headers.authorization || ""), auth)
  ) {
    res.setHeader("WWW-Authenticate", 'Basic realm="Central", charset="UTF-8"');
    return send(401, {});
  }
  try {
    const route = req.url.split("?")[0];
    if (route === "/api/state" && req.method === "PUT") {
      if (
        req.headers["content-type"] !== "application/json" ||
        req.headers["x-central"] !== "1"
      )
        return send(403, {});
      let body = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        body += part;
        if (body.length > 2000000) return send(413, {});
      }
      let next;
      try {
        next = JSON.parse(body);
      } catch {
        return send(400, {});
      }
      if (next?.revision !== db.revision) return send(409, {});
      if (!valid(next.state)) return send(422, {});
      const update = { revision: db.revision + 1, state: next.state };
      writeFileSync(path + ".tmp", JSON.stringify(update), { mode: 0o600 });
      if (existsSync(path)) copyFileSync(path, path + ".bak");
      renameSync(path + ".tmp", path);
      db = update;
      return send(200, db);
    }
    if (req.method !== "GET") return send(405, {});
    if (route === "/api/state") return send(200, db);
    if (route === "/api/stocks" && db.state.portfolio)
      return send(200, { daily: await portfolioSnapshot(db.state.portfolio) });
    if (route === "/api/videos") {
      const requested = new URL(req.url, "http://localhost").searchParams.get(
        "channel",
      );
      if (requested !== null && !db.state.channels.includes(requested))
        return send(400, {});
      return send(
        200,
        await feed("videos", {
          channels: requested === null ? db.state.channels : [requested],
        }),
      );
    }
    if (["/api/stocks", "/api/posts"].includes(route))
      return send(200, await feed(route.slice(5), db.state));
    let file = route === "/" ? "public/index.html" : "public" + route;
    if (Object.hasOwn(vendor, route)) file = "node_modules/" + vendor[route];
    else if (/^\/logos\/[a-z0-9-]+\.svg$/.test(route))
      file = "node_modules/@lobehub/icons-static-svg/icons/" + route.slice(7);
    else if (
      route !== "/" &&
      !/^\/[\w-]+\.(css|js|svg|webmanifest)$/.test(route)
    )
      return send(404, {});
    if (!existsSync(file)) return send(404, {});
    res.setHeader("Content-Type", mime[extname(file)] + "; charset=utf-8");
    res.end(readFileSync(file));
  } catch {
    send(500, {});
  }
}).listen(Number(PORT), HOST, () =>
  console.log("Central http://" + HOST + ":" + PORT),
);
