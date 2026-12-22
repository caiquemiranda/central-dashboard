import { organizer, defaults } from "./layout.js";
import {
  esc,
  icon,
  button,
  labels,
  panel,
  shortcuts,
  market,
  videos,
  posts,
} from "./widgets.js";
const $ = (s) => document.querySelector(s);
const dialog = $("dialog"),
  editor = $("#editor");
let db,
  state,
  active = "",
  more = false,
  busy = false,
  toastTimer;
const responses = {};
const narrow = matchMedia("(max-width:1050px)");
narrow.onchange = () => {
  if (state) render();
};
organizer({
  labels,
  icon,
  getLayout: () => state?.layout,
  commit: async (layout) => {
    if (!state || busy) return false;
    return save({ ...state, layout });
  },
});
function icons() {
  lucide.createIcons();
}
function notice(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 4800);
}
function theme(mode) {
  document.documentElement.dataset.theme = mode;
  localStorage.theme = mode;
  $("#theme").innerHTML = icon(mode === "dark" ? "sun" : "moon");
  icons();
}
$("#theme").onclick = () =>
  theme(localStorage.theme === "dark" ? "light" : "dark");
theme(localStorage.theme || "light");
function clock() {
  const d = new Date(),
    hour = d.getHours();
  $("time").textContent = d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  $("#greeting").textContent =
    (hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite") +
    ", " +
    (state?.name.split(" ")[0] || "Visitante") +
    "!";
  const date = d.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  $("#date").textContent = date[0].toUpperCase() + date.slice(1);
}
setInterval(clock, 10000);
document.onkeydown = (e) => {
  if (e.key === "/" && !dialog.open && !e.target.matches("input,textarea")) {
    e.preventDefault();
    $("#search input").focus();
  }
};
$("#search").onsubmit = (e) => {
  const q = e.target.q.value.trim();
  if (/^https?:\/\//i.test(q) && URL.canParse(q)) {
    e.preventDefault();
    window.open(q, "_blank", "noopener");
  }
};
const options = (list, value) =>
  list
    .map(
      (n) =>
        `<option value="${esc(n)}" ${n === value ? "selected" : ""}>${esc(n || "Todas as listas")}</option>`,
    )
    .join("");
function tasks() {
  if (!state.lists.includes(active)) active = "";
  const items = state.tasks
    .map((t, i) => ({ ...t, i }))
    .filter((t) => !active || t.list === active)
    .sort((a, b) => a.done - b.done);
  const done = items.filter((t) => t.done).length;
  return panel(
    "tasks",
    `<div class="taskbar"><select aria-label="Filtrar lista" id="filter">${options(["", ...state.lists], active)}</select><small>${done} de ${items.length} concluídas</small></div><progress max="${items.length || 1}" value="${done}"></progress>
 <div class="tasks">${items.map((t) => `<div class="task ${t.done ? "done" : ""}"><input aria-label="Concluir ${esc(t.title)}" type="checkbox" data-check="${t.i}" ${t.done ? "checked" : ""}><button data-task="${t.i}"><span>${esc(t.title)}</span>${t.date ? `<small>${t.date.split("-").reverse().join("/")}</small>` : ""}<em class="tag${state.lists.indexOf(t.list) % 4}">${esc(t.list)}</em></button></div>`).join("") || "<p>Sem tarefas nesta lista.</p>"}</div>
 <button class="add" data-task="-1">${icon("plus")}Adicionar tarefa</button>`,
  );
}
let hiddenBalances = localStorage.getItem("hideBalances") === "true";
function body(k) {
  const r = responses[k];
  if (!r) return "<small>Carregando…</small>";
  if (r.errorMessage)
    return '<button data-refresh="' + k + '">Tentar novamente</button>';
  return k === "stocks"
    ? market(r, state.portfolio, hiddenBalances)
    : k === "videos"
      ? videos(r, more)
      : posts(r, state);
}
let question = "",
  assistant = "";
function render() {
  clock();
  $("#avatar").textContent = state.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  const tab = location.hash.slice(1) || "inicio";
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.classList.toggle("selected", a.hash === "#" + tab));
  const cards = { tasks: tasks() };
  for (const k of ["quick", "ai", "study"]) cards[k] = shortcuts(k, state);
  for (const k of ["stocks", "videos", "posts"])
    cards[k] = panel(
      k,
      body(k),
      k === "stocks" && state.portfolio
        ? button(
            'id="privacy"',
            hiddenBalances ? "Mostrar saldo" : "Ocultar saldo",
            hiddenBalances ? "eye-off" : "eye",
          )
        : k === "stocks"
          ? button('data-refresh="stocks"', "Atualizar cotações", "refresh-cw")
          : "",
    );
  const layouts = {
    tarefas: [["tasks"]],
    estudos: [["study", "ai"], ["videos"]],
    carteira: [["stocks"]],
  };
  const home = !Object.hasOwn(layouts, tab);
  const layout = state.layout || defaults;
  const cols = home ? layout.desktop.slice(1) : layouts[tab];
  const board = $("#board");
  board.className = "cols" + cols.length;
  const row = (keys) => keys.map((k) => cards[k]).join("");
  if (home && narrow.matches) {
    board.innerHTML = row(layout.mobile[0]);
  } else {
    board.innerHTML =
      (home
        ? layout.desktop[0]
            .map((k) => '<div class="wide">' + cards[k] + "</div>")
            .join("")
        : "") + cols.map((col) => "<div>" + row(col) + "</div>").join("");
  }
  $("#arrange").hidden = !home;
  const ai = $("#ai .body");
  if (ai && state.ai.length) {
    ai.insertAdjacentHTML(
      "beforeend",
      '<form id="ask"><select aria-label="Assistente">' +
        state.ai
          .map(
            (l, i) => '<option value="' + i + '">' + esc(l.name) + "</option>",
          )
          .join("") +
        '</select><div><input aria-label="Sua pergunta" placeholder="Faça uma pergunta…" required maxlength="3000"><button aria-label="Abrir nova conversa">' +
        icon("arrow-up") +
        "</button></div><small></small></form>",
    );
    const select = $("#ask select");
    $("#ask input").value = question;
    $("#ask input").oninput = (e) => {
      question = e.target.value;
    };
    select.selectedIndex = Math.max(
      0,
      state.ai.findIndex((l) => l.url === assistant),
    );
    const help = () => {
      const url = new URL(state.ai[select.value].url);
      const paths = {
        "chatgpt.com": "/",
        "claude.ai": "/new",
        "www.perplexity.ai": "/search",
        "perplexity.ai": "/search",
      };
      const direct =
        Object.hasOwn(paths, url.hostname) && url.protocol === "https:";
      $("#ask small").textContent = direct
        ? "A pergunta será incluída no link do chat."
        : "A pergunta será copiada para você colar no chat.";
      if (direct) url.pathname = paths[url.hostname];
      return { url, direct };
    };
    select.onchange = () => {
      assistant = state.ai[select.value].url;
      help();
    };
    help();
    $("#ask").onsubmit = (e) => {
      e.preventDefault();
      const input = $("#ask input"),
        q = input.value.trim();
      if (!q) return;
      const { url, direct } = help();
      if (direct) url.searchParams.set("q", q);
      else {
        input.select();
        const failed = () =>
          notice("Copie o texto selecionado e cole no chat.");
        if (navigator.clipboard)
          navigator.clipboard
            .writeText(q)
            .then(() => notice("Pergunta copiada. Cole no chat."), failed);
        else failed();
      }
      window.open(url.href, "_blank", "noopener,noreferrer");
    };
  }
  $("#filter")?.addEventListener("change", (e) => {
    active = e.target.value;
    render();
  });
  icons();
}
const source = { stocks: "stocks", videos: "channels", posts: "profiles" };
const version = (k) =>
  JSON.stringify([
    state[source[k]],
    k === "posts" ? state.keywords : k === "stocks" ? state.portfolio : "",
  ]);
