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
    const records = ftxSession?Promise.resolve([]):productionMediaTransaction("readonly", (store) => store.get(key))
      .then((files) => files ?? [], () => []);
    productionMedia.set(key, records);
  }
  return productionMedia.get(key);
}

async function boardFiles(group,board){
  const key=boardMediaKey(group,board);
  const own=await loadProductionMedia(key);
  const prior=board.legacy;
  if(!prior||!boardMember(group.id))return own;
  const oldKey=prior.film+(prior.edition?"/edition-"+prior.edition:"")+"/"+prior.node;
  const legacy=await loadProductionMedia(oldKey);
  // Old uploads often only carried a wallet role. Never infer the crew from that role.
  const known=legacy.filter(file=>file.crewId===group.id&&!own.some(f=>f.id===file.id));
  return [...own,...known];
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
  const {index,clip,status,label}=item;
  return `<button type="button" class="version-tile" data-preview-version="${index}" data-status="${status}" aria-haspopup="dialog" aria-pressed="${selected}">
    <span class="version-cover">
      <img src="${htmlText(clip.poster)}" alt="">
      <span class="version-status">${label}</span>
      <span class="production-output-play">${icon("play")}</span>
      ${item.reference ? '<span class="crew-origin">引用</span>' : ""}
      <span class="version-duration">${mediaTime(clip.duration)}</span>
    </span>
    <span class="version-name"><strong>${htmlText(clip.title)}</strong><small>${branchVersionLabel(index)}</small></span>
  </button>`;
}

