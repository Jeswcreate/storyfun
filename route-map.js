"use strict";

// Presets apply only when a film has no prior audience progress. They never count as plays.
const routePresets = {
  "after-last-train": { current: "a", watched: ["c", "a"] },
  "fog-harbor": { current: "choice", watched: [] },
  "sunday-lost-and-found": { current: "b", watched: ["a", "b"] }
};

function restoreRouteProgress(film, story, storage, plays) {
  const saved = readLocal(storage.route, null);
  const legacy = readLocal(storage.discovered, null);
  const played = Object.values(plays).map((play) => play.node).filter((id) => Object.hasOwn(film.story, id));
  const initial = saved ?? (legacy === null && !played.length ? routePresets[film.id] : null);
  const endings = storyEndingIds(story);
  const watched = (initial?.watched ?? legacy ?? []).filter((id) => endings.includes(id));
  const current = initial?.current ?? played.at(-1) ?? watched.at(-1) ?? "opening";
  const seen = [...new Set([...(saved?.seen ?? played), ...watched, current])];
  return { current, seen, watched };
}

// Recover the paths from older saves which contain only ending IDs or individual plays.
function storyRouteLayout(story, { current, seen = [], preview }) {
  const parents = new Map([["choice", "opening"]]);
  for (const id of storyChoiceIds(story)) {
    for (const { target } of story[id].options) parents.set(target, id);
  }
  function path(id) {
    const result = new Set();
    while (id && !result.has(id)) {
      result.add(id);
      id = parents.get(id);
    }
    return result;
  }
  const active = path(current);
  const known = new Set(["opening", ...active]);
  for (const id of seen) for (const step of path(id)) known.add(step);

  // Stop at the first unseen edge. Hidden descendants don't even affect the spacing.
  const nodes = [];
  let leaves = 0;
  function visit(id, parent, option) {
    const unknown = !preview && !known.has(id);
    const state = unknown ? "unexplored" : active.has(id) ? "in-path" : preview ? "alternate" : "visited";
    const node = { id: unknown ? null : id, state, parent, option, depth: parent ? parent.depth + 1 : 0 };
    nodes.push(node);
    const children = !unknown && (id === "opening" ? [{ target: "choice" }] : story[id].options);
    if (children?.length) {
      const rows = children.map(({ target }, i) => visit(target, node, i));
      node.row = (rows[0] + rows.at(-1)) / 2;
    } else node.row = leaves++;
    return node.row;
  }
  visit("opening");
  const depth = Math.max(...nodes.map((item) => item.depth));
  const inset = depth === 1 ? 30 : depth === 2 ? 14 : 11;
  for (const node of nodes) {
    node.x = inset + (100 - 2 * inset) * node.depth / depth;
    node.y = 100 * (node.row + 0.5) / leaves;
  }
  return { nodes, leaves };
}

function showRoutes(film, story, progress, onJump) {
  const { current, watched, preview } = progress;
  const { nodes, leaves } = storyRouteLayout(story, progress);
  const visible = nodes.filter((node) => node.id);
  const active = visible.find((node) => node.id === current) ?? visible[0];
  const ending = (node) => typeof story[node.id].summary === "string";
  const phase = (node) => node.id === "opening" ? "开场" : ending(node)
    ? "结局 " + endLetter(node.id) : "第 " + node.depth + " 次选择";
  const labels = { "in-path": "当前路线", visited: "已探索", unexplored: "未探索", alternate: "其他路线" };
  const links = nodes.filter((node) => node.parent);
  const legend = Object.keys(labels).filter((state) => nodes.some((node) => node.state === state));
  // Paint shared segments of the current path above the other connectors.
  const wiresByState = [...links].sort((a, b) => legend.indexOf(b.state) - legend.indexOf(a.state));
  function wires(vertical) {
    const pt = (x, y) => vertical ? `${y},${x}` : `${x},${y}`;
    return `<svg class="route-lines ${vertical ? "vertical" : "horizontal"}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      ${wiresByState.map((node) => {
        const from = node.parent;
        const dx = node.x - from.x;
        const end = node.id ? node.x : node.x - .12 * dx;
        return `<polyline class="${node.state}" points="${pt(from.x, from.y)} ${pt(from.x + .39 * dx, from.y)} ${pt(from.x + .61 * dx, node.y)} ${pt(end, node.y)}"/>`;
      }).join("")}
    </svg>`;
  }
  function card(node) {
    const { id, x, y, state } = node;
    const poster = film.assets[story[id].asset]?.poster ?? film.cover;
    const hints = links.filter((edge) => edge.parent === node && !edge.id).length;
    const label = [labels[state], phase(node), story[id].title].join("，") + (hints ? "，有 " + hints + " 条未探索分支" : "");
    return `<button type="button" class="route-card ${state}${ending(node) ? " finish" : ""}"
      style="--x:${x}%;--y:${y}%" data-route-node="${id}" aria-label="${htmlText(label)}"${node === active ? ' aria-current="step"' : ""}>
      <span class="route-still"><img alt="" src="${htmlText(poster)}"><small>${phase(node)}</small></span>
      <strong>${htmlText(story[id].title)}</strong>
    </button>`;
  }
  openSheet("剧情路线", `<div class="route-map" data-leaves="${leaves}">
    <img class="route-backdrop" src="${htmlText(film.cover)}" alt="">
    <div class="route-top"><strong>${htmlText(film.title)}</strong>
      <span>已解锁结局 <b>${watched.length}</b> / ${storyEndingIds(story).length}</span>
    </div>
    <div class="route-stage" role="group" aria-label="选择剧情节点查看路线">
      ${wires(false)}${wires(true)}
      ${visible.filter((item) => item.depth > 1).map((item) => `<span class="route-index ${item.state}" aria-hidden="true"
        style="--x:${(item.parent.x + item.x)/2}%;--y:${(item.parent.y + item.y)/2}%">${item.option + 1}</span>`).join("")}
      ${visible.map(card).join("")}
    </div>
    <div class="route-info" aria-live="polite"></div>
  </div>`);
  const key = document.createElement("div");
  key.className = "route-legend";
  key.innerHTML = legend.map((state) => `<span class="${state}">${labels[state]}</span>`).join("");
  sheet.querySelector("#close-sheet").before(key);

  const info = sheet.querySelector(".route-info");
  const buttons = [...sheet.querySelectorAll("[data-route-node]")];
  function select(node) {
    const steps = [];
    for (let item = node; item.depth > 1; item = item.parent) {
      steps.unshift(story[item.parent.id].options[item.option].label);
    }
    for (const [i, button] of buttons.entries()) button.setAttribute("aria-pressed", String(visible[i] === node));
    const clip = story[node.id];
    const unfinished = ending(node) && !preview && !watched.includes(node.id);
    const detail = unfinished ? "看完这段视频后解锁结局。" : clip.summary ?? clip.prompt ?? film.teaser;
    const action = node.id === "opening" ? "从头观看" : ending(node) && !unfinished && !preview ? "重看结局" : "从这里观看";
    info.innerHTML = `<div><h3>${icon(ending(node) ? "flag" : "film")}${htmlText(clip.title)}</h3>
      ${steps.length ? `<div class="route-trail">${steps.map(htmlText).join(icon("right"))}</div>` : ""}
      <p>${htmlText(detail)}</p></div>
      <button class="button primary" type="button">${icon("play")}${action}</button>`;
    info.querySelector("button").onclick = () => {
      sheet.close();
      onJump(node.id);
    };
  }
  buttons.forEach((button, i) => { button.onclick = () => select(visible[i]); });
  select(active);
}
