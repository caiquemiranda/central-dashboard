import { XMLParser } from "fast-xml-parser";
const cache = new Map();
async function cached(key, seconds, load) {
  const now = Date.now();
  if (cache.get(key)?.until > now) return cache.get(key).value;
  const value = load().catch(() => {
    if (cache.get(key)?.value === value) cache.delete(key);
    return null;
  });
  cache.set(key, { until: now + seconds * 1000, value });
  return value;
}
async function request(url, headers = {}) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(8500),
    headers: { "User-Agent": "Mozilla/5.0", ...headers },
  });
  if (!r.ok) throw Error(String(r.status));
  return r;
}
async function quote(symbol) {
  for (const server of ["query2", "query1"]) {
    try {
      const url =
        "https://" +
        server +
        ".finance.yahoo.com/v8/finance/chart/" +
        encodeURIComponent(symbol) +
        "?range=5d&interval=15m";
      const { meta, indicators } = (await (await request(url)).json()).chart
        .result[0];
      const values = indicators.quote[0].close.filter(Number.isFinite);
      const price = meta.regularMarketPrice;
      const previous = meta.previousClose || meta.chartPreviousClose;
      if (!Number.isFinite(price) || !previous) continue;
      return {
        symbol,
        price,
        currency: meta.currency,
        time: meta.regularMarketTime,
        values: values.slice(-80),
        change: (price / previous - 1) * 100,
        period: meta.previousClose ? "1d" : "5d",
      };
    } catch {}
  }
  throw Error("Cotação indisponível");
}
export function parseVideos(xml) {
  const feed = new XMLParser({ parseTagValue: false }).parse(xml).feed;
  if (!feed) throw Error("Feed indisponível");
  return [feed.entry ?? []]
    .flat()
    .map((v) => ({
      id: v["yt:videoId"],
      title: v.title,
      author: v.author?.name,
      published: Date.parse(v.published),
    }))
    .filter(
      (v) =>
        v.title && /^[\w-]{11}$/.test(v.id) && Number.isFinite(v.published),
    );
}
export function recentVideos(items, now = Date.now()) {
  return (
    items
      ?.filter((v) => v.published <= now && v.published >= now - 15 * 86400000)
      .sort((a, b) => b.published - a.published)
      .slice(0, 5) ?? null
  );
}
async function channelId(channel) {
  let id = channel;
  if (channel.startsWith("@")) {
    const page = await (
      await request("https://www.youtube.com/" + channel + "/videos")
    ).text();
    id = page.match(/"externalId":"(UC[\w-]{22})"/)?.[1];
    if (!id) throw Error("Canal indisponível");
  }
  return id;
}
async function videoFeed(id) {
  const xml = await (
    await request("https://www.youtube.com/feeds/videos.xml?channel_id=" + id)
  ).text();
  return parseVideos(xml);
}
export async function channelVideos(channel, db, now = Date.now()) {
  const prior = db
    ? await db
        .prepare("SELECT * FROM youtube_cache WHERE channel=?")
        .bind(channel)
        .first()
    : null;
  const fromCache = () => recentVideos(JSON.parse(prior.items), now);
  if (prior && now - prior.updated < 900000)
    return { channel, items: fromCache() };
  try {
    const reuse = prior && now - prior.resolved < 7 * 86400000;
    const id = reuse ? prior.channel_id : await channelId(channel);
    const items = await videoFeed(id);
    if (db)
      await db
        .prepare(
          "INSERT OR REPLACE INTO youtube_cache (channel,channel_id,resolved,updated,items) VALUES (?,?,?,?,?)",
        )
        .bind(
          channel,
          id,
          reuse ? prior.resolved : now,
          now,
          JSON.stringify(items),
        )
        .run();
    return { channel, items: recentVideos(items, now) };
  } catch {
    return { channel, items: prior ? fromCache() : null, stale: true };
  }
}
async function posts(profile, token) {
  const get = async (path) =>
    (
      await request("https://api.x.com/2/" + path, {
        Authorization: "Bearer " + token,
      })
    ).json();
  const { data } = await get("users/by/username/" + profile);
  const list = await get(
    "users/" +
      data.id +
      "/tweets?exclude=retweets,replies&max_results=5&tweet.fields=created_at",
  );
  return (list.data || []).map((p) => ({ ...p, profile }));
}
export async function feed(type, s, token = process.env.X_BEARER_TOKEN) {
  if (type === "stocks")
    return Promise.all(
      s.stocks.map(
        async (symbol) =>
          (await cached(symbol, 60, () => quote(symbol))) || { symbol },
      ),
    );
  if (type === "videos")
    return Promise.all(
      s.channels.map(async (channel) => ({
        channel,
        items: recentVideos(
          await cached("yt:" + channel, 900, async () =>
            videoFeed(await channelId(channel)),
          ),
        ),
      })),
    );
  if (!token) return { enabled: false };
  const all = await Promise.all(
    s.profiles.map((p) => cached("x:" + p, 3600, () => posts(p, token))),
  );
  const keywords = s.keywords
    .toLowerCase()
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  return {
    enabled: true,
    error: all.includes(null),
    items: all
      .flat()
      .filter(
        (p) =>
          p &&
          (!keywords.length ||
            keywords.some((k) => p.text.toLowerCase().includes(k))),
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}
