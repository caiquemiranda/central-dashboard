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
function studyIcon(l) {
  const host = new URL(l.url).hostname;
  const designs = [
    ["ulife.com.br", "book-open", "#b51c91"],
    ["unifacs.br", "book-open", "#b51c91"],
    ["formacao.dev", "code-xml", "#6236c6"],
    ["datascienceacademy.com.br", "network", "#156aa7"],
    ["branas.io", "layers", "#425ad0"],
    ["curso.dev", "square-terminal", "#172e31"],
    ["itsdnc.com.br", "asterisk", "#2657f2"],
    ["escoladnc.com.br", "asterisk", "#2657f2"],
    ["udemy.com", "graduation-cap", "#a435f0"],
  ];
  const design = designs.find(
    ([domain]) => host === domain || host.endsWith("." + domain),
  );
  return design
    ? `<span style="background:color-mix(in srgb, ${design[2]} 9%, white);color:${design[2]}">${icon(design[1])}</span>`
    : `<span>${logo(l)}</span>`;
}
export function shortcuts(k, state) {
  return panel(
    k,
    `<div class="shortcuts">${state[k].map((l) => link(l.url, `${k === "study" ? studyIcon(l) : `<span>${logo(l)}</span>`}${esc(l.name)}`)).join("")}${!state[k].length ? '<button data-edit="' + k + '">+ Adicionar</button>' : ""}</div>`,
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
const brl = (c) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const signed = (c) => (c > 0 ? "+" : "") + brl(c);
const pct = (x) =>
  (100 * x).toLocaleString("pt-BR", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }) + "%";
const dateBR = (s) => s.split("-").reverse().join("/");
const shortTime = (ms) =>
  new Date(ms).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
const tint = (n) => (n < 0 ? "negative" : n > 0 ? "positive" : "neutral");
function average(row, p) {
  const current = p.positions?.find((x) => x.symbol === row.symbol);
  const same = current?.cost === row.cost && current?.quantity === row.quantity;
  return (same && p.averages?.[row.symbol]) || row.cost / 100 / row.quantity;
}
function change(row, p) {
  const diff = row.price / average(row, p) - 1;
  const rate = Math.abs(diff) < 0.00005 ? 0 : diff;
  const cents = Math.round(row.price * 100) - Math.round(average(row, p) * 100);
  return `<span class="unit-diff ${tint(rate)}"><b class="price-change ${tint(rate)}">${rate > 0 ? "+" : ""}${pct(rate)}</b><span class="amount-change">${signed(cents)}</span></span>`;
}
function quotes(d, p) {
  return (
    '<div class="quotes"><small>Variação por unidade desde a compra</small><small class="quote-labels"><span>Ativo</span><span>Cotação</span><span>Variação</span></small>' +
    [...d.rows]
      .sort((a, b) => a.symbol.localeCompare(b.symbol))
      .map((r) =>
        link(
          "https://finance.yahoo.com/quote/" +
            encodeURIComponent(r.symbol) +
            "/",
          `<b>${esc(r.symbol.replace(/\.SA$|-USD$/, ""))}</b><span>${brl(r.price * 100)}</span>${change(r, p)}`,
          "holding",
        ),
      )
      .join("") +
    "</div>"
  );
}
function summary(d, p) {
  if (!d)
    return '<small>Resumo indisponível. Aguardando todas as cotações.</small><button data-refresh="stocks">Consultar resumo</button>';
  const full = location.hash === "#carteira";
  const pending = JSON.stringify(d.positions) !== JSON.stringify(p.positions);
  const colors = ["#138764", "#6289d6", "#dd9e3e", "#996bc0", "#cb6978"];
  const r = p.reference;
  return `<div class="wallet">
 <small>Patrimônio estimado</small>
 <strong>${brl(d.total)}</strong>
 <div class="returns ${tint(d.gain)}">${signed(d.gain)} · ${pct(d.rate)} <small>sem proventos</small></div>
 <div class="basis"><div><small>Custo total</small><b>${brl(d.cost)}</b></div><div><small>Desde ontem</small><b class="${d.delta === null ? "" : tint(d.delta)}">${d.delta === null ? "—" : signed(d.delta)}</b></div></div>
 <div class="distribution" aria-hidden="true">${d.allocation.map((a, i) => `<span style="width:${100 * a.weight}%;background:${colors[i % 5]}"></span>`).join("")}</div>
 <div class="breakdown">${d.allocation.map((a, i) => `<div><i style="background:${colors[i % 5]}"></i>${esc(a.category)} <b>${pct(a.weight)}</b></div>`).join("")}</div>
 <small>${icon("clock-3")} ${shortTime(d.calculatedAt)} · Diário às 19h (Brasília)</small>
 ${pending ? "<small>Alterações nas posições entram no próximo cálculo.</small>" : ""}
 ${
   full
     ? `<div class="holdings"><h3>${d.rows.length} ativos</h3><small>Variação por unidade sobre o preço médio de compra</small>
 ${d.rows.map((row) => link("https://finance.yahoo.com/quote/" + encodeURIComponent(row.symbol) + "/", `<div><b>${esc(row.symbol.replace(/\.SA$|-USD$/, ""))}</b><small>${row.quantity.toLocaleString("pt-BR", { maximumFractionDigits: 12 })} × ${brl(row.price * 100)}</small><small>Preço médio ${brl(average(row, p) * 100)}</small>${change(row, p)}</div><div><b>${brl(row.value)}</b><small class="${tint(row.gain)}">Posição ${signed(row.gain)}</small></div>`, "holding")).join("")}
 <small>Cotação mais antiga em ${shortTime(Math.min(...d.rows.map((r) => r.time)) * 1000)}. Cripto convertida de dólar para real. Preços sujeitos a atraso.</small>
 ${p.asOf ? `<small>Quantidades informadas em ${dateBR(p.asOf)}. A estimativa pressupõe que as posições foram mantidas.</small>` : ""}
 ${r ? `<small>Saldo informado pelo Inter em ${dateBR(r.date)} · ${brl(r.cents)}</small>` : ""}
 <small>A comparação diária exige dois dias consecutivos com as mesmas posições.</small></div>`
     : `${quotes(d, p)}<a class="out" href="#carteira">Ver ${d.rows.length} ativos ${icon("arrow-right")}</a>`
 }
 </div>`;
}
export function market(rows, p, hidden = false) {
  if (p && hidden && rows.daily) {
    const d = rows.daily;
    return `<div class="wallet"><small>Cotações em reais · ${shortTime(d.calculatedAt)}</small>${quotes(d, p)}</div>`;
  }
  if (p) return summary(rows.daily, p);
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
export function videos(rows, more, now = Date.now()) {
  if (!rows.length)
    return '<button data-edit="videos">Adicionar canal</button>';
  const groups = rows.map(
    (r) =>
      r.items?.filter(
        (v) => v.published >= now - 15 * 86400000 && v.published <= now,
      ) ?? [],
  );
  const items = groups
    .flatMap((group) => (more ? group : group.slice(0, 1)))
    .sort((a, b) => b.published - a.published);
  const pending = rows.some((r) => r.pending);
  const failed = rows.filter((r) => !r.pending && (r.stale || !r.items));
  const fallback = failed
    .map((r) =>
      link(
        "https://www.youtube.com/" +
          (r.channel.startsWith("@") ? "" : "channel/") +
          encodeURI(r.channel) +
          "/videos",
        esc(r.channel) + " ↗",
      ),
    )
    .join(", ");
  return (
    '<small class="period">Últimos 15 dias</small>' +
    items
      .map((v) =>
        link(
          "https://www.youtube.com/watch?v=" + encodeURIComponent(v.id),
          `<img alt="" src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/mqdefault.jpg"><div><b>${esc(v.title)}</b><small>${esc(v.author)} · ${new Date(v.published).toLocaleDateString("pt-BR")}</small></div>`,
          "video",
        ),
      )
      .join("") +
    (pending ? "<small>Atualizando canais…</small>" : "") +
    (!pending && !items.length && failed.length < rows.length
      ? "<p>Nenhum vídeo recente.</p>"
      : "") +
    (failed.length
      ? `<small>Não foi possível atualizar ${fallback}. ${failed.some((r) => r.items?.length) ? "Exibindo os últimos vídeos disponíveis." : ""}</small><button data-refresh="videos">Tentar novamente</button>`
      : "") +
    (groups.some((g) => g.length > 1)
      ? `<button id="more">${more ? "Mostrar menos" : "Mais vídeos"} ${icon(more ? "chevron-up" : "chevron-down")}</button>`
      : "")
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