function renderProduction(main,group,data){
  const team={memberId:crewActor,data:{groups:[group],active:0}};
  const mediaKey=boardMediaKey(group,data);
  const roles=group.members[crewActor];
  const library={};
  const demoAssets={};
  // Only bundled demo footage and this board's own dated cuts are reference material.
  function addAsset(assetId,clip){
    if(!clip||clip.reference)return;
    demoAssets[assetId]=clip;
    library["poster:"+assetId]={type:"image",name:clip.title,src:clip.poster};
    library["clip:"+assetId]={type:"video",name:clip.title,src:clip.file,poster:clip.poster,assetId};
  }
  const source=data.legacy?editions.get(data.legacy.film)?.[data.legacy.edition]:null;
  const demoIndex=guestCanvases[group.id.slice(4)]?.edition??ftxCrews.findIndex(g=>g.id===group.id);
  const sample=source||editions.get(data.topic)?.[data.edition??0]||editions.get(ftxId)?.[demoIndex]||editions.get(trainId)[0];
  for(const node of Object.values(sample.film.story)){
    if(node.asset&&!node.asset.startsWith("cut-"))addAsset(node.asset,sample.film.assets[node.asset]);
  }
  if(!Object.keys(demoAssets).length){
    const example=sample.film.assets.sample||editions.get(trainId)[0].film.assets.opening;
    addAsset("sample",data.art?{...example,title:"演示镜头",poster:data.art}:example);
  }
  data.versions.forEach((v,i)=>{if(!v.reference)addAsset("own-"+i,v.clip);});
  library.cover={type:"image",name:data.art?data.name:"示例封面",src:data.art||sample.film.seriesCover||sample.film.cover};

  let selected = "output";
  let previewMedia;
  let versionIndex = data.versions.length - 1;
  let uploading = false;
  let alive = true;
  let generateTimer;
  let presence;
  let zoom = 100;

  const canWrite=()=>roles.includes("script");
  const canProduce=()=>roles.includes("video");
  const canSupply=()=>canProduce()||roles.includes("art");
  const currentClip=()=>data.versions[versionIndex]?.clip;

  const choices = (values, current) => values.map((value) => `<option value="${value}"${String(value) === String(current) ? " selected" : ""}>${value}</option>`).join("");
  const selectedSource = (type) => library[data[type]];
  main.innerHTML=`
    <div class="production-page page private-board">
      <div class="detail-bar">
        <nav aria-label="制作路径" class="production-path">
          <a href="#studio/crews/${group.id}" data-route>${icon("left")}${htmlText(group.name)}</a><span>仅本组可见</span>
        </nav>
      </div>
      <div class="production-header">
        <h1>${htmlText(data.name)}</h1>
        <button id="board-cut" class="button primary" hidden>${icon("film")}查看成片</button>
        <button id="board-comments" class="button outline">${icon("people")}画布批注</button>
      </div>
      <section class="production-surface" aria-label="视频制作画布">
        ${renderTeamPresence(team)}
        <div class="production-layout" data-pane="canvas">
          <div class="production-switch" role="group" aria-label="制作视图">
            <button type="button" data-pane-target="canvas" aria-pressed="true">画布</button>
            <button type="button" data-pane-target="library" aria-pressed="false">素材库</button>
            <button type="button" data-pane-target="settings" aria-pressed="false">制作设置</button>
          </div>
          <aside class="production-library" aria-label="素材库">
            <h2>画布素材</h2>
            <div class="production-tool-list" id="production-tools"></div>
            <h2 class="production-media-heading">参考素材</h2>
            <div class="production-media-list" id="production-media"></div>
            <input type="file" id="production-upload" accept="image/*,video/*" multiple hidden>
            <button id="production-upload-button" type="button" class="button outline"${canSupply() ? "" : " disabled"}>${icon("plus")}导入图片或视频</button>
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
          <aside class="production-inspector" data-role="${roles[0] ?? "viewer"}" aria-label="制作设置">
            <div id="production-inspector"></div>
          </aside>
        </div>
      </section>
    </div>`;

  const graph = main.querySelector("#production-graph");
  const canvas = main.querySelector("#production-canvas");
  const workspace = main.querySelector(".production-workspace");
  const inspector = main.querySelector("#production-inspector");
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

  function saveContribution(){ return storeBoard(group,data); }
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
    if (!saveContribution() && event.type === "change") notify("制作设置已保留在当前会话");
    drawGraph();
  }
  function canvasVersions(){
    return data.versions.map((v,index)=>({index,clip:v.clip,...cutProgress(v),reference:v.reference})).filter(item=>item.clip);
  }
  function handleAction(event){
    const action=event.target.closest("[data-cut]")?.dataset.cut;
    // Let the draft link inside the preview follow its route.
    if(!action)return;
    performCutAction(action,group,data,data.versions[versionIndex],()=>select("output"));
    return true;
  }
  function previewVersion(item){
    const {index,clip}=item,v=data.versions[index];
    openSheet(branchVersionLabel(index)+" · "+clip.title,`<div class="sf-stack">
      <video class="asset-video" src="${htmlText(clip.file)}" poster="${htmlText(clip.poster)}" autoplay controls playsinline></video>
      ${cutControls(group,v)}
      ${v.prompt?`<p class="version-prompt">${htmlText(v.prompt)}</p>`:""}</div>`);
    bindClipPlayers(sheet,[clip]);
    sheet.querySelector(".cut-actions").onclick=handleAction;
  }

  function drawGraph() {
    const image = selectedSource("image");
    const video = selectedSource("video");
    const clip = currentClip();
    const previewLabel="预览";
    const graphics = {
      script: `<span class="production-script-preview">${htmlText(data.script.trim() || "添加剧本、对白或镜头描述")}</span>`,
      image: image ? `<img src="${htmlText(image.src)}" alt=""><span class="production-card-caption">${htmlText(image.name)}</span>` : '<span class="production-placeholder">添加参考图片</span>',
      video: video ? `${video.poster ? `<img src="${htmlText(video.poster)}" alt="">` : `<span class="production-placeholder">${icon("film")}</span>`}<span class="production-card-caption">${htmlText(video.name)}</span>` : '<span class="production-placeholder">添加参考视频</span>',
      output: clip ? `<img src="${htmlText(clip.poster)}" alt=""><span class="production-output-play">${icon("play")}</span><span class="production-card-caption">${previewLabel} · ${mediaTime(clip.duration)}</span>` : '<span class="production-placeholder">生成结果将在这里显示</span>'
    };
    const versions = canvasVersions();
    const multiple=versions.length>0;
    const active=versionIndex;
    graph.classList.toggle("has-versions", multiple);
    const shortcut=main.querySelector("#board-cut");
    shortcut.hidden=!versions.length;
    shortcut.onclick=()=>previewVersion(versions.find(v=>v.index===versionIndex)||versions.at(-1));
    const wires = multiple ? "M188 109C234 109 192 299 239 299M188 299H239M188 489C234 489 192 299 239 299" :
      "M250 109C322 109 285 299 369 299M250 299H369M250 489C322 489 285 299 369 299";
    graph.innerHTML = `<svg class="production-wires" viewBox="0 0 660 598" preserveAspectRatio="none" aria-hidden="true">
      <path d="${wires}"/>
    </svg>${Object.entries(productionTypes).filter(([type]) => type !== "output" || !multiple).map(([type, entry]) => `
      <button type="button" class="production-card production-card-${type}" data-node="${type}" aria-pressed="${type === selected}" aria-controls="production-inspector">
        <span class="production-card-title">${icon(entry.icon)}${entry.label}</span>
        <span class="production-card-body">${graphics[type]}</span>
      </button>`).join("")}
    ${multiple ? `<section class="version-gallery" aria-label="组内成片">
      <button type="button" class="version-heading" data-node="output" aria-pressed="${selected === "output"}" aria-controls="production-inspector">
        ${icon("spark")}AI 视频生成<span>${versions.length} 个版本</span>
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
      content = !canProduce()?"":`<label class="field"><span>生成提示词</span><textarea name="prompt" rows="3" maxlength="1500"${disabled} placeholder="描述画面风格、镜头运动和光线">${htmlText(data.prompt)}</textarea></label>
        <label class="field"><span>生成方式</span><select name="mode"${disabled}>${choices(["图生视频", "文生视频", "视频参考"], data.mode)}</select></label>
        <div class="production-settings-row">
          <label class="field"><span>比例</span><select name="ratio"${disabled}>${choices(["16:9", "9:16", "1:1"], data.ratio)}</select></label>
          <label class="field"><span>时长（秒）</span><select name="seconds"${disabled}>${choices([4, 6, 8, 10], data.seconds)}</select></label>
        </div>`;
      if(canProduce())content+=`<button class="button primary" type="button" id="production-generate"${generateTimer?" disabled":disabled}>${icon("spark")}${generateTimer?"正在准备演示版本…":"生成演示版本"}</button>`;
      if(data.versions.length)content+=`<div class="production-version">
        <label class="field"><span>组内成片</span><select name="version">${data.versions.map((v,i)=>
          `<option value="${i}"${versionIndex===i?" selected":""}>${branchVersionLabel(i)} · ${htmlText(v.videoDraft?.name||cutProgress(v).label)}</option>`).join("")}</select></label>
        ${clip?`<video class="production-preview" src="${htmlText(clip.file)}" poster="${htmlText(clip.poster)}" controls playsinline preload="metadata"></video>`:"<p>素材暂不可用</p>"}
        ${cutControls(group,data.versions[versionIndex])}
      </div>`;

    }
    if(selected==="output"&&!canProduce()){
      content+=`<p class="production-hint">制作人员可调整参数、生成新版本。</p>
        ${data.prompt?`<details class="board-prompt"><summary>生成提示词</summary><p>${htmlText(data.prompt)}</p></details>`:""}`;
    }
    inspector.innerHTML = `<h2>${icon(type.icon)}${selected==="output"&&!canProduce()?"成片管理":type.label}</h2>${content}`;
    bindClipPlayers(inspector,[selected==="output"?currentClip():null]);
    uploadButton.disabled=uploading||!canSupply();
  }

  function select(type, mediaKey) {
    selected = type;
    previewMedia = mediaKey;
    drawLibrary();
    drawGraph();
    drawInspector();
  }

  function showFiles(records, refreshInspector = false) {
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
      versionIndex = item.index;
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
    if (editable) { data[type] = key; markSource(data, type, team, library[key]); saveContribution(); }
    select(type, editable ? undefined : key);
    changePane("settings");
  };
  uploadButton.onclick=()=>{if(canSupply())uploadField.click();};
  uploadField.onchange = async () => {
    if (!canSupply() || uploading) return;
    const chosen = Array.from(uploadField.files).filter((file) => /^(image|video)\//.test(file.type));
    uploadField.value = "";
    if (!chosen.length) return;
    uploading = true;
    uploadButton.disabled = true;
    const latest = await boardFiles(group,data);
    if (!alive || !canSupply()) return;
    const records = chosen.map((file, index) => ({ crewId:group.id, by: team.memberId, id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${index}`, type: file.type.split("/")[0], file }));
    const next = [...latest, ...records];
    productionMedia.set(mediaKey, Promise.resolve(next));
    const last = records[records.length - 1];
    for (const type of ["image", "video"]) {
      const entry = records.find((record) => record.type === type);
      if (entry) { data[type] = "upload:" + entry.id; markSource(data, type, team, entry); }
    }
    selected = last.type;
    previewMedia = undefined;
    saveContribution();
    showFiles(next, true);
    changePane("settings");
    try {
      if(ftxSession)notify("演示素材仅保留到本次刷新前");
      else await productionMediaTransaction("readwrite", (store) => store.put(next, mediaKey));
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
    if(handleAction(event)||!canProduce())return;
    if (event.target.closest("#production-generate") && !generateTimer) {
      if (!data.prompt.trim() && !data.script.trim()) { notify("请先填写剧本或生成提示词"); return; }
      const asset=selectedSource("video")?.assetId??Object.keys(demoAssets)[0];
      const clip=renderClip(demoAssets[asset]);
      if(!clip)return notify("没有可用的演示片段");
      const version={clip,crewId:group.id,author:team.memberId,ratio:data.ratio,seconds:data.seconds,
        prompt:data.prompt,script:data.script,mode:data.mode,image:data.image,video:data.video};

      generateTimer = setTimeout(() => {
        generateTimer = undefined;
        if (!canProduce()) return;
        data.versions.push(version);
        versionIndex = data.versions.length - 1;
        addAsset('own-'+versionIndex,clip);
        notify(saveContribution() ? "演示版本已生成" : "演示版本已生成并保留在当前会话");
        select("output");
        changePane("canvas");
      }, 650);
      drawInspector();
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
  main.querySelector("#board-comments").onclick=()=>boardComments(group,data,
    selected==="output"&&versionIndex>=0?branchVersionLabel(versionIndex):productionTypes[selected].label);
  select(data.kind&&data.script&&!data.versions.length?"script":canProduce()||data.versions.length?"output":canWrite()?"script":canSupply()?"image":"output");

  presence = mountTeamCursors(workspace, canvas, graph, team, productionActions, main.querySelector("#team-demo-toggle"));
  const observer = new ResizeObserver(presence.refresh);
  observer.observe(canvas);
  boardFiles(group,data).then((records) => { if (alive && !uploading && records.length) showFiles(records); });

  return () => {
    alive = false;
    clearTimeout(generateTimer);
    observer.disconnect();
    presence.cleanup();
    for (const [key, asset] of Object.entries(library)) if (key.startsWith("upload:")) URL.revokeObjectURL(asset.src);
  };
}
