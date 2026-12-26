"use strict";

// Presets apply only when a film has no prior audience progress. They never count as plays.
const routePresets = {
  "after-last-train": { current: "a", watched: ["c", "a"] },
  "ftx-verdict": { current: "choice", watched: [] },
  "ftx-verdict:1": { current: "a", watched: ["b", "a"] },
  "ftx-verdict:2": { current: "office-choice", watched: [] },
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
  const candidate = initial?.current ?? played.at(-1) ?? watched.at(-1);
  const current = Object.hasOwn(story, candidate) ? candidate : "opening";
  const seen = [...new Set([...(saved?.seen ?? played), ...watched, current])];
  // Demo paths can be explored without making them a viewer's last playback.
  const started = saved?.current === current;
  const sameClip = started && saved.asset === story[current].asset;
  return {
    current, seen, watched, started, updatedAt: saved?.updatedAt ?? 0,
    phase: sameClip ? saved.phase : undefined,
    seconds: sameClip && Number.isFinite(saved.seconds) ? Math.max(0, saved.seconds) : 0
  };
}

// Recover the paths from older saves which contain only ending IDs or individual plays.
function storyRouteLayout(story, { current, seen = [], preview, rows }) {
  const parents = new Map();
  if (story.choice&&!story.opening.options) parents.set("choice", "opening");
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
    const children = !unknown && (story[id].options ?? (id === "opening" && story.choice ? [{ target: "choice" }] : null));
    if (children?.length) {
      const rows = children.map(({ target }, i) => visit(target, node, i));
      node.row = (rows[0] + rows.at(-1)) / 2;
    } else node.row = leaves++;
    if (rows) node.row = rows[id];
    return node.row;
  }
  visit("opening");
  if (rows) leaves = Math.max(...nodes.map(node => node.row)) + 1;
  // One fixed-size cell per scene. Leave only a short tail beyond a final dashed line.
  const columns = Math.max(...nodes.map((node) => node.depth + (node.id ? 1 : .44)));
  for (const node of nodes) {
    node.x = 100 * (node.depth + .5) / columns;
    node.y = 100 * (node.row + 0.5) / leaves;
  }
  return { nodes, leaves, columns };
}

function enableRoutePan(stage, nodes, buttons, centerFork) {
  const hint = sheet.querySelector(".route-pan-hint");
  let centeredWidth;
  let panned = false;
  function centerSelection() {
    const index = buttons.findIndex((button) => button.getAttribute("aria-pressed") === "true");
    const selected = buttons[index];
    // Keep both explored options in view when the fork fits in either orientation.
    const sibling = buttons[nodes.findIndex((node, i) => i !== index && node.parent === nodes[index].parent)];
    let x = selected.offsetLeft;
    let y = selected.offsetTop;
    if (centerFork && sibling && Math.abs(sibling.offsetLeft - x) + selected.offsetWidth <= stage.clientWidth &&
        Math.abs(sibling.offsetTop - y) + selected.offsetHeight <= stage.clientHeight) {
      x = (x + sibling.offsetLeft) / 2;
      y = (y + sibling.offsetTop) / 2;
    }
    stage.scrollLeft = x - stage.clientWidth / 2;
    stage.scrollTop = y - stage.clientHeight / 2;
    centeredWidth = stage.clientWidth;
    panned = false;
  }
  function syncViewport() {
    const overflow = stage.scrollWidth > stage.clientWidth || stage.scrollHeight > stage.clientHeight;
    hint.hidden = !overflow;
    stage.classList.toggle("can-pan", overflow);
    stage.tabIndex = overflow ? 0 : -1;
    // Follow rotation and safe-area changes without undoing a manual pan on toolbar resize.
    if (!panned || centeredWidth !== stage.clientWidth) centerSelection();
  }
  syncViewport();
  const observer = new ResizeObserver(syncViewport);
  observer.observe(stage);
  function disconnect() {
    observer.disconnect();
    sheet.removeEventListener("close", disconnect);
  }
  sheet.addEventListener("close", disconnect);

  // Touch and trackpads scroll natively. Capture a mouse drag only after it leaves tap range.
  let drag;
  stage.addEventListener("wheel", () => { panned = true; }, { passive: true });
  stage.onkeydown = () => { panned = true; };
  stage.onpointerdown = (event) => {
    panned = true;
    if (event.pointerType !== "mouse" || event.button !== 0 || !stage.classList.contains("can-pan")) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
  };
  stage.onpointermove = (event) => {
    if (event.pointerId !== drag?.id || !(event.buttons & 1)) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!stage.hasPointerCapture(event.pointerId)) {
      if (Math.hypot(dx, dy) < 5) return;
      stage.setPointerCapture(event.pointerId);
      stage.classList.add("panning");
    }
    stage.scrollLeft = drag.left - dx;
    stage.scrollTop = drag.top - dy;
  };
  stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = (event) => {
    if (event.pointerId !== drag?.id) return;
    drag = null;
    stage.classList.remove("panning");
  };
  return { centerSelection, disconnect };
}