let videoSequence = 0;
async function refreshVideos(retry = true) {
  const run = ++videoSequence;
  const channels = [...state.channels];
  const rows = channels.map(
    (channel) =>
      responses.videos?.find?.((r) => r.channel === channel) || {
        channel,
        pending: true,
      },
  );
  const show = () => {
    if (run !== videoSequence) return;
    responses.videos = rows;
    const node = $("#videos .body");
    if (node) {
      node.innerHTML = body("videos");
      icons();
    }
  };
  show();
  await Promise.all(
    channels.map(async (channel, i) => {
      try {
        const response = await fetch(
          "/api/videos?channel=" + encodeURIComponent(channel),
          { signal: AbortSignal.timeout(20000) },
        );
        if (!response.ok) throw Error();
        const row = (await response.json()).find((r) => r.channel === channel);
        if (!Array.isArray(row?.items)) throw Error();
        rows[i] = row;
      } catch {
        rows[i] = { channel, items: rows[i].items || null, stale: true };
      }
      show();
    }),
  );
  if (retry && rows.some((r) => r.stale))
    setTimeout(() => {
      if (run === videoSequence && !document.hidden) refreshVideos(false);
    }, 3500);
}
async function refresh(k) {
  if (k === "videos") return refreshVideos();
  const before = version(k);
  const target = $("#" + k + " .body");
  target?.classList.add("loading");
  let result;
  try {
    const r = await fetch("/api/" + k);
    if (!r.ok) throw Error();
    result = await r.json();
  } catch {
    result = { errorMessage: true };
  }
  if (before !== version(k)) return;
  responses[k] = result;
  const node = $("#" + k + " .body");
  if (node) {
    node.innerHTML = body(k);
    node.classList.remove("loading");
    icons();
  }
}
function receive(next) {
  const changed = Object.keys(source).filter(
    (k) =>
      !state ||
      version(k) !==
        JSON.stringify([
          next.state[source[k]],
          k === "posts"
            ? next.state.keywords
            : k === "stocks"
              ? next.state.portfolio
              : "",
        ]),
  );
  db = next;
  state = db.state;
  changed.forEach((k) => delete responses[k]);
  render();
  changed.forEach(refresh);
}
async function sync() {
  if ($("dialog[open]") || busy || document.hidden) return;
  try {
    const r = await fetch("/api/state");
    if (!r.ok) throw Error();
    const next = await r.json();
    if (!$("dialog[open]") && !busy && (!db || db.revision < next.revision))
      receive(next);
  } catch {
    notice("Servidor indisponível. Tentando reconectar…");
  }
}
async function save(next) {
  if (busy) return;
  busy = true;
  try {
    const r = await fetch("/api/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Central": "1" },
      body: JSON.stringify({ revision: db.revision, state: next }),
    });
    if (r.status === 409)
      throw Error(
        "Alterado em outro dispositivo. Copie sua edição, feche e recarregue.",
      );
    if (r.status === 422)
      throw Error("Confira os campos e formatos antes de salvar.");
    if (!r.ok) throw Error();
    receive(await r.json());
    dialog.close();
    return true;
  } catch (e) {
    render();
    const message =
      e.message && e.name === "Error"
        ? e.message
        : "Não foi possível salvar. Tente novamente.";
    if (dialog.open) $("#warn").textContent = message;
    else notice(message);
  } finally {
    busy = false;
  }
}
const field = (label, key, value = "", type = "text", required = true) =>
  `<label>${label}<input name="${key}" value="${esc(value)}" type="${type}" maxlength="300" ${required ? "required" : ""}></label>`;
