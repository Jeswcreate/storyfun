"use strict";

const productionTypes = {
  script: { label: "文字", icon: "text" },
  image: { label: "参考图片", icon: "image" },
  video: { label: "参考视频", icon: "film" },
  output: { label: "AI 视频生成", icon: "spark" }
};

const productionActions = {
  art: [["image", "整理场景参考"], ["video", "核对片段来源"]],
  script: [["script", "编写镜头描述"], ["image", "核对场景设定"], ["script", "补充人物动作"]],
  review: [["output", "查看生成版本"], ["video", "对照参考镜头"], ["output", "检查镜头连续性"]],
  video: [["image", "挑选参考图片"], ["video", "预览参考片段"], ["output", "调整生成设置"]],
  lead: [["script", "检查剧本交接"], ["output", "查看制作进度"]]
};

const productionMedia = new Map();

function productionMediaTransaction(mode, operation) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("storyfun-production-media", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("materials");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const transaction = db.transaction("materials", mode);
        const result = operation(transaction.objectStore("materials"));
        transaction.oncomplete = () => { db.close(); resolve(result.result); };
        transaction.onabort = () => { db.close(); reject(transaction.error); };
      } catch (error) {
        db.close();
        reject(error);
      }
    };
  });
}

function loadProductionMedia(key) {
  if (!productionMedia.has(key)) {
    const records = productionMediaTransaction("readonly", (store) => store.get(key))
      .then((files) => files ?? [], () => []);
    productionMedia.set(key, records);
  }
  return productionMedia.get(key);
}

function defaultProduction(film, node) {
  const clip = film.assets[node.asset];
  return {
    script: clip?.captions.map(([, , line]) => line).join("\n") ?? node.summary ?? node.script ?? (film.preproduction ? node.prompt ?? "" : ""),
    image: clip ? "poster:" + node.asset : "cover", video: clip ? "clip:" + node.asset : "",
    prompt: "", mode: "图生视频", ratio: "16:9", seconds: 6, versions: []
  };
}

function renderVersionTile(item, selected) {
  const { index, clip, status, label, number, votes, share } = item;
  const detail = status === "current" && number ? `第 ${number} 轮当选` :
    status === "voting" ? `${share.toFixed(1)}%` : number ? `第 ${number} 轮` : "";
  return `<button type="button" class="version-tile" data-preview-version="${index}" data-status="${status}" aria-haspopup="dialog" aria-pressed="${selected}">
    <span class="version-cover">
      <img src="${htmlText(clip.poster)}" alt="">
      <span class="version-status">${label}</span>
      <span class="production-output-play">${icon("play")}</span>
      ${item.reference ? '<span class="crew-origin">引用</span>' : ""}
      <span class="version-duration">${mediaTime(clip.duration)}</span>
    </span>
    <span class="version-name"><strong>${htmlText(clip.title)}</strong><small>${index < 0 ? "原片" : branchVersionLabel(index)}</small></span>
    <span class="version-tally"><strong>${votes === undefined ? "未投票" : tokenNumber(votes) + " 票"}</strong><small>${detail}</small></span>
    ${status === "voting" ? `<span class="version-meter" aria-hidden="true"><span style="width:${share}%"></span></span>` : ""}
  </button>`;
}