// Changing the map's selection is a preview. Commit the new episode only on playback.
function showEpisodeRoutes(origin, scene, jumpTo) {
  const list = chapterList(origin);
  function display(item) {
    const progress = item === origin && scene ? { ...item.progress, current: scene } : item.progress;
    const jump = id => item === origin && jumpTo ? jumpTo(id) : playEpisode(item, id);
    showRoutes(item.film, item.saved, progress, jump, { list, item, origin, display });
  }
  display(origin);
}

function routeEpisodePicker({ list, item }) {
  return `<details class="route-picker">
    <summary aria-label="选集，${htmlText(editionName(item))}，${htmlText(episodeLabel(item))}">
      <span>选集</span>${htmlText(seriesName(item))} · 第 ${episodeNo(item)} 集
    </summary>
    <div class="route-options">
      ${list.map((episode,i) => `<button type="button" data-route-edition="${i}" aria-pressed="${episode === item}">
        <img src="${htmlText(episode.film.assets[episode.saved.opening.asset]?.poster || episode.film.seriesCover)}" alt="">
        <span><b>${htmlText(seriesName(episode))}</b>
          <small>${htmlText(episodeLabel(episode))}</small></span>
        ${episode === item ? icon("check") : ""}
      </button>`).join("")}
    </div>
  </details>
  <strong>${htmlText(item.saved.opening.title)}</strong>`;
}