function modal(title, html, submit, remove) {
  editor.innerHTML = `<div class="heading"><h2>${esc(title)}</h2>${button('type="button" id="close"', "Fechar", "x")}</div><div class="fields">${html}</div><small id="warn" role="alert"></small><footer>${remove ? '<button type="button" id="delete">Excluir</button>' : ""}<button class="primary">Salvar</button></footer>`;
  $("#close").onclick = () => dialog.close();
  if (remove)
    $("#delete").onclick = () => {
      if (confirm("Excluir este item?")) remove();
    };
  editor.onsubmit = (e) => {
    e.preventDefault();
    try {
      submit(
        Object.fromEntries(
          [...new FormData(editor)].map(([k, v]) => [k, v.trim()]),
        ),
      );
    } catch (err) {
      $("#warn").textContent = err.message;
    }
  };
  icons();
  dialog.showModal();
  editor.querySelector("input,textarea")?.focus();
}
function editTask(i) {
  const next = structuredClone(state),
    t = state.tasks[i];
  modal(
    t ? "Editar tarefa" : "Nova tarefa",
    field("Atividade", "title", t?.title) +
      `<label>Lista<select name="list">${options(state.lists, t?.list || active)}</select></label>` +
      field("Prazo opcional", "date", t?.date, "date", false),
    (values) => {
      if (!values.title) throw Error("Informe uma atividade.");
      const task = { ...values, done: t?.done || false };
      if (t) next.tasks[i] = task;
      else next.tasks.unshift(task);
      if (active) active = task.list;
      save(next);
    },
    t
      ? () => {
          next.tasks.splice(i, 1);
          save(next);
        }
      : null,
  );
}
function edit(k) {
  const next = structuredClone(state);
  if (k === "stocks" && state.portfolio) {
    const lines = state.portfolio.positions
      .map((r) =>
        [
          r.symbol,
          r.quantity.toString().replace(".", ","),
          (r.cost / 100).toFixed(2).replace(".", ","),
          r.category,
        ].join("; "),
      )
      .join("\n");
    modal(
      "Posições da carteira",
      '<label>Símbolo, quantidade, custo total em reais e classe. Separe os campos com ponto e vírgula.<textarea name="positions" rows="12" required>' +
        esc(lines) +
        "</textarea></label><small>Use .SA para ativos brasileiros e -USD para cripto. As mudanças entram no próximo cálculo diário.</small>",
      (v) => {
        const positions = v.positions
          .split(/\r?\n/)
          .filter((l) => l.trim())
          .map((l) => {
            const parts = l.split(";").map((x) => x.trim());
            if (parts.length !== 4) throw Error("Use quatro campos por linha.");
            const [symbol, qty, cost, category] = parts;
            return {
              symbol: symbol.toUpperCase(),
              quantity: Number(qty.replace(",", ".")),
              cost: Math.round(Number(cost.replace(",", ".")) * 100),
              category,
            };
          });
        next.portfolio.averages = Object.fromEntries(
          Object.entries(state.portfolio.averages || {}).filter(([symbol]) => {
            const old = state.portfolio.positions.find(
              (p) => p.symbol === symbol,
            );
            return positions.some(
              (p) =>
                p.symbol === symbol &&
                p.cost === old?.cost &&
                p.quantity === old?.quantity,
            );
          }),
        );
        next.portfolio.positions = positions;
        if (
          JSON.stringify(positions) !==
          JSON.stringify(state.portfolio.positions)
        )
          delete next.portfolio.asOf;
        next.stocks = positions.map((r) => r.symbol);
        save(next);
      },
    );
    return;
  }
  if (k === "config") {
    modal(
      labels[k],
      field("Seu nome", "name", state.name) +
        '<button type="button" id="backup">Baixar cópia dos dados</button><label>Restaurar cópia JSON<input id="restore" type="file" accept=".json"></label><small>A restauração substitui suas preferências e tarefas.</small>',
      (v) => {
        next.name = v.name;
        save(next);
      },
    );
    $("#backup").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(state)], { type: "application/json" }),
      );
      a.download = "central.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    $("#restore").onchange = async (e) => {
      try {
        const data = JSON.parse(await e.target.files[0].text());
        if (confirm("Substituir todos os dados atuais?")) save(data);
      } catch {
        $("#warn").textContent = "Arquivo inválido.";
      }
    };
    return;
  }
  if (["quick", "ai", "study", "lists"].includes(k)) {
    const list = k === "lists";
    function row(l = {}, i = -1) {
      return `<div class="entry" data-index="${i}">${field(list ? "Nome da lista" : "Nome", "name", list && i >= 0 ? l : l.name)}${list ? "" : field("Endereço", "url", l.url, "url")}${button('type="button" data-remove', "Remover", "trash-2")}</div>`;
    }
    modal(
      labels[k],
      `<div id="entries">${state[k].map(row).join("")}</div><button type="button" id="new">+ ${list ? "Nova lista" : "Adicionar link"}</button>${k === "ai" && !state.ai.some((l) => l.name === "Muse") ? '<button type="button" id="muse">+ Configurar Muse</button>' : ""}`,
      () => {
        const entries = [...editor.querySelectorAll(".entry")];
        const names = entries.map((r) =>
          r.querySelector("[name=name]").value.trim(),
        );
        if (list) {
          if (!names.length || new Set(names).size !== names.length)
            throw Error(
              "Mantenha pelo menos uma lista e use nomes diferentes.",
            );
          next.tasks = state.tasks.map((t) => {
            const pos = entries.findIndex(
              (r) => state.lists[r.dataset.index] === t.list,
            );
            if (pos < 0)
              throw Error("Mova as tarefas antes de remover uma lista.");
            return { ...t, list: names[pos] };
          });
          next.lists = names;
        } else
          next[k] = entries.map((r, i) => ({
            name: names[i],
            url: r.querySelector("[name=url]").value.trim(),
            icon:
              names[i] === "Muse"
                ? "muse-color"
                : state[k][r.dataset.index]?.icon,
          }));
        save(next);
      },
    );
    const add = (l) => {
      $("#entries").insertAdjacentHTML("beforeend", row(l));
      icons();
      $("#entries")
        .lastElementChild.querySelector(l.name ? "[name=url]" : "input")
        .focus();
    };
    $("#new").onclick = () => add({});
    if ($("#muse")) $("#muse").onclick = () => add({ name: "Muse" });
    $("#entries").onclick = (e) =>
      e.target.closest("[data-remove]")?.closest(".entry").remove();
    return;
  }
  const hint = {
    stocks:
      "Símbolos do Yahoo Finance, um por linha. Ex. PETR4.SA, BTC-USD. Preços podem ter atraso.",
    videos: "Um @canal ou ID UC por linha.",
    posts:
      "Um perfil por linha. A leitura automática exige token da API do X e pode gerar custos.",
  };
  modal(
    labels[k],
    `<label>${hint[k]}<textarea name="values" rows="7">${esc(state[source[k]].join("\n"))}</textarea></label>` +
      (k === "posts"
        ? field(
            "Palavras importantes separadas por vírgula",
            "keywords",
            state.keywords,
            "text",
            false,
          )
        : ""),
    (v) => {
      next[source[k]] = [
        ...new Set(
          v.values
            .split(/[\n,]/)
            .map((x) => x.trim())
            .filter(Boolean)
            .map((x) =>
              k === "stocks"
                ? x.toUpperCase()
                : k === "posts"
                  ? x.replace(/^@/, "")
                  : x,
            ),
        ),
      ];
      if (k === "posts") next.keywords = v.keywords;
      save(next);
    },
  );
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || !state || busy) return;
  if (b.dataset.edit) edit(b.dataset.edit);
  if (b.dataset.task) editTask(Number(b.dataset.task));
  if (b.id === "privacy") {
    hiddenBalances = !hiddenBalances;
    localStorage.setItem("hideBalances", String(hiddenBalances));
    render();
    $("#privacy")?.focus({ preventScroll: true });
  }
  if (b.dataset.refresh) refresh(b.dataset.refresh);
  if (b.id === "more") {
    more = !more;
    render();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.check) {
    const next = structuredClone(state);
    next.tasks[e.target.dataset.check].done = e.target.checked;
    save(next);
  }
});
window.onhashchange = () => {
  if (state) render();
  scrollTo(0, 0);
};
document.addEventListener("visibilitychange", () => {
  sync();
  if (!document.hidden && state?.portfolio) refresh("stocks");
});
window.addEventListener("storage", (e) => {
  if (e.key === "hideBalances" && state) {
    hiddenBalances = e.newValue === "true";
    render();
  }
});
let lastCheck = 0;
setInterval(sync, 15000);
for (const [k, delay] of Object.entries({
  stocks: 60,
  videos: 900,
  posts: 3600,
}))
  setInterval(() => {
    if (!state || document.hidden) return;
    if (k === "stocks" && state.portfolio) {
      const now = new Date();
      if (now.getUTCHours() !== 22 || lastCheck === now.getUTCDate()) return;
      lastCheck = now.getUTCDate();
    }
    refresh(k);
  }, delay * 1000);
sync();
document.addEventListener(
  "error",
  (e) => {
    if (e.target.matches?.(".shortcuts img,.row img"))
      e.target.replaceWith(
        document.createTextNode(
          e.target.closest("a").textContent.trim().slice(0, 2).toUpperCase(),
        ),
      );
  },
  true,
);
