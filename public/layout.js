export const defaults = {
  desktop: [
    ["study"],
    ["quick", "ai"],
    ["tasks", "videos"],
    ["stocks", "posts"],
  ],
  mobile: [["study", "quick", "tasks", "ai", "stocks", "videos", "posts"]],
};
export function validLayout(layout) {
  return ["desktop", "mobile"].every((view) => {
    const groups = layout?.[view];
    const keys = defaults.mobile[0];
    return (
      Array.isArray(groups) &&
      groups.length === defaults[view].length &&
      groups.every(Array.isArray) &&
      groups.flat().length === keys.length &&
      keys.every((k) => groups.flat().includes(k))
    );
  });
}
export function move(groups, key, target, index) {
  const next = groups.map((l) => l.filter((k) => k !== key));
  next[target].splice(index, 0, key);
  return next;
}

export function organizer({ labels, icon, getLayout, commit }) {
  const modal = document.querySelector("#organizer");
  const canvas = modal.querySelector(".lanes");
  const narrow = matchMedia("(max-width:1050px)");
  let layout, view, drag;
  const names = ["Faixa superior", "Esquerda", "Centro", "Direita"];
  function paint(focus) {
    const list = layout[view];
    canvas.classList.toggle("stack", view === "mobile");
    canvas.innerHTML = list
      .map(
        (lane, n) =>
          `<div class="lane" data-lane="${n}"><small>${view === "mobile" ? "Ordem em telas menores" : names[n]}</small>${lane.map((k) => `<button type="button" data-card="${k}" title="Arraste ou use as setas do teclado">${icon("grip-vertical")}${labels[k]}</button>`).join("")}</div>`,
      )
      .join("");
    lucide.createIcons();
    if (focus) canvas.querySelector('[data-card="' + focus + '"]').focus();
  }
  function open() {
    layout = structuredClone(getLayout() || defaults);
    view = narrow.matches ? "mobile" : "desktop";
    paint();
    modal.showModal();
  }
  document.querySelector("#arrange").onclick = open;
  modal.querySelector("#restore-layout").onclick = () => {
    layout[view] = structuredClone(defaults[view]);
    paint();
  };
  modal.querySelector("#cancel-layout").onclick = () => modal.close();
  modal.querySelector("#save-layout").onclick = async () => {
    if (await commit(layout)) modal.close();
    else
      modal.querySelector(".layout-note").textContent =
        "Não foi possível salvar. Feche e recarregue antes de tentar novamente.";
  };
  modal.onclose = () => {
    stop();
    modal.querySelector(".layout-note").textContent = "";
  };
  function target(x, y) {
    const lane = document.elementFromPoint(x, y)?.closest(".lane");
    canvas
      .querySelectorAll(".over,.before,.end")
      .forEach((e) => e.classList.remove("over", "before", "end"));
    drag.drop = null;
    if (!lane) return;
    const items = [...lane.querySelectorAll("button")].filter(
      (e) => e !== drag.source,
    );
    const at = items.findIndex((e) => {
      const r = e.getBoundingClientRect();
      return y < r.top + r.height / 2;
    });
    lane.classList.add("over");
    if (at < 0) lane.classList.add("end");
    else items[at].classList.add("before");
    drag.drop = [Number(lane.dataset.lane), at < 0 ? items.length : at];
  }
  function track(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { clientX: x, clientY: y } = e;
    drag.x = x;
    drag.y = y;
    const r = modal.getBoundingClientRect();
    drag.ghost.style.transform =
      "translate(" + (x - r.left - 32) + "px," + (y - r.top - 22) + "px)";
    target(x, y);
  }
  function scroll() {
    if (!drag) return;
    const rect = canvas.getBoundingClientRect();
    const dy = drag.y < rect.top + 34 ? -7 : drag.y > rect.bottom - 34 ? 7 : 0;
    if (dy) {
      canvas.scrollTop += dy;
      target(drag.x, drag.y);
    }
    drag.frame = requestAnimationFrame(scroll);
  }
  function stop() {
    if (!drag) return;
    cancelAnimationFrame(drag.frame);
    drag.ghost.remove();
    drag.source.classList.remove("moving");
    drag = null;
    paint();
  }
  canvas.onpointerdown = (e) => {
    const source = e.target.closest("[data-card]");
    if (!source || e.button !== 0 || drag) return;
    canvas.setPointerCapture(e.pointerId);
    const ghost = document.createElement("div");
    ghost.className = "floating-card";
    ghost.textContent = source.textContent;
    modal.append(ghost);
    source.classList.add("moving");
    drag = { source, ghost, id: e.pointerId };
    track(e);
    scroll();
  };
  canvas.onpointermove = track;
  canvas.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    track(e);
    if (drag.drop)
      layout[view] = move(layout[view], drag.source.dataset.card, ...drag.drop);
    stop();
  };
  canvas.onpointercancel = stop;
  canvas.onlostpointercapture = stop;
  canvas.onkeydown = (e) => {
    const key = e.target.dataset.card;
    if (
      !key ||
      !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
    )
      return;
    e.preventDefault();
    const groups = layout[view];
    const lane = groups.findIndex((g) => g.includes(key));
    const index = groups[lane].indexOf(key);
    const to =
      lane + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0);
    if (!groups[to]) return;
    const at =
      to !== lane
        ? groups[to].length
        : Math.max(0, index + (e.key === "ArrowUp" ? -1 : 1));
    layout[view] = move(groups, key, to, at);
    paint(key);
  };
}
