import { daily } from "./portfolio.js";
import { initial, valid } from "./model.js";
import { feed, channelVideos } from "./sources.js";

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const digest = (value) =>
  crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
export default {
  async scheduled(event, env) {
    const row = await env.DB.prepare(
      "SELECT data FROM dashboard WHERE id=1",
    ).first();
    const portfolio = JSON.parse(row?.data || "null")?.portfolio;
    if (portfolio) await daily(env.DB, portfolio);
  },
  async fetch(request, env) {
    const password = env.DASH_PASSWORD;
    if (!password || password.length < 16) return json({}, 503);
    const expected = "Basic " + btoa("central:" + password);
    if (
      !crypto.subtle.timingSafeEqual(
        await digest(expected),
        await digest(request.headers.get("Authorization") || ""),
      )
    ) {
      return new Response("Acesso restrito", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Central"',
          "Cache-Control": "no-store",
        },
      });
    }
    const path = new URL(request.url).pathname;
    if (!path.startsWith("/api/")) {
      const asset = await env.ASSETS.fetch(request);
      const response = new Response(asset.body, asset);
      response.headers.set("Cache-Control", "private, no-cache");
      response.headers.set(
        "Content-Security-Policy",
        "default-src 'self'; img-src 'self' https://i.ytimg.com https://www.google.com; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
      );
      response.headers.set("Referrer-Policy", "no-referrer");
      return response;
    }
    if (path === "/api/state" && request.method === "PUT") {
      if (
        request.headers.get("X-Central") !== "1" ||
        request.headers.get("Content-Type") !== "application/json"
      )
        return json({}, 403);
      const next = await request.json().catch(() => null);
      if (!valid(next?.state) || !Number.isSafeInteger(next.revision))
        return json({}, 422);
      const data = JSON.stringify(next.state);
      if (new TextEncoder().encode(data).length > 1900000) return json({}, 413);
      const result = await env.DB.prepare(
        "UPDATE dashboard SET revision=revision+1, data=? WHERE id=1 AND revision=?",
      )
        .bind(data, next.revision)
        .run();
      return result.meta.changes
        ? json({ state: next.state, revision: next.revision + 1 })
        : json({}, 409);
    }
    if (request.method !== "GET") return json({}, 405);
    const row = await env.DB.prepare(
      "SELECT revision,data FROM dashboard WHERE id=1",
    ).first();
    const state = row.data ? JSON.parse(row.data) : initial;
    if (path === "/api/state") return json({ revision: row.revision, state });
    if (path === "/api/stocks" && state.portfolio)
      return json({ daily: await daily(env.DB, state.portfolio) });
    if (path === "/api/videos") {
      const requested = new URL(request.url).searchParams.get("channel");
      if (requested !== null && !state.channels.includes(requested))
        return json({}, 400);
      const channels = requested === null ? state.channels : [requested];
      return json(
        await Promise.all(
          channels.map((channel) => channelVideos(channel, env.DB)),
        ),
      );
    }
    if (["/api/stocks", "/api/posts"].includes(path))
      return json(await feed(path.slice(5), state, env.X_BEARER_TOKEN || ""));
    return json({}, 404);
  },
};
