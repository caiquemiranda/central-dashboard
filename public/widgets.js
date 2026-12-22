export const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const icon = (name) => `<i data-lucide="${name}"></i>`;
export const button = (action, label, symbol) =>
  `<button ${action} aria-label="${label}" title="${label}">${icon(symbol)}</button>`;
export const link = (url, content, cls = "") =>
  `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${content}</a>`;
const xLogo =
  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 2h6.3l5.1 7 6-7h2.4l-7.3 8.5L22.8 22h-6.3l-5.6-7.7L4.2 22H1.8l8-9.2zm3.4 1.7 12 16.6h2.2L7.5 3.7Z"/></svg>';
const youtube =
  '<svg viewBox="0 0 24 24"><rect y="4" width="24" height="16" fill="#f03" rx="5"/><path fill="white" d="m10 8 6 4-6 4z"/></svg>';
const logos = {
  youtube,
  x: xLogo,
  gmail:
    '<svg viewBox="0 0 24 20" fill="none" stroke-width="4.5"><path stroke="#4285f4" d="M2.5 19V4"/><path stroke="#34a853" d="M21.5 19V4"/><path stroke="#ea4335" d="M2 3l10 7.5L22 3"/><path stroke="#fbbc04" d="M21.5 9V3"/><path stroke="#c5221f" d="M2.5 9V3"/></svg>',
  drive:
    '<svg viewBox="0 0 24 22"><path fill="#00832d" d="M0 15l4 7 8-15-4-7Z"/><path fill="#00ac47" d="M0 15h8l4-8-4-7Z"/><path fill="#ffba00" d="M8 0h8l8 15h-8Z"/><path fill="#2684fc" d="M8 15h16l-4 7H4Z"/><path fill="#ea4335" d="M16 15h8l-4 7Z"/></svg>',
  whatsapp:
    '<svg viewBox="0 0 24 24"><path fill="#20c464" d="M2 22l1.4-5A10.6 10.6 0 1 1 7 21Z"/><path fill="white" d="M7 6q-3 3 2 8t8 3q2-2 0-3l-2-1-2 2q-3-1-4-4l1-2-1-3Z"/></svg>',
  calendar:
    '<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="3" fill="#4285f4"/><path fill="#fbbc04" d="M19 5h4v14h-4Z"/><path fill="#34a853" d="M5 19h14v4H5Z"/><path fill="#ea4335" d="M19 19h4l-4 4Z"/><path fill="white" d="M5 5h14v14H5Z"/><text x="6.3" y="16" fill="#4285f4" font-size="10" font-weight="700">31</text></svg>',
};
export function logo(l) {
  if (Object.hasOwn(logos, l.icon)) return logos[l.icon];
  if (!l.icon)
    return l.name
      ? '<strong aria-hidden="true">' +
          esc(l.name.slice(0, 2).toUpperCase()) +
          "</strong>"
      : xLogo;
  return `<img alt="" src="/logos/${esc(l.icon)}.svg">`;
}
export const labels = {
  quick: "Acesso rápido",
  ai: "Assistentes de IA",
  study: "Plataformas de estudo",
  tasks: "Minhas tarefas",
  stocks: "Minha carteira",
  videos: "YouTube",
  posts: "Destaques do X",
  config: "Configurações",
  lists: "Minhas listas",
};
export function panel(k, body, extra = "") {
  const symbols = {
    quick: "zap",
    ai: "sparkles",
    study: "graduation-cap",
    stocks: "chart-no-axes-combined",
    tasks: "circle-check-big",
  };
  const edit = k === "tasks" ? "lists" : k;
  return `<section class="panel" id="${k}"><div class="heading"><h2>${k === "videos" ? youtube : k === "posts" ? xLogo : icon(symbols[k])}${labels[k]}</h2>${extra}${button('data-edit="' + edit + '"', "Gerenciar " + labels[edit].toLowerCase(), k === "tasks" ? "list-plus" : "ellipsis")}</div><div class="body">${body}</div></section>`;
}
export function shortcuts(k, state) {
  return panel(
    k,
    `<div class="shortcuts">${state[k].map((l) => link(l.url, `<span>${logo(l)}</span>${esc(l.name)}${k === "study" ? icon("arrow-up-right") : ""}`)).join("")}${!state[k].length ? '<button data-edit="' + k + '">+ Adicionar</button>' : ""}</div>`,
  );
}
const names = {
  PETR4: "Petrobras",
  VALE3: "Vale",
  ITUB4: "Itaú Unibanco",
  "BTC-USD": "Bitcoin",
};
function sparkline(values) {
  const min = Math.min(...values),
    span = Math.max(...values) - min || 1;
  const points = values
    .map((v, i) =>
      [(i * 90) / (values.length - 1 || 1), 28 - (v - min) * 25].join(","),
    )
    .join(" ");
  return `<svg viewBox="0 0 90 32" preserveAspectRatio="none"><polyline points="${points}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}
export function market(rows) {
  const times = rows.filter((r) => r.time).map((r) => r.time);
  return (
    rows
      .map((r) => {
        const ticker = r.symbol.replace(".SA", "");
        const value = r.price?.toLocaleString("pt-BR", {
          style: "currency",
          currency: r.currency || "BRL",
        });
        const label = names[ticker] || ticker;
        return link(
          "https://finance.yahoo.com/quote/" +
            encodeURIComponent(r.symbol) +
            "/",
          `<span class="stock-logo">${esc({ PETR4: "BR", VALE3: "V", ITUB4: "itaú", "BTC-USD": "₿" }[ticker] || ticker.slice(0, 2))}</span><div><b>${esc(ticker)}</b><small>${esc(label)}</small></div>${value ? `<div class="trend ${r.change < 0 ? "down" : ""}">${sparkline(r.values)}<div><b>${esc(value)}</b><small>${r.change >= 0 ? "+" : ""}${r.change.toFixed(2).replace(".", ",")}%${r.period === "5d" ? " (5d)" : ""}</small></div></div>` : "<small>Indisponível</small>"}`,
          "stock " + esc(ticker),
        );
      })
      .join("") +
    (times.length
      ? `<small class="stamp">${icon("clock-3")} Cotação mais antiga · ${new Date(Math.min(...times) * 1000).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · Sujeita a atraso</small>`
      : '<button data-edit="stocks">Gerenciar ativos</button>')
  );
}
export function videos(rows, more) {
  return (
    (more ? [0, 1, 2, 3, 4] : [0])
      .flatMap((i) =>
        rows.map(({ channel, items }) => {
          const v = items?.[i];
          if (!v)
            return i
              ? ""
              : link(
                  "https://www.youtube.com/" +
                    (channel.startsWith("@") ? "" : "channel/") +
                    channel +
                    "/videos",
                  esc(channel) + " · Abrir canal ↗",
                  "row",
                );
          return link(
            "https://www.youtube.com/watch?v=" + encodeURIComponent(v.id),
            `<img alt="" src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg"><div><b>${esc(v.title)}</b><small>${esc(v.author || channel.slice(1))} · ${esc(v.age)}</small></div>`,
            "video",
          );
        }),
      )
      .join("") +
    (rows.length
      ? `<button id="more">${more ? "Mostrar menos" : "Mais vídeos"} ${icon(more ? "chevron-up" : "chevron-down")}</button>`
      : '<button data-edit="videos">Adicionar canal</button>')
  );
}
export function posts(data, state) {
  const profiles = state.profiles
    .map((p) =>
      link(
        "https://x.com/" + p,
        `<span>${logo({ OpenAI: { icon: "openai" }, AnthropicAI: { icon: "claude-color" }, GoogleDeepMind: { icon: "gemini-color" } }[p] || { url: "https://x.com" })}</span>@${esc(p)}${icon("arrow-up-right")}`,
        "row",
      ),
    )
    .join("");
  const query = state.profiles.map((p) => "from:" + p).join(" OR ");
  const terms = state.keywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean)
    .join(" OR ");
  return (
    (data.enabled
      ? data.items
          .map((p) =>
            link(
              "https://x.com/" + p.profile + "/status/" + p.id,
              `<b>@${esc(p.profile)}</b><p>${esc(p.text)}</p>`,
              "post",
            ),
          )
          .join("") || "<small>Nenhum destaque disponível.</small>"
      : "") +
    (data.error ? "<small>Falha ao consultar o X.</small>" : "") +
    profiles +
    (query
      ? link(
          "https://x.com/search?f=live&q=" +
            encodeURIComponent(
              "(" + query + ") " + (terms ? "(" + terms + ")" : ""),
            ),
          "Ver atualizações no X " + icon("external-link"),
          "out",
        )
      : '<button data-edit="posts">Adicionar perfil</button>')
  );
}
