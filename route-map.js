"use strict";

// Anchor each decision between its own descendants, following the saved option order.
function storyRouteLayout(story) {
  const nodes = [];
  let leaves = 0;
  function visit(id, parent, option) {
    const node = { id, parent, option, depth: parent ? parent.depth + 1 : 0 };
    nodes.push(node);
    const children = id === "opening" ? [{ target: "choice" }] : story[id].options;
    if (children) {
      const rows = children.map(({ target }, i) => visit(target, node, i));
      node.row = (rows[0] + rows.at(-1)) / 2;
    } else node.row = leaves++;
    return node.row;
  }
  visit("opening");
  const depth = Math.max(...nodes.map((item) => item.depth));
  for (const node of nodes) {
    node.x = 11 + 78 * node.depth / depth;
    node.y = 100 * (node.row + 0.5) / leaves;
    node.mobileY = 11 + 78 * node.depth / depth;
  }
  return { nodes, leaves };
}

function showRoutes(film, story, watched, scene, onJump) {
  const { nodes, leaves } = storyRouteLayout(story);
  const active = nodes.find((node) => node.id === scene) ?? nodes[0];
  const ending = (node) => typeof story[node.id].summary === "string";
  const locked = (node) => ending(node) && !watched.includes(node.id);
  const title = (node) => locked(node) ? "结局 " + endLetter(node.id) : story[node.id].title;
  const phase = (node) => node.id === "opening" ? "开场" : ending(node)
    ? "结局 " + endLetter(node.id) : "第 " + node.depth + " 次选择";
  function pathTo(node) {
    const path = [];
    for (let item = node; item; item = item.parent) path.unshift(item);
    return path;
  }
  const known = new Set(nodes.filter((node) => watched.includes(node.id) || node === active).flatMap(pathTo));
  const links = nodes.filter((item) => item.parent);
  function wires(vertical) {
    return `<svg class="route-lines ${vertical ? "vertical" : "horizontal"}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      ${links.map((node) => {
        const from = node.parent;
        const a = vertical ? from.mobileY : from.x;
        const b = vertical ? node.mobileY : node.x;
        const pt = (x, y) => vertical ? `${y},${x}` : `${x},${y}`;
        return `<polyline data-line="${node.id}" points="${pt(a, from.y)} ${pt(a + .39 * (b - a), from.y)} ${pt(a + .61 * (b - a), node.y)} ${pt(b, node.y)}"/>`;
      }).join("")}
    </svg>`;
  }
  function card(node) {
    const { id, x, y, mobileY } = node;
    const poster = film.assets[story[id].asset]?.poster ?? film.cover;
    const label = locked(node) ? title(node) + "，未解锁" : phase(node) + "，" + title(node);
    return `<button type="button" class="route-card${ending(node) ? " finish" : ""}${locked(node) ? " locked" : ""}"
      style="--x:${x}%;--y:${y}%;--mobile-y:${mobileY}%" data-route-node="${id}" aria-label="${htmlText(label)}">
      <span class="route-still"><img alt="" src="${htmlText(poster)}">
        ${locked(node) ? icon("lock") : `<small>${phase(node)}</small>`}
      </span>
      <strong>${htmlText(title(node))}</strong>
    </button>`;
  }
  openSheet("剧情路线", `<div class="route-map" data-leaves="${leaves}">
    <img class="route-backdrop" src="${htmlText(film.cover)}" alt="">
    <div class="route-top"><strong>${htmlText(film.title)}</strong>
      <span>已解锁结局 <b>${watched.length}</b> / ${leaves}</span>
    </div>
    <div class="route-stage" role="group" aria-label="选择剧情节点查看路线">
      ${wires(false)}${wires(true)}
      ${links.filter((item) => item.parent.id !== "opening").map((item) => `<span class="route-index" data-line="${item.id}" aria-hidden="true"
        style="--x:${(item.parent.x + item.x)/2}%;--y:${(item.parent.y + item.y)/2}%;--mobile-y:${(item.parent.mobileY + item.mobileY)/2}%">${item.option + 1}</span>`).join("")}
      ${nodes.map(card).join("")}
    </div>
    <div class="route-info" aria-live="polite"></div>
  </div>`);
  const info = sheet.querySelector(".route-info");
  const buttons = [...sheet.querySelectorAll("[data-route-node]")];
  const lines = sheet.querySelectorAll("[data-line]");
  function select(node) {
    const path = pathTo(node);
    for (const [i, button] of buttons.entries()) {
      button.setAttribute("aria-pressed", String(nodes[i] === node));
      button.classList.toggle("visited", known.has(nodes[i]));
      button.classList.toggle("in-path", path.includes(nodes[i]));
    }
    for (const line of lines) {
      const target = nodes.find((entry) => entry.id === line.dataset.line);
      line.classList.toggle("visited", known.has(target));
      line.classList.toggle("in-path", path.includes(target));
    }
    const steps = path.slice(2).map(({ parent, option }) => story[parent.id].options[option].label);
    const detail = locked(node) ? "完成这条路线后解锁结局。" :
      story[node.id].summary ?? story[node.id].prompt ?? film.teaser;
    const playFrom = locked(node) ? node.parent : node;
    const action = locked(node) ? "前往选择" : ending(node) ? "重看结局" : node.id === "opening" ? "从头观看" : "从这里观看";
    info.innerHTML = `<div><h3>${locked(node) ? icon("lock") : icon(ending(node) ? "flag" : "film")}${htmlText(title(node))}${locked(node) ? " · 未解锁" : ""}</h3>
      ${steps.length ? `<div class="route-trail">${steps.map(htmlText).join(icon("right"))}</div>` : ""}
      <p>${htmlText(detail)}</p></div>
      <button class="button primary" type="button">${icon("play")}${action}</button>`;
    info.querySelector("button").onclick = () => {
      sheet.close();
      onJump(playFrom.id);
    };
  }
  buttons.forEach((button, i) => { button.onclick = () => select(nodes[i]); });
  select(active);
}
