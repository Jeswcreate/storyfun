"use strict";

const nodeMeta = {
  opening: { type: "开场", icon: "film" },
  choice: { type: "选择节点", icon: "branch" },
  "train-choice": { type: "选择节点", icon: "branch" },
  "office-choice": { type: "选择节点", icon: "branch" },
  a: { type: "结局 A", icon: "flag" },
  b: { type: "结局 B", icon: "flag" },
  c: { type: "结局 C", icon: "flag" },
  d: { type: "结局 D", icon: "flag" }
};

function storyNodeMeta(id) {
  return nodeMeta[id] ?? { type: "新增节点", icon: "branch" };
}

function appendStoryNode(draft, parent, crewId) {
  const prefix = parent ? "branch-" : "node-";
  let sequence = 1;
  while (Object.hasOwn(draft, prefix + sequence)) sequence++;
  const id = prefix + sequence;
  draft[id] = { title: "", asset: "", crewId, creator: demoWallet.address, ...(parent ? { parent } : { standalone: true }) };
  return id;
}

const expandedDesktopNodes = {
  opening: [138, 328], choice: [424, 328],
  "train-choice": [710, 166], "office-choice": [710, 486],
  a: [996, 88], c: [996, 245], b: [996, 407], d: [996, 565]
};

const expandedMobileNodes = {
  opening: [210, 85], choice: [210, 291],
  "train-choice": [105, 538], "office-choice": [315, 538],
  a: [105, 751], c: [105, 978], b: [315, 751], d: [315, 978]
};
const mobileBranchStart = 1170;

const compactDesktopNodes = { opening: [153, 260], choice: [480, 260], a: [806, 130], b: [806, 390] };
const compactMobileNodes = { opening: [210, 88], choice: [210, 291], a: [101, 530], b: [319, 530] };

function graphLayout(width, height, graphWidth, graphHeight, zoom, inset, fitHeight = true, minFit = 0) {
  const margin = graphWidth === 420 ? 10 : 20;
  const fit = Math.min(1, (width - 2 * margin) / graphWidth, fitHeight ? (height - 2 * margin) / graphHeight : 1);
  const scale = Math.max(fit, minFit) * zoom / 100;
  const extentWidth = Math.ceil(Math.max(width, graphWidth * scale + 2 * margin + inset));
  const extentHeight = Math.ceil(Math.max(height, graphHeight * scale + 2 * margin));
  return { width, height, graphWidth, scale, extentWidth, extentHeight, centerX: (extentWidth - inset) / 2, centerY: extentHeight / 2, inset };
}

// 剧情提案只在制作画布连线，不向公开剧情的 options 追加未上线的选项。
function proposalLayout(ids, source, expanded, mobile) {
  const positions = new Map();
  if (!ids.length) return { positions, height: 0, wires: "" };
  const base = expanded ? (mobile ? expandedMobileNodes : expandedDesktopNodes)
                        : (mobile ? compactMobileNodes : compactDesktopNodes);
  const [x, y] = base[source];
  const width = mobile ? 420 : expanded ? 1152 : 960;
  const columns = mobile ? 2 : 4;
  const rows = Math.ceil(ids.length / columns);
  const step = 156;
  const height = rows * step + (mobile ? 48 : 0);
  const firstY = mobile ? y + (nodeMeta[source].icon === "flag" ? 76 : 110) + 110 : 68;
  const rootY = mobile ? y : y + height;
  const stem = width / 2;
  const direction = mobile ? 1 : -1;
  const rail = row => firstY + row * step - direction * 78;
  const nearest = rail(mobile ? 0 : rows - 1);
  const route = [`M${x} ${rootY} V${nearest}`];
  // 换行时沿中间留白延伸，不穿过上一排的卡片。
  if (rows > 1) route.push(`M${stem} ${nearest} V${rail(mobile ? rows-1 : 0)}`);
  const ends = [];
  for (let row = 0; row < rows; row++) {
    const start = mobile ? row * columns : ids.length - (rows - row) * columns;
    const slice = ids.slice(Math.max(0, start), start + columns);
    const pitchY = firstY + row * step;
    const gap = mobile ? 210 : Math.min(260, width / columns);
    const center = mobile || rows > 1 ? stem : Math.max(120 + gap * (slice.length - 1) / 2,
      Math.min(x, width - 120 - gap * (slice.length - 1) / 2));
    const xs = slice.map((_, i) => center + (i - (slice.length - 1) / 2) * gap);
    const anchor = rail(row) === nearest ? x : stem;
    const edge = pitchY - direction * 55;
    route.push(`M${Math.min(anchor,...xs)} ${rail(row)} H${Math.max(anchor,...xs)}`);
    slice.forEach((id, i) => {
      positions.set(id, [xs[i], pitchY]);
      route.push(`M${xs[i]} ${rail(row)} V${edge}`);
      ends.push(`<circle cx="${xs[i]}" cy="${edge}" r="3"/>`);
    });
  }
  const bottom = Math.max(rootY, firstY + step * rows);
  const wires = `<svg data-source="${source}" class="wires proposal-wires wires-${mobile?"mobile":"desktop"}" aria-hidden="true"
    style="width:${width}px;height:${bottom}px" viewBox="0 0 ${width} ${bottom}">
    <path d="${route.join(" ")}"/>${ends.join("")}
  </svg>`;
  return { positions, height, wires, sourceY: y };
}