function renderProduction(main, state, id, { onSettings, onTeam, onRehearse }) {
  const { film, team } = state;
  const writable = projectEditAccess(film).canEdit;
  const browsing = !activeCrewRole(state);
  const node = (writable ? state.draft : state.saved)[id];
  const data = state.production[id] ?? defaultProduction(film, node);
  const mediaKey = film.id + "/" + id;
  const hasExample = film.id === "after-last-train" && id === "choice";
  const library = {
    cover: { type: "image", name: "项目封面", src: film.cover }
  };
  for (const [assetId, clip] of Object.entries(film.assets)) {
    if (clip.reference) continue;
    library["poster:" + assetId] = { type: "image", name: clip.title, src: clip.poster };
    library["clip:" + assetId] = { type: "video", name: clip.title, src: clip.file, poster: clip.poster, assetId };
  }
  let files = [];
  let selected = "output";
  let previewMedia;
  let versionIndex = node.asset ? -1 : data.versions.length - 1;
  let uploading = false;
  let alive = true;
  let generateTimer;
  let presence;
  let zoom = 100;

  const canWrite = () => teamPermission(film, team, "script");
  const canProduce = () => teamPermission(film, team, "video");
  const canSupply = () => teamPermission(film, team, "art", "video");
  const choices = (values, current) => values.map((value) => `<option value="${value}"${String(value) === String(current) ? " selected" : ""}>${value}</option>`).join("");
  const currentAsset = () => data.versions[versionIndex]?.asset ?? node.asset;
  const currentClip = () => film.assets[currentAsset()];
  const currentVersion = () => branchElection(state, id).current?.version;
  const publishedLabel = () => currentVersion() === undefined ? "当前分支视频" : "当前分支视频 · " + branchVersionLabel(currentVersion());
  const selectedSource = (type) => library[data[type]];

  main.innerHTML = `
    <div class="production-page page">
      <div class="detail-bar">
        <nav aria-label="制作路径" class="production-path">
          <a ${routeLink("studio-detail", film, true)}>${icon("left")}返回剧情分支</a><span>${htmlText(film.title)}</span>
        </nav>
      </div>
      <div class="production-header">
        <div>
          <h1>${htmlText(node.title || "未命名节点")}</h1>
          <div class="production-current-status">
            <span id="production-current-label"></span>
            ${hasExample ? `<button id="production-rehearse" type="button" class="text-button" hidden>${icon("redo")}${state.rehearsal ? "返回项目画布" : "演示选片"}</button>` : ""}
            ${state.rehearsal ? "<span>演示中的版本和投票仅在此画布生效</span>" : ""}
          </div>
        </div>
        <button id="production-story-settings" class="button outline" type="button">${icon("sliders")}剧情设置</button>
        ${crewControls(state, "production-team")}
      </div>
      ${crewToolbar(state)}
      <section class="production-surface" aria-label="视频制作画布">
        ${renderTeamPresence(team)}
        <div class="production-layout" data-pane="canvas">
          <div class="production-switch" role="group" aria-label="制作视图">
            <button type="button" data-pane-target="canvas" aria-pressed="true">画布</button>
            <button type="button" data-pane-target="library" aria-pressed="false">素材库</button>
            <button type="button" data-pane-target="settings" aria-pressed="false">制作设置</button>
            <button type="button" data-pane-target="review" aria-pressed="false">审核投票</button>
          </div>
          <aside class="production-library" aria-label="素材库">
            <h2>画布素材</h2>
            <div class="production-tool-list" id="production-tools"></div>
            <h2 class="production-media-heading">参考素材</h2>
            <div class="production-media-list" id="production-media"></div>
            <input type="file" id="production-upload" accept="image/*,video/*" multiple hidden>
            <button id="production-upload-button" type="button" class="button outline"${canSupply() || browsing ? "" : " disabled"}>${icon("plus")}导入图片或视频</button>
          </aside>
          <div class="production-workspace">
            <div class="production-canvas" id="production-canvas" tabindex="0" aria-label="素材与生成流程">
              <div class="production-graph" id="production-graph"></div>
            </div>
            <div class="team-cursors" aria-hidden="true"></div>
            <div class="production-zoom" aria-label="画布缩放">
              <button type="button" id="production-zoom-out" aria-label="缩小画布">${icon("minus")}</button>
              <button type="button" id="production-zoom-reset" aria-label="重置画布缩放">100%</button>
              <button type="button" id="production-zoom-in" aria-label="放大画布">${icon("plus")}</button>
            </div>
          </div>
          <aside class="production-inspector" data-role="${activeCrewRole(state) ?? "viewer"}" aria-label="制作设置">
            ${!state.rehearsal && (canProduce() || browsing) ? `<button class="button outline borrow-trigger" type="button" id="borrow-video">${icon("branch")}引用落选视频</button>` : ""}
            <div id="production-inspector"></div>
            <div id="production-workflow"></div>
          </aside>
        </div>
      </section>
    </div>`;

  bindCrewToolbar(main, state, id);
  const graph = main.querySelector("#production-graph");
  const canvas = main.querySelector("#production-canvas");
  const workspace = main.querySelector(".production-workspace");
  const inspector = main.querySelector("#production-inspector");
  const workflow = main.querySelector("#production-workflow");
  const tools = main.querySelector("#production-tools");
  const mediaList = main.querySelector("#production-media");
  const uploadField = main.querySelector("#production-upload");
  const uploadButton = main.querySelector("#production-upload-button");
  const layout = main.querySelector(".production-layout");
  const switcher = main.querySelector(".production-switch");

  function changePane(name) {
    if (!switcher.offsetHeight) return;
    layout.dataset.pane = name;
    for (const button of switcher.querySelectorAll("[data-pane-target]")) {
      button.setAttribute("aria-pressed", String(button.dataset.paneTarget === name));
    }
    for (const player of layout.querySelectorAll("video")) {
      if (!player.getClientRects().length) player.pause();
    }
    const top = layout.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.35) layout.scrollIntoView({ block: "start" });
    if (name === "canvas") presence?.refresh();
  }

  switcher.onclick = (event) => {
    const button = event.target.closest("[data-pane-target]");
    if (button) changePane(button.dataset.paneTarget);
  };

  function save() {
    state.production[id] = data;
    return state.rehearsal || writeLocal(state.storage.production, state.production);
  }

  function updateRehearsalButton() {
    if (!hasExample) return;
    const { example, round, nextRound } = branchElection(state, id);
    const unchanged = example && round?.number === 2 && round.phase === "voting" &&
      !Object.keys(round.votes).length && branchEntries(nextRound).some(([, entry]) => entry.status === "pending");
    const button = main.querySelector("#production-rehearse");
    button.hidden = !state.rehearsal && Boolean(unchanged);
    button.onclick = onRehearse;
  }

  function storeField(event) {
    const { name, value } = event.target;
    const allowed = name === "script" ? canWrite() : ["video", "image"].includes(name) ? canSupply() : canProduce();
    if (!allowed) return;
    if (name === "script" || name === "prompt") data[name] = value;
    else if (name === "mode" && ["图生视频", "文生视频", "视频参考"].includes(value)) data.mode = value;
    else if (name === "ratio" && ["16:9", "9:16", "1:1"].includes(value)) data.ratio = value;
    else if (name === "seconds" && [4, 6, 8, 10].includes(Number(value))) data.seconds = Number(value);
    else if (["image", "video"].includes(name) && (!value || library[value]?.type === name)) data[name] = value;
    else return;
    if (name === "script") data.writer = team.memberId;
    if (name === "image" || name === "video") markSource(data, name, team, library[value]);
    if (!save() && event.type === "change") notify("制作设置已保留在当前会话");
    drawGraph();
  }

  function canvasVersions() {
    const election = branchElection(state, id);
    const indices = data.versions.map((_, index) => index);
    if (node.asset && currentVersion() === undefined) indices.unshift(-1);
    const order = ["current", "pending", "approved", "voting", "ready", "rejected", "closed"];
    return indices.map((index) => ({
      index, clip: film.assets[index < 0 ? node.asset : data.versions[index].asset], reference: data.versions[index]?.reference,
      ...branchVersionStatus(election, index)
    })).filter((item) => item.clip).sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  }

  function previewVersion(item) {
    const { index, clip, label, status, votes, number } = item;
    const { voter } = ballot;
    const holder = branchVoters(state, true).find((person) => person.id === voter);
    const voted = branchElection(state, id).round?.votes[voter];
    let action = "";
    if (status === "voting") {
      if (!walletIsConnected()) action = '<button type="button" class="button outline" id="preview-connect">连接钱包投票</button>';
      else if (!holder) action = `持有 $${projectEditAccess(film).symbol} 可投票`;
      else if (voted !== undefined) action = `${holder.label}已投给${branchVersionLabel(voted)}`;
      else action = '<button type="button" class="button primary" id="preview-vote">投票给当前版本</button>';
    }
    const title = index < 0 ? clip.title : branchVersionLabel(index) + " · " + clip.title;
    const prompt = data.versions[index]?.prompt;
    openSheet(title, `<video class="asset-video" src="${htmlText(clip.file)}" poster="${htmlText(clip.poster)}" autoplay controls playsinline></video>
      <div class="version-preview-meta" data-status="${status}">
        <strong>${label}</strong>${number ? `第 ${number} 轮` : ""}${votes !== undefined ? ` · ${tokenNumber(votes)} 票` : ""}
      </div>
      ${originLine(data.versions[index])}
      ${prompt ? `<p class="version-prompt">${htmlText(prompt)}</p>` : ""}
      ${action ? `<div class="version-preview-action">${action}</div>` : ""}`);
    const connectButton = sheet.querySelector("#preview-connect");
    const voteButton = sheet.querySelector("#preview-vote");
    if (connectButton) connectButton.onclick = () => showWalletConnect();
    if (voteButton) voteButton.onclick = () => {
      if (!castBranchVote(state, id, index, voter, true)) return;
      sheet.close();
      ballot.draw();
      drawGraph();
      graph.querySelector(`[data-preview-version="${index}"]`).focus({ preventScroll: true });
      notify(`已投给${branchVersionLabel(index)}，当前 ${tokenNumber(votes + 1)} 票`);
    };
  }

  function drawGraph() {
    const image = selectedSource("image");
    const video = selectedSource("video");
    const clip = currentClip();
    const previewLabel = versionIndex < 0 || versionIndex === currentVersion() ? publishedLabel() : branchVersionLabel(versionIndex) + " · 预览";
    const graphics = {
      script: `<span class="production-script-preview">${htmlText(data.script.trim() || "添加剧本、对白或镜头描述")}</span>`,
      image: image ? `<img src="${htmlText(image.src)}" alt=""><span class="production-card-caption">${htmlText(image.name)}</span>` : '<span class="production-placeholder">添加参考图片</span>',
      video: video ? `${video.poster ? `<img src="${htmlText(video.poster)}" alt="">` : `<span class="production-placeholder">${icon("film")}</span>`}<span class="production-card-caption">${htmlText(video.name)}</span>` : '<span class="production-placeholder">添加参考视频</span>',
      output: clip ? `<img src="${htmlText(clip.poster)}" alt=""><span class="production-output-play">${icon("play")}</span><span class="production-card-caption">${previewLabel} · ${mediaTime(clip.duration)}</span>` : '<span class="production-placeholder">生成结果将在这里显示</span>'
    };
    const versions = canvasVersions();
    const multiple = versions.length > 1 || (versions.length === 1 && data.versions.length > 0);
    const { round } = branchElection(state, id);
    const voting = round?.phase === "voting" ? `第 ${round.number} 轮投票中` : "";
    const active = versionIndex < 0 ? currentVersion() ?? -1 : versionIndex;
    graph.classList.toggle("has-versions", multiple);
    updateRehearsalButton();
    const wires = multiple ? "M188 109C234 109 192 299 239 299M188 299H239M188 489C234 489 192 299 239 299" :
      "M250 109C322 109 285 299 369 299M250 299H369M250 489C322 489 285 299 369 299";
    graph.innerHTML = `<svg class="production-wires" viewBox="0 0 660 598" preserveAspectRatio="none" aria-hidden="true">
      <path d="${wires}"/>
    </svg>${Object.entries(productionTypes).filter(([type]) => type !== "output" || !multiple).map(([type, entry]) => `
      <button type="button" class="production-card production-card-${type}" data-node="${type}" aria-pressed="${type === selected}" aria-controls="production-inspector">
        <span class="production-card-title">${icon(entry.icon)}${entry.label}</span>
        <span class="production-card-body">${graphics[type]}</span>
      </button>`).join("")}
    ${multiple ? `<section class="version-gallery" aria-label="分支视频版本">
      <button type="button" class="version-heading" data-node="output" aria-pressed="${selected === "output"}" aria-controls="production-inspector">
        ${icon("spark")}AI 视频生成<span>${versions.length} 个版本</span>${voting ? `<small>${voting}</small>` : ""}
      </button>
      <div class="version-tiles">${versions.map((item) => renderVersionTile(item, selected === "output" && active === item.index)).join("")}</div>
    </section>` : ""}`;
    presence?.refresh();
  }

  function drawLibrary() {
    tools.innerHTML = Object.entries(productionTypes).map(([type, entry]) =>
      `<button type="button" data-work-tool="${type}" aria-pressed="${type === selected}">${icon(entry.icon)}${entry.label}</button>`).join("");
    const sources = Object.entries(library);
    const ordered = [...sources.filter(([key]) => key.startsWith("upload:")), ...sources.filter(([key]) => !key.startsWith("upload:"))];
    mediaList.innerHTML = ordered.map(([key, source]) => {
      const label = source.type === "image" ? "图片" : "视频";
      return `<button type="button" data-work-media="${htmlText(key)}" title="${htmlText(source.name)}">${source.type === "image" || source.poster ? `<img src="${htmlText(source.poster ?? source.src)}" alt="">` : icon("film")}<span>${htmlText(source.name)}<small>${label}</small></span></button>`;
    }).join("");
  }

  function drawInspector() {
    const type = productionTypes[selected];
    const disabled = (["video", "image"].includes(selected) ? canSupply() : canProduce()) ? "" : " disabled";
    let content;
    if (selected === "script") {
      content = `<label class="field"><span>剧本与镜头描述</span><textarea name="script" rows="9" maxlength="2500"${canWrite() ? "" : " readonly"} placeholder="写下人物、对白、动作和镜头调度">${htmlText(data.script)}</textarea></label>`;
    } else if (selected === "image" || selected === "video") {
      const source = library[previewMedia] ?? selectedSource(selected);
      const available = Object.entries(library).filter(([, item]) => item.type === selected);
      content = `<label class="field"><span>${type.label}</span><select name="${selected}"${disabled}><option value="">未选择</option>${available.map(([key, item]) =>
        `<option value="${htmlText(key)}"${(previewMedia ?? data[selected]) === key ? " selected" : ""}>${htmlText(item.name)}</option>`).join("")}</select></label>
        ${source ? selected === "image" ? `<img class="production-preview" src="${htmlText(source.src)}" alt="${htmlText(source.name)}">` : `<video class="production-preview" src="${htmlText(source.src)}"${source.poster ? ` poster="${htmlText(source.poster)}"` : ""} controls playsinline preload="metadata"></video>` : ""}`;
    } else {
      const clip = currentClip();
      const candidate = branchVersionStatus(branchElection(state, id), versionIndex);
      const nomination = versionIndex < 0 || versionIndex === currentVersion() || !clip ? "" : mayNominateVersion(state, id, versionIndex)
        ? '<button class="button outline" type="button" id="production-nominate">提交监制审片</button>'
        : `<p class="production-hint">${candidate.label} · ${tokenNumber(candidate.votes)} 票</p>`;
      content = `<label class="field"><span>生成提示词</span><textarea name="prompt" rows="3" maxlength="1500"${disabled} placeholder="描述画面风格、镜头运动和光线">${htmlText(data.prompt)}</textarea></label>
        <label class="field"><span>生成方式</span><select name="mode"${disabled}>${choices(["图生视频", "文生视频", "视频参考"], data.mode)}</select></label>
        <div class="production-settings-row">
          <label class="field"><span>比例</span><select name="ratio"${disabled}>${choices(["16:9", "9:16", "1:1"], data.ratio)}</select></label>
          <label class="field"><span>时长（秒）</span><select name="seconds"${disabled}>${choices([4, 6, 8, 10], data.seconds)}</select></label>
        </div>
        <button class="button primary" type="button" id="production-generate"${browsing ? ' aria-haspopup="dialog"' : generateTimer ? " disabled" : disabled}>${icon("spark")}${browsing ? "选择岗位制作视频" : generateTimer ? "正在准备演示版本…" : "生成演示版本"}</button>
        <div class="production-version">
          <label class="field"><span>视频版本</span><select name="version"><option value="-1"${versionIndex < 0 ? " selected" : ""}>${node.asset ? publishedLabel() : "暂无当前分支视频"}</option>${data.versions.map((version, index) =>
            index === currentVersion() ? "" : `<option value="${index}"${versionIndex === index ? " selected" : ""}>${branchVersionLabel(index)} · ${branchVersionStatus(branchElection(state, id), index).label} · ${version.ratio} · ${version.seconds} 秒设定</option>`).join("")}</select></label>
          ${clip ? `<video class="production-preview" src="${htmlText(clip.file)}" poster="${htmlText(clip.poster)}" controls playsinline preload="metadata"></video>` : '<p class="production-hint">暂无成片</p>'}
          ${nomination}
        </div>`;
    }
    const join = browsing && selected !== "output"
      ? `<button id="join-production" class="button outline" type="button" aria-haspopup="dialog">${selected === "script" ? "选择岗位编辑剧本" : "选择岗位编辑素材"}</button>` : "";
    inspector.innerHTML = `<h2>${icon(type.icon)}${type.label}</h2>${content}${join}`;
    main.querySelector("#production-current-label").innerHTML = node.asset ? `<span class="current-branch-label">${publishedLabel()}</span>` : "暂无当前分支视频";
    uploadButton.hidden = Boolean(state.rehearsal);
    uploadButton.disabled = uploading || (!browsing && !canSupply()) || Boolean(state.rehearsal);
  }

  function select(type, mediaKey) {
    selected = type;
    previewMedia = mediaKey;
    drawLibrary();
    drawGraph();
    drawInspector();
  }

  function showFiles(records, refreshInspector = false) {
    files = records;
    for (const record of records) {
      const key = "upload:" + record.id;
      if (!library[key]) library[key] = { by: record.by, type: record.type, name: record.file.name, src: URL.createObjectURL(record.file) };
    }
    drawLibrary();
    drawGraph();
    if (refreshInspector || selected === "image" || selected === "video") drawInspector();
  }

  graph.onclick = (event) => {
    const tile = event.target.closest("[data-preview-version]");
    if (tile) {
      const item = canvasVersions().find((entry) => entry.index === Number(tile.dataset.previewVersion));
      if (!item) return;
      versionIndex = item.status === "current" ? -1 : item.index;
      select("output");
      graph.querySelector(`[data-preview-version="${item.index}"]`).focus({ preventScroll: true });
      previewVersion(item);
      return;
    }
    const card = event.target.closest("[data-node]");
    if (!card) return;
    const { node: type } = card.dataset;
    select(type);
    changePane("settings");
    const target = switcher.offsetHeight ? tools.querySelector(`[data-work-tool="${type}"]`) : graph.querySelector(`[data-node="${type}"]`);
    target.focus({ preventScroll: true });
  };
  tools.onclick = (event) => {
    const button = event.target.closest("[data-work-tool]");
    if (!button) return;
    const { workTool: type } = button.dataset;
    select(type);
    changePane("settings");
    tools.querySelector(`[data-work-tool="${type}"]`).focus({ preventScroll: true });
  };
  mediaList.onclick = (event) => {
    const button = event.target.closest("[data-work-media]");
    if (!button) return;
    const key = button.dataset.workMedia;
    const { type } = library[key];
    const editable = canSupply();
    if (editable) { data[type] = key; markSource(data, type, team, library[key]); save(); }
    select(type, editable ? undefined : key);
    changePane("settings");
  };
  uploadButton.onclick = () => {
    if (browsing) {
      showCrewRoles(state, {
        allowed: ["art", "video"], reason: "选择素材编辑或 AI 导演即可导入图片和视频。",
        done: () => {
          renderPage(activePage);
          main.querySelector("#production-upload-button").click();
        }
      });
    } else if (canSupply()) uploadField.click();
  };
  uploadField.onchange = async () => {
    if (!canSupply() || uploading || state.rehearsal) return;
    const chosen = Array.from(uploadField.files).filter((file) => /^(image|video)\//.test(file.type));
    uploadField.value = "";
    if (!chosen.length) return;
    uploading = true;
    uploadButton.disabled = true;
    await loadProductionMedia(mediaKey);
    if (!alive || !canSupply()) return;
    const records = chosen.map((file, index) => ({ by: team.memberId, id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${index}`, type: file.type.split("/")[0], file }));
    const next = [...files, ...records];
    productionMedia.set(mediaKey, Promise.resolve(next));
    const last = records[records.length - 1];
    for (const type of ["image", "video"]) {
      const entry = records.find((record) => record.type === type);
      if (entry) { data[type] = "upload:" + entry.id; markSource(data, type, team, entry); }
    }
    selected = last.type;
    previewMedia = undefined;
    save();
    showFiles(next, true);
    changePane("settings");
    try {
      await productionMediaTransaction("readwrite", (store) => store.put(next, mediaKey));
    } catch {
      if (alive) notify("素材已导入当前会话，浏览器无法保存该文件");
    } finally {
      uploading = false;
      if (alive) uploadButton.disabled = !canSupply();
    }
  };

  inspector.oninput = (event) => { if (event.target.matches("textarea")) storeField(event); };
  inspector.onchange = (event) => {
    const { name } = event.target;
    if (!event.target.matches("select")) return;
    if (name === "version") {
      versionIndex = Number(event.target.value);
      drawGraph();
    } else storeField(event);
    if (["version", "image", "video"].includes(name)) {
      drawInspector();
      inspector.querySelector(`[name="${name}"]`).focus({ preventScroll: true });
    }
  };
  inspector.onclick = (event) => {
    if (browsing && (event.target.closest("#join-production") || event.target.closest("#production-generate"))) {
      const script = selected === "script";
      const output = selected === "output";
      showCrewRoles(state, {
        allowed: script ? ["script"] : output ? ["video"] : ["art", "video"],
        reason: script ? "选择编剧即可编辑剧本。" : output ? "选择 AI 导演即可设置参数、生成视频。" : "选择素材编辑或 AI 导演即可调整参考素材。",
        done: () => {
          renderPage(activePage);
          main.querySelector(`#production-tools [data-work-tool="${selected}"]`)?.click();
          if (script || output) main.querySelector("#production-inspector textarea").focus();
        }
      });
      return;
    }
    if (!canProduce()) return;
    if (event.target.closest("#production-generate") && !generateTimer) {
      if (!data.prompt.trim() && !data.script.trim()) { notify("请先填写剧本或生成提示词"); return; }
      const asset = selectedSource("video")?.assetId ?? (film.assets[node.asset] && !film.assets[node.asset].reference ? node.asset : Object.keys(film.assets).find((key) => !film.assets[key].reference));
      if (!asset) { notify("这个项目暂无可用于演示生成的项目片段"); return; }
      const version = { asset, author: team.memberId, credits: versionCredits(node, data, team.memberId), ratio: data.ratio, seconds: data.seconds, prompt: data.prompt, script: data.script, mode: data.mode, image: data.image, video: data.video };
      generateTimer = setTimeout(() => {
        generateTimer = undefined;
        if (!canProduce()) return;
        data.versions.push(version);
        versionIndex = data.versions.length - 1;
        notify(save() ? "演示版本已生成" : "演示版本已生成并保留在当前会话");
        select("output");
        changePane("canvas");
      }, 650);
      drawInspector();
    } else if (event.target.closest("#production-nominate") && versionIndex >= 0 && nominateBranchVersion(state, id, versionIndex)) {
      notify("已提交成片审核");
      ballot.draw();
      drawGraph();
      drawInspector();
      changePane("review");
    }
  };

  function setZoom(level) {
    zoom = Math.min(150, Math.max(75, level));
    graph.style.zoom = zoom / 100;
    graph.style.setProperty("--canvas-zoom", zoom / 100);
    main.querySelector("#production-zoom-reset").textContent = zoom + "%";
    main.querySelector("#production-zoom-out").disabled = zoom <= 75;
    main.querySelector("#production-zoom-in").disabled = zoom >= 150;
    presence.refresh();
  }
  main.querySelector("#production-zoom-out").onclick = () => setZoom(zoom - 25);
  main.querySelector("#production-zoom-in").onclick = () => setZoom(zoom + 25);
  main.querySelector("#production-zoom-reset").onclick = () => setZoom(100);
  main.querySelector("#production-story-settings").onclick = onSettings;
  main.querySelector("#production-team").onclick = onTeam;
  select(({ art: "image", script: "script" })[activeCrewRole(state)] ?? "output");
  const ballot = mountBranchElection(workflow, state, id, { internal: true, onChange: () => {
    if (versionIndex === currentVersion()) versionIndex = -1;
    drawGraph();
    drawInspector();
  } });
  if (!state.rehearsal && (canProduce() || browsing)) main.querySelector("#borrow-video").onclick = () => {
    if (browsing) {
      showCrewRoles(state, {
        allowed: ["video"], reason: "选择 AI 导演即可引用落选视频。",
        done: () => {
          renderPage(activePage);
          main.querySelector("#borrow-video").click();
        }
      });
      return;
    }
    showVideoLibrary(state, id, data, (index) => {
      versionIndex = index;
      select("output");
      ballot.draw();
      changePane("canvas");
    });
  };
  presence = mountTeamCursors(workspace, canvas, graph, team, productionActions, main.querySelector("#team-demo-toggle"));
  const observer = new ResizeObserver(presence.refresh);
  observer.observe(canvas);
  loadProductionMedia(mediaKey).then((records) => { if (alive && records.length) showFiles(records); });

  return () => {
    alive = false;
    clearTimeout(generateTimer);
    observer.disconnect();
    presence.cleanup();
    for (const [key, asset] of Object.entries(library)) if (key.startsWith("upload:")) URL.revokeObjectURL(asset.src);
  };
}
