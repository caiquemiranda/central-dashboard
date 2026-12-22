import { XMLParser } from "fast-xml-parser";
const cache = new Map();
async function cached(key, seconds, load) {
  const now = Date.now();
  if (cache.get(key)?.until > now) return cache.get(key).value;
  const value = load().catch(() => null);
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
export function parseVideos(html) {
  const raw = html.match(/var ytInitialData = (.+?);<\/script>/)?.[1];
  const data = JSON.parse(raw);
  const tab = data.contents.twoColumnBrowseResultsRenderer.tabs.find(
    (t) => t.tabRenderer?.selected,
  );
  const cards = tab.tabRenderer.content.richGridRenderer.contents;
  return cards
    .map((c) => {
      const item = c.richItemRenderer?.content;
      const lock = item?.lockupViewModel;
      const meta = lock?.metadata?.lockupMetadataViewModel;
      const classic = item?.videoRenderer;
      return {
        id: lock?.contentId || classic?.videoId,
        title: meta?.title?.content || classic?.title?.runs?.[0]?.text,
        age:
          meta?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts?.at(
            -1,
          )?.text?.content || classic?.publishedTimeText?.simpleText,
      };
    })
    .filter((i) => i.title && /^[\w-]{11}$/.test(i.id))
    .slice(0, 5);
}
async function videos(channel) {
  if (channel.startsWith("UC")) {
    try {
      const xml = await (
        await request(
          "https://www.youtube.com/feeds/videos.xml?channel_id=" + channel,
        )
      ).text();
      const rows = new XMLParser().parse(xml).feed.entry;
      if (rows)
        return [rows]
          .flat()
          .slice(0, 5)
          .map((v) => ({
            id: v["yt:videoId"],
            title: v.title,
            age: v.published.slice(0, 10),
            author: v.author.name,
          }));
    } catch {}
  }
  const page =
    "https://www.youtube.com/" +
    (channel.startsWith("@") ? "" : "channel/") +
    channel +
    "/videos";
  return parseVideos(
    await (await request(page, { "Accept-Language": "pt-BR" })).text(),
  );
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
        items: await cached("yt:" + channel, 900, () => videos(channel)),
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