function showRoutes(film, story, progress, onJump, picker) {
  const { current, watched, preview } = progress;
  const exhibit = !onJump;
  const { nodes, leaves, columns } = storyRouteLayout(story, progress);
  const visible = nodes.filter((node) => node.id);
  const active = visible.find((node) => node.id === current) ?? visible[0];
  const ending = (node) => typeof story[node.id].summary === "string";
  function phase(node) {
    if (node.id === "opening") return "开场";
    if (ending(node)) return "结局 " + (picker?.item.compiled?optionLetter(storyEndingIds(story).indexOf(node.id)):endLetter(node.id));
    if (!exhibit) return "第 " + node.depth + " 次选择";
    if (node === active) return "当前节点";
    return node.state === "visited" ? "支线" : "第 " + (node.depth + 1) + " 步";
  }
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
        const end = node.id ? node.x : node.x - .18 * dx;
        return `<polyline class="${node.state}" points="${pt(from.x, from.y)} ${pt(from.x + .39 * dx, from.y)} ${pt(from.x + .61 * dx, node.y)} ${pt(end, node.y)}"/>`;
      }).join("")}
    </svg>`;
  }
  function card(node) {
    const { id, x, y, state } = node;
    const poster = film.assets?.[story[id].asset]?.poster ?? film.seriesCover ?? film.cover;
    const still = story[id].still ? ninthWindowStill(story[id].still)
      : `<img alt="" draggable="false" src="${htmlText(poster)}">`;
    const hints = links.filter((edge) => edge.parent === node && !edge.id).length;
    const label = [labels[state], phase(node), story[id].title].join("，") + (hints ? "，有 " + hints + " 条未探索分支" : "");
    return `<button type="button" class="route-card ${state}"
      style="--x:${x}%;--y:${y}%" data-route-node="${id}" aria-label="${htmlText(label)}"${node === active ? ' aria-current="step"' : ""}>
      <span class="route-still">${still}<small>${phase(node)}</small></span>
      <strong>${htmlText(story[id].title)}</strong>
    </button>`;
  }
  openSheet("剧情路线", `<div class="route-map">
    <img class="route-backdrop" src="${htmlText(film.seriesCover || film.cover)}" alt="">
    <div class="route-top">${picker ? routeEpisodePicker(picker) : `<strong>${htmlText(film.title)}</strong>`}
      <small class="route-pan-hint" hidden><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 12h20m-20 0 3-3m-3 3 3 3m17-3-3-3m3 3-3 3M12 2v20m0-20-3 3m3-3 3 3m-3 17-3-3m3 3 3-3"/>
      </svg>滑动查看</small>
      <button type="button" class="route-locate" aria-label="定位当前节点" title="定位当前节点">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="7.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>
          <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none"/>
        </svg><span>定位当前节点</span>
      </button>
    </div>
    <div class="route-stage" role="region" aria-label="剧情路线图，可上下左右滑动查看">
      <div class="route-board" style="--columns:${columns};--rows:${leaves}">
        ${wires(false)}${wires(true)}
        ${visible.filter((item) => item.parent && story[item.parent.id].options).map((item) => `<span class="route-index ${item.state}" aria-hidden="true"
          style="--x:${(item.parent.x + item.x)/2}%;--y:${(item.parent.y + item.y)/2}%">${item.option + 1}</span>`).join("")}
        ${visible.map(card).join("")}
      </div>
    </div>
    <div class="route-info" aria-live="polite"></div>
  </div>`);
  const key = document.createElement("div");
  key.className = "route-legend";
  key.innerHTML = legend.map((state) => `<span class="${state}">${labels[state]}</span>`).join("");
  sheet.querySelector("#close-sheet").before(key);

  const info = sheet.querySelector(".route-info");
  const buttons = [...sheet.querySelectorAll("[data-route-node]")];
  const describe = exhibit && setupRouteExhibit(info, visible, story, current, focusNode);
  function select(node) {
    for (const [i, button] of buttons.entries()) button.setAttribute("aria-pressed", String(visible[i] === node));
    if (describe) return describe(node);
    const steps = [];
    for (let item = node; item.depth > (picker?.item.compiled?0:1); item = item.parent) {
      const label=story[item.parent.id].options?.[item.option]?.label;
      if(label)steps.unshift(label);
    }
    const clip = story[node.id];
    const unfinished = ending(node) && !preview && !watched.includes(node.id);
    const intro = film.teaser;
    const detail = unfinished ? "看完这段视频后解锁结局。" : clip.summary ?? clip.prompt ?? intro;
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
  select(active);
  const { centerSelection, disconnect } = enableRoutePan(sheet.querySelector(".route-stage"), visible, buttons, !exhibit);
  function switchMap(item) {
    disconnect();
    picker.display(item);
    sheet.querySelector(".route-picker summary").focus({ preventScroll: true });
  }
  if (picker) {
    const menu = sheet.querySelector(".route-picker");
    const map = sheet.querySelector(".route-map");
    map.onpointerdown = event => {
      if (!menu.contains(event.target)) menu.open = false;
    };
    map.onkeydown = event => {
      if (menu.open && event.key === "Escape") {
        event.preventDefault();
        menu.open = false;
        menu.querySelector("summary").focus();
      }
    };
    for (const button of menu.querySelectorAll("[data-route-edition]")) {
      button.onclick = () => switchMap(picker.list[button.dataset.routeEdition]);
    }
  }
  function focusNode(node) {
    select(node);
    info.scrollTop = 0;
    centerSelection();
  }
  sheet.querySelector(".route-locate").onclick = () => {
    if (picker && picker.item !== picker.origin) return switchMap(picker.origin);
    focusNode(active);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      buttons[visible.indexOf(active)].animate([
        { filter: "drop-shadow(0 0 14px var(--accent)) brightness(1.25)" },
        { filter: "drop-shadow(0 0 9px var(--accent-wash))" }
      ], { duration: 560, easing: "ease-out" });
    }
  };
  buttons.forEach((button, i) => {
    button.onclick = () => focusNode(visible[i]);
  });
}