function renderStudio(main, state) {
  const { film } = state;
  const access = projectEditAccess(film);
  const { canEdit } = access;
  const browsing = !activeCrewRole(state);
  const canChangeStory = teamPermission(film, state.team, "script", "video");
  const hasPreview = !film.localProject && !film.preproduction;
  const mediaAssets = film.assets;
  const abort = new AbortController();
  let selected = null;
  let zoom = state.zoom ?? 100;
  let layout;
  const draft = canEdit ? state.draft : state.saved;
  const choices = storyChoiceIds(draft);
  const endings = storyEndingIds(draft);
  const addedBranches = Object.keys(draft).filter((id) => draft[id].parent === "a");
  const expanded = choices.length > 1;
  const isProposal = id => state.elections[id]?.proposal && !state.saved[id]?.asset;
  const loose = Object.keys(draft).filter(id => draft[id].standalone);
  // 当前每部示例剧各有一个征集新走向的节点，原案和用户追加的提案共用相同的来源。
  const source = loose.map(id => state.elections[id]?.proposal?.sourceNode)
    .find(id => id && draft[id] && (expanded ? expandedDesktopNodes : compactDesktopNodes)[id]);
  const pitches = source && draft[source] ? loose.filter(id => isProposal(id) && state.elections[id].proposal.sourceNode === source) : [];
  const desktopDeck = proposalLayout(pitches, source, expanded, false);
  const mobileDeck = proposalLayout(pitches, source, expanded, true);
  const standaloneNodes = loose.filter(id => !desktopDeck.positions.has(id));
  const customLayout = expanded || film.localProject || loose.length > 0;
  const showBranchCreate = expanded && !!extraSeries[film.id];
  main.innerHTML = `
    <div class="studio-page page">
      ${detailBar("studio-list", "返回项目列表", "项目详情")}
      <div class="studio-heading">
        <div>
          <h1>${htmlText(film.title)}</h1>
          <p>${icon("branch")}协作工作区${film.preproduction ? " · 剧情草稿" : ""}</p>
          ${film.localProject ? `<p class="studio-project-synopsis">${htmlText(film.synopsis)}</p>` : ""}
          ${renderProjectAccess(access)}
        </div>
        <div class="actions">
          ${crewControls(state, "collab")}
          <button id="save-story" class="button outline" type="button"${canChangeStory ? "" : " disabled"}>${icon("save")}保存更改</button>
          ${hasPreview ? `<button id="preview" class="button primary" type="button">${icon("play")}预览作品</button>` : ""}
        </div>
      </div>
      ${crewToolbar(state)}
      <section class="studio-panel canvas-panel" aria-labelledby="canvas-title">
        <div class="panel-heading">
          <h2 id="canvas-title">${icon("branch")}剧情分支</h2>
          <div class="canvas-meta${pitches.length?" has-pitches":""}">
            <span id="save-status" role="status"></span>
            ${pitches.length ? '<button type="button" class="canvas-count" title="回到开场" aria-controls="graph"></button>' : '<span class="canvas-count"></span>'}
            ${pitches.length ? '<button type="button" class="proposal-jump" title="定位剧情提案" aria-controls="graph"></button>' : ""}
          </div>
        </div>
        <div class="workspace${expanded ? " expanded-story" : ""}">
          <div class="canvas-window" tabindex="0" aria-label="剧情分支画布">
            <div class="graph-extent"><div class="graph${customLayout ? " graph-multi" : ""}" id="graph"></div></div>
          </div>
          <div class="zoom-controls" aria-label="画布缩放">
            <button class="icon-button" type="button" id="zoom-out" aria-label="缩小画布">${icon("minus")}</button>
            <button type="button" id="zoom-reset" aria-label="重置画布缩放">100%</button>
            <button class="icon-button" type="button" id="zoom-in" aria-label="放大画布">${icon("plus")}</button>
          </div>
          <span class="canvas-summary">${choices.length} 个选择 · ${endings.length} 个结局</span>
          ${showBranchCreate ? `<span class="branch-cost-tooltip" id="branch-create-cost" role="tooltip" hidden>免费创建剧情分支草稿</span>` : ""}
          <aside class="inspector" id="inspector" aria-labelledby="inspector-title" hidden>
            <div class="panel-heading">
              <h2 id="inspector-title" tabindex="-1">${icon(browsing ? "lock" : "sliders")}${browsing ? "节点详情 · 只读" : "节点设置"}</h2>
              <button class="icon-button" id="close-inspector" type="button" aria-label="关闭节点设置">${icon("close")}</button>
            </div>
            <form id="node-form"></form>
          </aside>
        </div>
      </section>
      <footer class="site-footer"><span>StoryFun</span><span>互动短片编辑台</span></footer>
    </div>`;
  const refreshRole = () => renderPage(activePage, true, selected);
  bindCrewToolbar(main, state, null, refreshRole);
  const workspace = main.querySelector(".workspace");
  const canvas = main.querySelector(".canvas-window");
  const extent = main.querySelector(".graph-extent");
  const graph = main.querySelector("#graph");
  const inspector = main.querySelector("#inspector");
  const form = main.querySelector("#node-form");
  const save = main.querySelector("#save-story");
  const status = main.querySelector("#save-status");
  const nodeCount = main.querySelector(".canvas-count");
  const reset = main.querySelector("#zoom-reset");
  const zoomOut = main.querySelector("#zoom-out");
  const zoomIn = main.querySelector("#zoom-in");
  const branchCost = showBranchCreate ? main.querySelector("#branch-create-cost") : null;
  let branchCreateButton;

  function positionBranchCost() {
    const canvasBounds = workspace.getBoundingClientRect();
    const buttonBounds = branchCreateButton.getBoundingClientRect();
    if (buttonBounds.bottom < canvasBounds.top || buttonBounds.top > canvasBounds.bottom ||
        buttonBounds.right < canvasBounds.left || buttonBounds.left > canvasBounds.right) {
      branchCost.hidden = true;
      return;
    }

    const gap = 8;
    const after = buttonBounds.right - canvasBounds.left + gap;
    const before = buttonBounds.left - canvasBounds.left - branchCost.offsetWidth - gap;
    const left = after + branchCost.offsetWidth <= canvasBounds.width - gap ? after : Math.max(gap, before);
    const center = buttonBounds.top - canvasBounds.top + (buttonBounds.height - branchCost.offsetHeight) / 2;
    const top = Math.max(gap, Math.min(center, canvasBounds.height - branchCost.offsetHeight - gap));
    branchCost.style.left = left + "px";
    branchCost.style.top = top + "px";
  }

  function bindBranchCreate() {
    branchCreateButton = graph.querySelector("#branch-create");
    branchCost.hidden = true;
    function showCost() {
      branchCost.hidden = false;
      positionBranchCost();
    }
    branchCreateButton.onpointerenter = (event) => { if (event.pointerType !== "touch") showCost(); };
    branchCreateButton.onpointerleave = (event) => {
      if (event.pointerType !== "touch" && !branchCreateButton.matches(":focus-visible")) branchCost.hidden = true;
    };
    branchCreateButton.onfocus = showCost;
    branchCreateButton.onblur = () => { branchCost.hidden = true; };
    branchCreateButton.onclick = () => {
      if (!teamPermission(film, state.team, "script", "video")) {
        branchCost.hidden = true;
        showCrewRoles(state, {
          allowed: ["script", "video"], reason: "以编剧或制作身份创建分支。",
          done: () => {
            if (teamPermission(film, state.team, "script", "video")) {
              renderPage(activePage, true, appendStoryNode(draft, "a",currentCrew(state.team).id));
            }
          }
        });
        return;
      }

      const id = appendStoryNode(draft, "a",currentCrew(state.team).id);
      addedBranches.push(id);
      drawGraph();
      resizeGraph(true);
      updateDirty();
      selectNode(id);
      form.elements.title.focus({ preventScroll: true });
    };
  }

  function resizeGraph(keepCenter = false) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width <= 40 || height <= 40) return;
    const styles = getComputedStyle(workspace);
    const inset = inspector.hidden ? 0 : parseFloat(styles.getPropertyValue("--inspector-inset")) || 0;
    const minFit = parseFloat(styles.getPropertyValue("--min-graph-fit")) || 0;
    const verticalGraph = graph.offsetWidth === 420 || standaloneNodes.length > 0 || pitches.length > 4;
    const focusX = keepCenter && layout
      ? (canvas.scrollLeft + (layout.width - layout.inset) / 2 - layout.centerX) / layout.scale : 0;
    const focusY = keepCenter && layout
      ? (canvas.scrollTop + layout.height / 2 - layout.centerY) / layout.scale : 0;
    // Keep the original focus for a round trip unless the user panned in between.
    const rotated = keepCenter && layout && (layout.graphWidth === 420) !== (graph.offsetWidth === 420);
    const previousFocus = keepCenter && layout && Math.abs(canvas.scrollLeft - layout.left) < 2 &&
      Math.abs(canvas.scrollTop - layout.top) < 2 ? layout.previousFocus : null;
    const distance = ({ x, y }) => Math.hypot(x - focusX, y - focusY);
    const anchor = rotated && !previousFocus && layout.nodes.reduce((best, node) =>
      !best || distance(node) < distance(best) ? node : best, null);
    layout = graphLayout(width, height, graph.offsetWidth, graph.offsetHeight, zoom, inset, !verticalGraph, minFit);
    extent.style.width = layout.extentWidth + "px";
    extent.style.height = layout.extentHeight + "px";
    graph.style.left = layout.centerX + "px";
    graph.style.top = layout.centerY + "px";
    graph.style.setProperty("--graph-scale", layout.scale);
    layout.nodes = Array.from(graph.querySelectorAll("[data-node]"), card => ({
      id: card.dataset.node,
      x: card.offsetLeft + (customLayout ? 0 : card.offsetWidth / 2) - graph.offsetWidth / 2,
      y: card.offsetTop - graph.offsetHeight / 2
    }));
    layout.previousFocus = rotated ? { x: focusX, y: focusY } : previousFocus;
    const target = rotated && (previousFocus || layout.nodes.find(node => node.id === anchor?.id));
    canvas.scrollLeft = minFit && !keepCenter ? 0 : layout.centerX + (target?.x ?? focusX) * layout.scale - (width - inset) / 2;
    canvas.scrollTop = verticalGraph && !keepCenter ? 0 : layout.centerY + (target?.y ?? focusY) * layout.scale - height / 2;
    if (!keepCenter && pitches.length && inspector.hidden && (minFit || graph.offsetWidth === 420)) showPitchArea();
    layout.left = canvas.scrollLeft;
    layout.top = canvas.scrollTop;
    if (branchCost && !branchCost.hidden) positionBranchCost();
  }

  function setZoom(value, keepCenter = true) {
    zoom = value;
    state.onZoom(value);
    reset.textContent = value + "%";
    reset.setAttribute("aria-label", "当前缩放 " + value + "%，重置为 100%");
    zoomOut.disabled = value === 50;
    zoomIn.disabled = value === 200;
    resizeGraph(keepCenter);
  }

  function showPitchArea() {
    const mobile = graph.offsetWidth === 420;
    const ids = [source,...pitches];
    const area = layout.nodes.filter(n => ids.includes(n.id));
    const xs = area.map(n => n.x);
    const top = Math.min(...area.map(n => n.y - (n.id === source ? (draft[source].options ? 108 : 78) : 55)));
    canvas.scrollTop = layout.centerY + top * layout.scale - 18;
    const sourceX = area.find(n => n.id === source).x;
    const span = (Math.max(...xs) - Math.min(...xs) + (mobile ? 176 : 218)) * layout.scale;
    const focusX = span > layout.width ? sourceX : (Math.min(...xs)+Math.max(...xs))/2;
    canvas.scrollLeft = layout.centerX + focusX * layout.scale - (layout.width-layout.inset)/2;
  }
  if (pitches.length) {
    nodeCount.onclick = () => {
      closeInspector(false);
      const opening = layout.nodes.find(n => n.id === "opening");
      canvas.scrollLeft = layout.centerX + opening.x * layout.scale - layout.width / 2;
      canvas.scrollTop = layout.centerY + opening.y * layout.scale - layout.height / 2;
      canvas.focus({preventScroll:true});
      workspace.scrollIntoView({block:"nearest"});
    };
    const jump = main.querySelector(".proposal-jump");
    jump.onclick = () => {
      closeInspector(false);
      showPitchArea();
      canvas.focus({preventScroll:true});
      workspace.scrollIntoView({block:"nearest"});
    };
  }

  function expandedPosition(id, mobile) {
    const index = addedBranches.indexOf(id);
    const [x, y] = index >= 0 ? (mobile ? [105, mobileBranchStart + index * 157] : [1276, 88 + index * 157])
      : (mobile ? expandedMobileNodes : expandedDesktopNodes)[id];
    return [x, y + (mobile && y > mobileDeck.sourceY ? mobileDeck.height : 0)];
  }

  function graphPosition(id) {
    if (!customLayout) return "";
    function position(mobile) {
      const deck = mobile ? mobileDeck : desktopDeck;
      if (deck.positions.has(id)) return deck.positions.get(id);
      const index = standaloneNodes.indexOf(id);
      if (index >= 0) {
        const columns = mobile ? 2 : 3;
        const top = film.localProject ? 0 : baseGraphSize(mobile)[1] + deck.height;
        return [(mobile ? 105 : 153) + (index % columns) * (mobile ? 210 : 286), top + 88 + Math.floor(index / columns) * 157];
      }
      const [x,y] = expanded ? expandedPosition(id,mobile) : (mobile ? compactMobileNodes : compactDesktopNodes)[id];
      return [x, y + (mobile ? 0 : deck.height)];
    }
    const [desktopX, desktopY] = position(false);
    const [mobileX, mobileY] = position(true);
    return ` style="--desktop-x:${desktopX}px;--desktop-y:${desktopY}px;--mobile-x:${mobileX}px;--mobile-y:${mobileY}px"`;
  }

  function expandedCanvasSize(mobile) {
    const count = addedBranches.length;
    if (mobile) return [420, count ? mobileBranchStart + 90 + (count - 1) * 157 : expandedMobileNodes.c[1] + 90];
    return [count ? 1410 : 1152, Math.max(656, 178 + (count - 1) * 157)];
  }

  function baseGraphSize(mobile) {
    return expanded ? expandedCanvasSize(mobile) : mobile ? [420, 624] : [960, 520];
  }

  function graphSize(mobile) {
    const [width, baseHeight] = baseGraphSize(mobile);
    const extraHeight = Math.ceil(standaloneNodes.length / (mobile ? 2 : 3)) * 157;
    return [width, film.localProject ? Math.max(260, extraHeight + 32) : baseHeight + extraHeight + (mobile ? mobileDeck : desktopDeck).height];
  }

  function card(id) {
    const node = draft[id];
    const pitch = state.elections[id]?.proposal;
    if (isProposal(id)) {
      const phase = pitch.phase === "voting" ? "voting" : pitch.outcome === "winner" ? "passed" : "held";
      const from = pitchSource(state,pitch) || draft[node.parent]?.title;
      return `<a class="node-card proposal-node${selected === id ? " selected" : ""}" data-phase="${phase}" data-source="${htmlText(pitch.sourceNode || node.parent || "")}"
          href="${productionHash(film,id)}" data-route data-node="${id}"${graphPosition(id)}
          title="${htmlText((from ? "接在「"+from+"」之后 · " : "") + pitchText(state,pitch))}">
        <span class="proposal-meta"><span>${icon("branch")}剧情提案</span><b>${pitchStatus(pitch)}</b></span>
        <strong data-card-title>${htmlText(node.title || pitch.title)}</strong>
        <span class="proposal-crew">${icon("people")}<span>${htmlText(pitch.crew || "提案剧组")}</span></span>
      </a>`;
    }
    const meta = storyNodeMeta(id);
    const asset = mediaAssets[node.asset];
    const poster = asset?.poster ?? film.seriesCover ?? film.cover;
    const stage = state.team.data.nodes[id]?.stage;
    const versions = (state.production[id]?.versions.length ?? 0) + (asset && !state.elections[id]?.current ? 1 : 0);
    const versionLabel = versions > 1 ? `<span class="stage-label node-version-count">${versions} 个版本</span>` : "";
    return `
      <a class="node-card node-${id} ${selected === id ? "selected" : ""}" href="${productionHash(film, id)}" data-route data-node="${id}"${graphPosition(id)}>
        <span class="node-kind">${icon(meta.icon)}${meta.type}${stage ? `<span class="stage-label" data-stage="${stage}">${nodeStages[stage].label}</span>` : versionLabel}</span>
        <span class="node-visual">
          ${(node.parent || node.standalone) && !asset ? `<span class="node-placeholder">${icon("film")}等待选片</span>` : `<img src="${poster}" alt="">`}
          ${asset ? '<span class="current-branch-label node-current-branch">当前分支视频</span><span class="node-duration">' + mediaTime(asset.duration) + '</span>' : ""}
        </span>
        <span class="node-info">
          <strong data-card-title>${htmlText(node.title || "未命名节点")}</strong>
          ${node.options
            ? '<span class="node-options">' + node.options.map((option, index) => '<span><b>' + optionLetter(index) + '</b><span data-card-option="' + index + '">' + htmlText(option.label || "未命名选项") + '</span></span>').join("") + '</span>'
            : ""}
        </span>
      </a>`;
  }

  function connectionLabels() {
    return endings.map((id) => `<span class="edge-label edge-${id}" aria-hidden="true">${optionLetter(draft.choice.options.findIndex((option) => option.target === id))}</span>`).join("");
  }

  function expandedWires(mobile) {
    const links = [["opening", "choice"], ...choices.flatMap((id) => draft[id].options.map(({ target }) => [id, target])),
      ...addedBranches.map((id) => [draft[id].parent, id])];
    const paths = links.map(([from, to]) => {
      const [fromX, fromY] = expandedPosition(from, mobile);
      const [toX, toY] = expandedPosition(to, mobile);
      const added = Boolean(draft[to].parent);
      const wireClass = isProposal(to) ? "branch-draft-wire proposal-link" : "branch-draft-wire";
      if (!mobile) {
        const start = fromX + 109;
        const end = toX - 109;
        const middle = (start + end) / 2;
        return `<path${added ? ` class="${wireClass}"` : ""} d="M${start} ${fromY} C${middle} ${fromY} ${middle} ${toY} ${end} ${toY}"/>`;
      }
      if (added) return `<path class="${wireClass}" d="M${fromX - 88} ${fromY} H8 V${toY} H${toX - 88}"/>`;
      // 手机端提案占据两层正片之间的空间，主线从两侧绕行。
      if (mobileDeck.height && fromY === mobileDeck.sourceY && toY > fromY) {
        const sign = toX < 210 ? -1 : 1;
        const side = 210 + sign * 203;
        const start = fromY + 40;
        const turn = toY - (draft[to].options ? 120 : 94);
        if (to === "c" || to === "d") return `<path d="M${side} ${expandedPosition("a",true)[1] - 100} V${toY} H${toX}"/>`;
        return `<path d="M${fromX} ${start} H${side - sign*6} q${sign*6} 0 ${sign*6} 6 V${turn-6}
          q0 6 ${-sign*6} 6 H${toX+sign*6} q${-sign*6} 0 ${-sign*6} 6 V${toY}"/>`;
      }
      const start = fromY + (draft[from].options ? 88 : 64);
      const end = toY - (draft[to].options ? 88 : 64);
      if (to === "c" || to === "d") {
        const side = toX < 210 ? 8 : 412;
        const turn = (start + expandedPosition("a",true)[1] - 64) / 2;
        return `<path d="M${fromX} ${start} V${turn - 4} Q${fromX} ${turn} ${fromX + (side < fromX ? -4 : 4)} ${turn} H${side} V${toY} H${toX}"/>`;
      }
      const middle = (start + end) / 2;
      return `<path d="M${fromX} ${start} C${fromX} ${middle} ${toX} ${middle} ${toX} ${end}"/>`;
    });
    const [width, baseHeight] = expandedCanvasSize(mobile);
    const height = baseHeight + (mobile ? mobileDeck.height : 0);
    return `<svg class="wires wires-${mobile ? "mobile" : "desktop"}" viewBox="0 0 ${width} ${height}"
      style="height:${height}px;top:${mobile ? 0 : desktopDeck.height}px" aria-hidden="true">${paths.join("")}</svg>`;
  }

  function drawGraph() {
    const ids = Object.keys(draft);
    if (pitches.length) {
      const live = ids.filter(id => state.saved[id]?.asset).length;
      const count = ids.filter(isProposal).length;
      const drafts = ids.length - live - count;
      nodeCount.textContent = "已上线 " + live + (drafts ? " · 草稿 " + drafts : "");
      main.querySelector(".proposal-jump").textContent = "提案 " + count;
    } else nodeCount.textContent = ids.length + " 个节点";
    if (customLayout) {
      const [width, height] = graphSize(false);
      graph.style.setProperty("--expanded-width", width + "px");
      graph.style.setProperty("--proposal-offset", desktopDeck.height + "px");
      graph.style.setProperty("--expanded-height", height + "px");
      graph.style.setProperty("--expanded-mobile-height", graphSize(true)[1] + "px");
    }
    if (film.localProject) {
      graph.innerHTML = standaloneNodes.length ? standaloneNodes.map(card).join("") : '<p class="canvas-empty">暂无故事节点，可从「发起创作」添加。</p>';
      return;
    }
    if (expanded) {
      graph.innerHTML = `${expandedWires(false)}${expandedWires(true)}${desktopDeck.wires}${mobileDeck.wires}
        ${Object.keys(draft).map((id) => card(id) +
        (showBranchCreate && id === "a" ? `<button class="icon-button branch-create-button" id="branch-create" type="button" aria-label="创建剧情分支" ${canChangeStory ? "" : 'aria-haspopup="dialog"'} aria-describedby="branch-create-cost"${graphPosition(id)}>${icon("plus")}</button>` : "")).join("")}`;
      if (showBranchCreate) bindBranchCreate();
      return;
    }
    graph.innerHTML = `
      <svg class="wires wires-desktop" viewBox="0 0 960 520"${customLayout ? ` style="height:520px;top:${desktopDeck.height}px"` : ""} aria-hidden="true">
        <path d="M269 260H365M595 260H611C654 260 630 130 679 130H692M595 260H611C654 260 630 390 679 390H692"/>
        <circle cx="269" cy="260" r="4"/><circle cx="595" cy="260" r="4"/>
      </svg>
      <svg class="wires wires-mobile" viewBox="0 0 420 624"${customLayout ? ' style="height:624px"' : ""} aria-hidden="true">
        <path d="M210 152V221M210 365V401Q210 419 191 419H119Q101 419 101 437V472M210 365V401Q210 419 229 419H301Q319 419 319 437V472"/>
      </svg>
      ${connectionLabels()}${desktopDeck.wires}${mobileDeck.wires}
      ${["opening", "choice", ...endings, ...loose].map(card).join("")}`;
  }

  function targetSelect(index, target, disabled) {
    const destinations = editionStory(film,state.edition)[selected].options;
    return `<select aria-label="选项 ${optionLetter(index)} 指向的节点" name="target-${index}"${disabled}>${destinations.map(({ target: id }) => `
      <option value="${id}" ${id === target ? "selected" : ""}>${nodeMeta[id].type} · ${htmlText(draft[id].title)}</option>`).join("")}</select>`;
  }

  function mayEditField(id, field) {
    const node = draft[id];
    const stage = nodeStage(state.team, id, node);
    if (stage === "review" || stage === "approved") return false;
    if (field === "title" && (node.parent || node.standalone)) return teamPermission(film, state.team, "script", "video");
    return teamPermission(film, state.team, "script");
  }

  function drawForm() {
    const node = draft[selected];
    const meta = storyNodeMeta(selected);
    const added = node.parent || node.standalone;
    const scriptEditable = mayEditField(selected, "prompt");
    const readOnly = scriptEditable ? "" : " readonly";
    const disabled = scriptEditable ? "" : " disabled";
    const asset = mediaAssets[node.asset];
    const media = asset ? `<button class="asset-preview" id="asset-preview" type="button">
        <img src="${asset.poster}" alt="">
        <span>${icon("play")}当前分支视频</span>
      </button>` : "";
    form.innerHTML = `
      <a class="button outline" href="${productionHash(film, selected)}" data-route>${icon("film")}打开视频制作画布</a>
      ${browsing ? '<button type="button" class="button outline" id="join-node" aria-haspopup="dialog">选择剧组参与创作</button>' : ""}
      <div class="node-type"><span>节点类型</span><span class="type-value">${icon(meta.icon)}${meta.type}</span></div>
      ${added?proposalControl(state,selected):""}
      ${renderTeamWorkflow(state, selected)}
      <label class="field"><span>节点名称</span><input name="title" maxlength="28"${added ? ' placeholder="未命名节点"' : " required"}${mayEditField(selected, "title") ? "" : " readonly"} value="${htmlText(node.title)}"></label>
      ${media}
      ${node.options ? `
        <label class="field"><span>选择提示</span><textarea name="prompt" required rows="2" maxlength="70"${readOnly}>${htmlText(node.prompt)}</textarea></label>
        <div class="options-form">
          <h3>选项设置</h3>
          ${node.options.map((option, index) => `
            <div class="branch-field">
              <label class="field"><span>选项 ${optionLetter(index)}</span><input name="label-${index}" required maxlength="28"${readOnly} value="${htmlText(option.label)}"></label>
              <span class="branch-arrow">${icon("right")}</span>
              ${targetSelect(index, option.target, disabled)}
            </div>`).join("")}
        </div>
        ${selected === "choice" ? `<button class="text-button assistant-link" id="suggest" type="button"${disabled}>${icon("spark")}AI 建议</button>` : ""}
      ` : ""}
      ${node.summary !== undefined ? `<label class="field"><span>结局简介</span><textarea name="summary" required rows="3" maxlength="120"${readOnly}>${htmlText(node.summary)}</textarea></label>` : ""}`;
    if(added)bindProposal(form,state,selected);
    if (browsing) form.querySelector("#join-node").onclick = () => showCrewRoles(state, { node:selected,done:refreshRole });
    const assetButton = form.querySelector("#asset-preview");
    if (assetButton) assetButton.onclick = () => state.onAsset(draft[selected].asset);
    const suggestButton = form.querySelector("#suggest");
    if (scriptEditable && suggestButton) suggestButton.onclick = () => state.onSuggest((suggestion) => {
      if (!mayEditField("choice", "prompt")) return;
      draft.choice.prompt = suggestion.prompt;
      draft.choice.options[0].label = suggestion.labels[0];
      draft.choice.options[1].label = suggestion.labels[1];
      form.elements.prompt.value = suggestion.prompt;
      form.elements["label-0"].value = suggestion.labels[0];
      form.elements["label-1"].value = suggestion.labels[1];
      drawGraph();
      updateDirty();
    });
  }

  function updateDirty(message) {
    if (!canEdit) {
      status.innerHTML = icon("lock") + (access.balance === null ? "未连接钱包 · 只读" : "持仓不足 · 只读");
      save.disabled = true;
      return;
    }
    const dirty = JSON.stringify(draft) !== JSON.stringify(state.draftBase);
    status.innerHTML = message || (dirty ? "未保存的更改" : icon("check") + "已保存");
    save.disabled = !dirty || !canChangeStory;
  }

  function edit(event) {
    const { name, value } = event.target;
    if (!selected || !mayEditField(selected, name)) return;
    const node = draft[selected];
    if (name.startsWith("target-")) {
      const index = Number(name.slice(-1));
      if (node.options[index].target === value || !film.story[selected].options.some((option) => option.target === value)) return;
      const other = node.options[1 - index];
      other.target = node.options[index].target;
      node.options[index].target = value;
      form.elements["target-" + (1 - index)].value = other.target;
      drawGraph();
    } else if (name.startsWith("label-")) {
      const index = Number(name.slice(-1));
      node.options[index].label = value;
      graph.querySelector('[data-node="' + selected + '"] [data-card-option="' + index + '"]').textContent = value || "未命名选项";
    } else if (["title", "prompt", "summary"].includes(name)) {
      node[name] = value;
      if (name === "title") graph.querySelector('[data-node="' + selected + '"] [data-card-title]').textContent = value || "未命名节点";
    }
    if (teamPermission(film, state.team, "script")) {
      node.writer = state.team.memberId;
      node.writerCrewId = currentCrew(state.team).id;
    }
    updateDirty();
  }

  function updateSelection() {
    for (const node of graph.querySelectorAll("[data-node]")) {
      const active = node.dataset.node === selected;
      node.classList.toggle("selected", active);
    }
  }

  function selectNode(id, focus = false) {
    if (selected !== id) {
      const opened = inspector.hidden;
      selected = id;
      inspector.hidden = false;
      updateSelection();
      drawForm();

      if (opened) resizeGraph();
      if (layout) {
        const card = graph.querySelector('[data-node="' + id + '"]').getBoundingClientRect();
        const viewport = canvas.getBoundingClientRect();
        const left = viewport.left + 10;
        const right = viewport.left + canvas.clientWidth - layout.inset - 10;
        const top = viewport.top + 10;
        const bottom = viewport.top + canvas.clientHeight - 57;
        if (card.right > right) canvas.scrollLeft += card.right - right;
        else if (card.left < left) canvas.scrollLeft -= left - card.left;
        if (card.bottom > bottom) canvas.scrollTop += card.bottom - bottom;
        else if (card.top < top) canvas.scrollTop -= top - card.top;
      }
    }
    if (focus) main.querySelector("#inspector-title").focus({ preventScroll: true });
    if (layout?.inset === 0) {
      requestAnimationFrame(() => {
        if (inspector.isConnected && !inspector.hidden) workspace.scrollIntoView({ block: "nearest" });
      });
    }
  }

  function closeInspector(returnFocus) {
    if (inspector.hidden) return;
    const previous = selected;
    inspector.hidden = true;
    selected = null;
    updateSelection();
    resizeGraph(true);
    if (returnFocus) graph.querySelector('[data-node="' + previous + '"]').focus({ preventScroll: true });
  }

  function validDraft() {
    const missing = Object.entries(draft).find(([, node]) =>
      !node.parent && !node.standalone && (!node.title.trim() || (node.options && (!node.prompt.trim() || node.options.some(({ label }) => !label.trim()))) ||
        (node.summary !== undefined && !node.summary.trim())));
    if (!missing) return true;
    selectNode(missing[0]);
    for (const field of form.querySelectorAll("[required]")) if (!field.value.trim()) field.value = "";
    form.reportValidity();
    return false;
  }

  canvas.onclick = (event) => {
    if (branchCost) {
      if (event.target.closest("#branch-create")) return;
      branchCost.hidden = true;
    }
    if (!event.target.closest("[data-node]")) closeInspector(false);
  };
  if (branchCost) canvas.addEventListener("scroll", () => { if (!branchCost.hidden) positionBranchCost(); });
  main.querySelector("#close-inspector").onclick = () => closeInspector(true);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented && branchCost && !branchCost.hidden) {
      branchCost.hidden = true;
      event.preventDefault();
      return;
    }
    if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("#sheet").open && !inspector.hidden) {
      closeInspector(true);
      event.preventDefault();
    }
  }, { signal: abort.signal });
  form.oninput = (event) => {
    if (!event.target.matches("select")) edit(event);
  };
  form.onchange = (event) => {
    if (event.target.matches("select")) edit(event);
  };
  form.onclick = (event) => {
    const button = event.target.closest("[data-team-stage]");
    if (!button || !selected) return;
    const note = form.elements.namedItem("reviewNote")?.value.trim() ?? "";
    if (!advanceNodeWorkflow(state, selected, button.dataset.teamStage, note)) return;
    drawGraph();
    drawForm();
    form.querySelector(".node-workflow-heading").setAttribute("tabindex", "-1");
    form.querySelector(".node-workflow-heading").focus({ preventScroll: true });
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!save.disabled) save.click();
  };
  zoomOut.onclick = () => setZoom(zoom - 25);
  zoomIn.onclick = () => setZoom(zoom + 25);
  reset.onclick = () => setZoom(100, false);
  main.querySelector("#collab").onclick = () => state.onCollab(selected ?? (draft.choice ? "choice" : Object.keys(draft)[0]));
  if (hasPreview) main.querySelector("#preview").onclick = () => {
    if (!canEdit || validDraft()) state.onPreview();
  };
  save.onclick = () => {
    if (!teamPermission(film, state.team, "script", "video") || !validDraft()) return;
    const persisted = state.onSave();
    state.draftBase = structuredClone(draft);
    updateDirty(persisted ? undefined : "已保存到当前会话");
  };

  drawGraph();
  setZoom(zoom, false);
  updateDirty();
  const observer = new ResizeObserver(() => resizeGraph(true));
  observer.observe(canvas);
  if (canEdit && state.initialNode && Object.hasOwn(draft, state.initialNode)) {
    selectNode(state.initialNode);
    const focus = mayEditField(state.initialNode, "title") ? form.elements.title : main.querySelector("#inspector-title");
    focus.focus({ preventScroll: true });
  }

  return () => {
    observer.disconnect();
    abort.abort();
  };
}
