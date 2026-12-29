"use strict";

const main = document.querySelector("#main");
const sheet = document.querySelector("#sheet");
const toast = document.querySelector("#toast");
const homeNav = document.querySelector("#nav-home");
const storiesNav = document.querySelector("#nav-stories");
const crewsNav = document.querySelector("#nav-crews");
const voteNav = document.querySelector("#nav-vote");
const headerWallet = document.querySelector("#header-wallet");
const createStoryButton = document.querySelector("#create-story");
const createStoryOptions = document.querySelector("#create-story-options");
const pages = {
  "watch-list": { title: "叙事列表" },
  "release-demo": { title: "发行演示 · 合约爆仓夜", hash: "#watch/release-demo" },
  "watch-detail": { title: "叙事详情" },
  "vote-list": { title: "投票", vote: true, hash: "#vote" },
  "vote-all": { title: "投票", vote: true, hash: "#vote/all" },
  "vote-history": { title: "历史投票", vote: true, hash: "#vote/history" },
  "vote-detail": { title: "节点投票", vote: true },
  player: { title: "播放短片", suffix: "/play" },
  "studio-list": { title: "故事中心", studio: true },
  "crew-list": { title: "我的剧组", studio: true, hash:"#studio/crews" },
  "studio-detail": { title: "叙事详情", studio: true },
  "project-create": {title:"提报叙事",hash:"#create"},
  "edition-create": {title:"剧集编排",hash:"#edition"},
  "support": {title:"支持剧集",vote:true,hash:"#vote/support"},
  preview: { title: "预览作品", studio: true, suffix: "/preview" },
  holdings: { title: "我的资产", hash: "#wallet" }
};

const interactiveFilms = films.filter((film) => film.story||book.requests.some(r=>r.film===film.id&&r.status==="已上架"));
const projectFilms = [...localProjectDrafts.map(localProjectFilm), ...films.map(studioProject)];
for (const order of demoPurchases) applyDemoPurchase(order);
const routes = new Map(Object.entries(pages).flatMap(([view, page]) => {
  const entries = (page.hash || view.endsWith("-list")) ? [null] : page.suffix ? interactiveFilms : page.studio ? projectFilms : films;
  return entries.map((film) => {
    const hash = routeHash(view, film);
    return [hash, { ...page, view, film, hash }];
  });
}));

function buildFilmState(film,edition=0) {
  film=seriesFilm(film,edition);
  const suffix = (film.id === trainId ? "" : ":" + film.id)+(edition?":edition-"+edition:"");
  const storage = Object.fromEntries(Object.entries(keys).map(([kind, key]) => [kind, key + suffix]));
  storage.route = storage.discovered + ":route-v1";
  storage.public=storage.story+":released";
  const oldDraft=readLocal(storage.story,null);
  const saved=readLocal(storage.public,film.story);
  const production = readLocal(storage.production, {});
  restoreSubmittedClips(film,production);
  const comments = readLocal(storage.comments, film.comments);
  refreshSampleCopy(film,edition,{saved,oldDraft,production,comments});
  const elections = readLocal(storage.election, {});
  if (!edition && film.id===trainId && saved.choice) {
    seedTrainChoice(film, saved.choice, production, elections);
  }
  if(!edition){
    restoreCommunityVideos(film, saved, production, elections);
    restoreVotingRecords(film, saved, production, elections);
  }else restoreReferences(film,production,elections);
  for (const [id, { current }] of Object.entries(elections)) {
    if (saved[id] && current && Object.hasOwn(film.assets, current.clip)) saved[id].asset = current.clip;
  }
  const plays = readLocal(storage.plays, {});
  const progress=restoreRouteProgress(edition ? {...film,id:film.id+":"+edition} : film,saved,storage,plays);
  const draft=oldDraft ? (edition ? oldDraft : restoreStory(film,oldDraft)) : structuredClone(saved);
  const state={
    film, edition, storage, saved, draft, draftBase:structuredClone(draft),
    progress, watched: progress.watched,
    comments,
    team: { memberId: crewActor, data: readLocal(storage.team, initialTeamData(film)) },
    plays,
    production,
    elections,
    zoom: 100
  };
  initializeCrew(film,state.team);
  seedFtx(state);
  identifyCrews(state);
  return state;
}

setupWallet();
const editions=new Map(projectFilms.map(f=>[f.id,editionNames(f).map((_,i)=>buildFilmState(f,i))]));
loadChapters();
// Settle expired votes only after each episode has restored its candidate clips.
for(const list of editions.values())for(const s of list)hydrateBallots(s);
const filmStates=new Map([...editions].map(([id,list])=>[id,list[book.choices[id]]||list[0]]));
const seriesPolls=setupSeriesPolls();
let activePage;
let viewCleanup;
let toastTimer;

function routeHash(view, film) {
  const page = pages[view];
  if (page.hash) return page.hash;
  const base = page.vote ? "#vote" : page.studio ? "#studio" : "#watch";
  return film ? base + "/" + film.id + (page.suffix ?? "") : base;
}

function routeLink(view, film, back = false) {
  return `href="${routeHash(view, film)}" data-route${back ? " data-route-back" : ""}`;
}

function storySectionLink(film, section) {
  return `href="${routeHash("watch-detail", film)}/${section}" data-route`;
}

function studioChapterPath(state){
  return "#studio/"+state.film.id+"/episode/"+(state.edition+1);
}

function resolveRoute(hash) {
  const chapter=/^#studio\/([a-z0-9-]+)\/episode\/(\d+)$/.exec(hash);
  if(chapter){
    const s=editions.get(chapter[1])?.[+chapter[2]-1];
    if(s&&hasChapterBallots(s.film))return {...routes.get("#studio/"+chapter[1]),hash,studioEdition:s.edition};
  }
  if (hash === "#watch/release-demo/verification") return { ...routes.get("#watch/release-demo"), hash, verification:true };
  if (hash === "#wallet/revenue") return { ...routes.get("#wallet"), hash, revenue: true };
  if (hash === "#wallet/orders") return { ...routes.get("#wallet"), hash, orders: true };
  const seriesFilter=/^#vote\/series\/([a-z0-9-]+)$/.exec(hash);
  if(seriesFilter){
    const page=routes.get("#vote");
    return seriesPolls.has(seriesFilter[1])?{...page,hash,seriesFilter:seriesFilter[1]}:page;
  }
  const supportedFilm = /^#vote\/support\/([a-z0-9-]+)$/.exec(hash);
  if (supportedFilm) {
    const film = films.find(f=>f.id===supportedFilm[1] && !isPresale(f));
    const support = routes.get("#vote/support");
    return film ? {...support,hash,film} : support;
  }
  if (routes.has(hash)) return routes.get(hash);
  const draft=/^#studio\/crews\/([a-z0-9-]+)\/series\/([a-z0-9-]+)(?:\/episode\/([1-9]\d*)\/node\/([a-z0-9-]+))?$/.exec(hash);
  if(draft)return {view:"crew-series",title:"剧集编排",studio:true,crewId:draft[1],draftId:draft[2],
    partIndex:draft[3]?Number(draft[3])-1:0,sceneId:draft[4],hash};
  const play=/^#watch\/([a-z0-9-]+)\/play\/(\d+)$/.exec(hash);
  if(play){
    const s=editions.get(play[1])?.[+play[2]];
    if(s&&!s.film.preproduction)return {view:"player",title:"播放剧集",hash,film:s.film,edition:s.edition};
  }
  const topicId = /^#edition\/([a-z0-9-]+)$/.exec(hash)?.[1];
  if (topicId) {
    const topic = films.find(f=>f.id===topicId);
    if (topic && canSubmitSeries(topic)) return {...routes.get("#edition"),hash,topicId};
    return routes.get(topic ? routeHash("watch-detail",topic) : "#edition");
  }
  const board=/^#studio\/crews\/([a-z0-9-]+)\/canvas\/([a-z0-9-]+)$/.exec(hash);
  if(board)return {view:"crew-canvas",title:"剧组画布",studio:true,crewId:board[1],boardId:board[2],hash};
  const crew = /^#studio\/crews\/([a-z0-9-]+)(?:\/(boards|videos))?$/.exec(hash);
  if(crew)return {view:"crew-detail",title:"剧组详情",studio:true,crewId:crew[1],crewTab:crew[2],hash};
  const archive = /^#vote\/history\/([a-z0-9-]+)$/.exec(hash);
  if (archive) {
    const state = filmStates.get(archive[1]);
    if (!state || (state.film.localProject && !hasVotingHistory(state))) return routes.get("#vote/history");
    return { ...routes.get("#vote/history"), film: state.film, hash };
  }
  const vote = /^#vote\/([a-z0-9-]+)(?:\/(\d+))?$/.exec(hash);
  if (vote) {
    const state = filmStates.get(vote[1]);
    if (state && (!state.film.localProject || hasPublicNodes(state) || openVoteIds(state).length || hasVotingHistory(state))) {
      const voteEdition=hasChapterBallots(state.film)&&editions.get(vote[1])[+vote[2]-1] ? +vote[2]-1 : undefined;
      return { ...pages["vote-detail"], view: "vote-detail", film: state.film, hash, voteEdition };
    }
    return routes.get("#vote");
  }
  const section = /^#watch\/([a-z0-9-]+)\/(market|trade|vote)(?:\/(create|lock|support|watch|sell))?$/.exec(hash);
  if (section) {
    const film = filmStates.get(section[1])?.film;
    if(film && section[2]==="trade" && section[3]==="lock")return resolveRoute("#vote/"+film.id);
    if (!film) return;
    if (section[2] === "vote") return resolveRoute(routeHash("vote-detail", film));
    const detail = routes.get(routeHash("watch-detail", film)) ?? { ...pages["watch-detail"], view: "watch-detail", film };
    return { ...detail, hash, section: section[2], tradeIntent:section[2]==="trade" ? section[3] : undefined };
  }
  const project = filmStates.get(/^#watch\/(project-[a-z0-9-]+)$/.exec(hash)?.[1]);
  if (project?.film.localProject && hasPublicNodes(project)) {
    return { ...pages["watch-detail"], view: "watch-detail", film: project.film, hash };
  }
  const match = /^#studio\/([a-z0-9-]+)(?:\/episode\/([1-9]\d*))?\/node\/([a-z0-9-]+)$/.exec(hash);
  if (!match) return;
  const [, filmId, episode, node] = match;
  const state = episode ? editions.get(filmId)?.[Number(episode)-1] : filmStates.get(filmId);
  if (!state) return;
  const story = projectEditAccess(state.film).canEdit ? state.draft : state.saved;
  if (!Object.hasOwn(story, node)) return;
  return { hash, view: "branch-detail", studio: true, title: "分支详情", film: state.film, node, studioEdition:episode?state.edition:undefined };
}

function pageFromHash() {
  const page = resolveRoute(location.hash);
  if ((page?.vote || page && location.hash.startsWith("#edition/")) && page.hash !== location.hash) history.replaceState(history.state, "", page.hash);
  return page ?? routes.get(location.hash.startsWith("#studio/") ? "#studio" : "#watch");
}

function workNodeButton(film,edition,node,label) {
  return `<button type="button" class="text-button work-node" data-work-film="${film.id}" data-work-edition="${edition}" data-work-node="${htmlText(node)}">${htmlText(label)}${icon("right")}</button>`;
}

function productionHash(film, node) {
  return routeHash("studio-detail", film) + "/node/" + node;
}

function focusStorySection(page) {
  // Price links should land above the chart even when the order form stacks below it.
  const target = page.section === "market" ? main.querySelector(".token-detail, .release")
    : page.section === "trade" && main.querySelector(".release, .token-quote");
  if (!target || target.hidden) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start" });
}

function navigate(page, back = false, initialNode) {
  if (page.hash === activePage.hash) {
    if(sheet.open)sheet.close();
    if (initialNode || page.sceneId || page.edition !== activePage.edition) renderPage(page, true, initialNode);
    else if (page.section) focusStorySection(page);
    else main.focus({ preventScroll: true });
    return;
  }
  if (back && history.state?.forkcutFrom === page.hash) {
    history.back();
    return;
  }
  try {
    if (back) history.replaceState(null, "", page.hash);
    else history.pushState({ forkcutFrom: activePage.hash }, "", page.hash);
  } catch {
    location.hash = page.hash;
  }
  renderPage(page, true, initialNode);
}

// Preset examples without an explicit cutoff keep their demo stage.
let presaleTimer;
function watchPresaleEnd(page) {
  clearTimeout(presaleTimer);
  const items=page.view==="watch-detail"?[page.film]:
    ["watch-list","studio-list","holdings"].includes(page.view)?projectFilms:[];
  const pending=items.filter(f=>{
    const sale=saleFor(f);
    return sale?.status==="presale"&&Number.isFinite(sale.presaleEndsAt);
  });
  if(!pending.length)return;
  const delay=Math.min(...pending.map(f=>saleFor(f).presaleEndsAt))-Date.now();
  presaleTimer=setTimeout(()=>{
    if(activePage!==page)return;
    if(pending.every(f=>saleStage(f)==="presale"))return watchPresaleEnd(page);
    const top=window.scrollY;
    if(sheet.open&&!sheet.querySelector("#apply-early,#confirm-presale,#approve-plan,.mobile-deal")){
      sheet.addEventListener("close",()=>{if(activePage===page)renderPage(page,false);},{once:true});
      return;
    }
    renderPage(page,false);
    if(!page.section)window.scrollTo({top,behavior:"instant"});
    notify("预售已结束，进入待核验");
  },Math.min(delay,2147483647));
}

function renderPage(page, focus = true, initialNode) {
  toast.hidden = true;
  activePage = page;
  setCreateStoryMenu(false);
  if (sheet.open) sheet.close();
  viewCleanup?.();
  viewCleanup = undefined;
  const { view, film } = page;
  if(page.studioEdition!=null&&filmStates.get(film.id).edition!==page.studioEdition)selectEdition(film,page.studioEdition);
  if(page.vote||film||view.startsWith("crew-"))for(const list of editions.values())for(const item of list)closeExpiredRounds(item);
  const state = film && (view === "player" || view === "watch-detail"
    ? editions.get(film.id)?.[page.edition] ?? latestEpisode(film)
    : filmStates.get(film.id));
  document.title = view === "watch-list" ? "StoryFun" :
    [view==="player"&&state?seriesName(state):film?.title, page.title, "StoryFun"].filter(Boolean).join(" · ");
  const inCrews = view.startsWith("crew-") || view === "edition-create";
  const currentNav = inCrews ? crewsNav : view==="vote-detail" ? storiesNav : page.vote ? voteNav : page.studio ? storiesNav : homeNav;
  for (const link of [homeNav, storiesNav, crewsNav, voteNav]) {
    if (view !== "holdings" && link === currentNav) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  renderHeaderWallet();
  ftxModeBar();

  if(view==="player"&&!mayWatch(film)){
    const detail=routes.get(routeHash("watch-detail",film));
    history.replaceState(null,"",detail.hash);
    renderPage(detail,false);
    watchGate(state,()=>navigate(page,false,initialNode));
    return;
  }
  if (state && page.studio && !projectEditAccess(film).canEdit) {
    showCrewGate(main, state);
  } else if (view === "release-demo") {
    renderReleaseDemo(main,page.verification);
  } else if (view === "holdings") {
    renderHoldings(main, { filmStates, onConnect: showWalletConnect, onDisconnect: () => changeWallet(false) });
  } else if(view==="crew-series"){
    renderSeriesEditor(main,page);
  } else if (view === "project-create" || view==="edition-create") {
    if(view==="edition-create")chooseSeriesHome(main,page.topicId,page.pick);
    else renderCreateProject(main);
  } else if (page.vote) {
    viewCleanup=renderVoting(main, view, state);
  } else if (view === "watch-list") {
    renderWatchList(main, projectFilms.filter((item) => !item.localProject || publishedExtras(filmStates.get(item.id)).length), filmStates);
  } else if (view === "watch-detail") {
    if (film.localProject) renderCommunityDetail(main, state);
    else renderWatchDetail(main, state);
    mountPublishedExtras(main, state);
  } else if (view === "crew-list" || view === "crew-detail") {
    renderCrewHub(main,page.crewId);
  } else if (view === "studio-list") {
    renderStudioList(main, projectFilms, filmStates);
  } else if (view === "crew-canvas") {
    viewCleanup=openCrewCanvas(main,page);
  } else if (view === "branch-detail") {
    const story = projectEditAccess(film).canEdit ? state.draft : state.saved;
    if (!Object.hasOwn(story, page.node)) {
      navigate(routes.get(routeHash("studio-detail", film)), true);
      return;
    }
    renderBranch(main,state,page.node);
  } else if (view === "studio-detail") {
    if(state.compiled)renderChapterStudio(main,state);
    else viewCleanup = renderStudio(main, {
      ...state,
      initialNode,
      onZoom: (level) => { state.zoom = level; },
      onSave: () => {
        if (!teamPermission(film, state.team, "script", "video")) return false;
        const persisted=saveDraft(state);
        notify(persisted ? "制作草稿已保存，公开剧情不变" : "更改仅保留在当前会话");
        return persisted;
      },
      onPreview: () => navigate(routes.get(routeHash("preview", film))),
      onAsset: (id) => showAsset(state.film.assets[id]),
      onCollab: (node) => showCollaboration(state, node),
      onSuggest: (apply) => {
        if (teamPermission(film, state.team, "script")) showSuggestions(state.film.suggestions, apply);
      }
    });
  } else {
    const preview = view === "preview";
    const draftPreview = preview && projectEditAccess(film).canEdit;
    const story = draftPreview ? structuredClone(state.draft) : state.saved;
    const progress = preview ? { watched: [], preview: true } : state.progress;
    const detail = routes.get(routeHash(preview ? "studio-detail" : "watch-detail", film));
    viewCleanup = mountPlayer(main, {
      state, film:state.film, story, preview, draftPreview, progress, initialNode,
      onBack: () => navigate(detail, true),
      onVisit: (id, phase, seconds = 0) => {
        if (preview) return;
        Object.assign(progress, {
          started: true, current: id, phase, seconds,
          asset: story[id].asset, updatedAt: Date.now()
        });
        if (!progress.seen.includes(id)) progress.seen.push(id);
        writeLocal(state.storage.route, progress);
      },
      onPlay: (id,video) => recordCompletion(state,id,video),
      onExtra: (id) => playExtra(state, id, preview)
    });
  }

  if(view==="studio-detail" && projectEditAccess(film).canEdit)mountEdition(state);
  window.scrollTo({ top: 0, behavior: "instant" });
  if (focus && !initialNode && view !== "player" && view !== "preview") main.focus({ preventScroll: true });
  if (page.section) focusStorySection(page);
  if (view==="crew-series" && page.sceneId) {
    const node=main.querySelector('.assembly-node[aria-pressed="true"]');
    if(node && node.dataset.scene===page.sceneId){
      const rect=node.getBoundingClientRect();
      const top=main.querySelector(".part-bar").getBoundingClientRect().top;
      window.scrollBy({top:Math.max(top-104,rect.bottom-innerHeight+24),behavior:"instant"});
      node.focus({preventScroll:true});
    }
  }
  watchPresaleEnd(page);
}

function setCreateStoryMenu(open) {
  createStoryOptions.hidden = !open;
  createStoryButton.setAttribute("aria-expanded", String(open));
}

function showCreateStoryNode() {
  if (!walletIsConnected()) {
    showWalletConnect(showCreateStoryNode);
    return;
  }
  const editable = projectFilms.filter((film) => filmStates.has(film.id) && projectEditAccess(film).canEdit);
  if (!editable.length) {
    openSheet("创建故事节点", `<p class="dialog-intro">当前没有可编辑的叙事。</p><a class="button primary" ${routeLink("project-create")}>提报叙事</a>`);
    return;
  }
  const preferred=editable.find(f=>f.id===activePage.film?.id) || editable[0];
  const selected=preferred.id===activePage.film?.id && (activePage.view==="player"||activePage.view==="watch-detail")
    ? editions.get(preferred.id)[activePage.edition]||latestEpisode(preferred) : filmStates.get(preferred.id);
  openSheet("创建故事节点", `
    <form id="create-node-form" class="create-node-form">
      <p class="dialog-intro">编剧或制作可免费创建草稿。</p>
      <label class="field"><span>叙事与剧集</span><select name="project" required>
        ${editable.flatMap(film => {
          const states=editions.get(film.id);
          return states.map(s=>`<option value="${film.id}" data-edition="${s.edition}"${s===selected ? " selected":""}>${htmlText(film.title)}${film.topic?" · "+htmlText(editionName(s)):""}</option>`);
        }).join("")}
      </select></label>
      <button class="button primary" type="submit">${icon("plus")}创建节点</button>
    </form>`);
  sheet.querySelector("#create-node-form").onsubmit = (event) => {
    event.preventDefault();
    const option=event.currentTarget.elements.project.selectedOptions[0];
    const state=editions.get(option.value)?.[option.dataset.edition];
    if (!state || !projectEditAccess(state.film).canEdit) return;
    const createNode = () => {
      if (!teamPermission(state.film, state.team, "script", "video")) return;
      selectEdition(state.film,state.edition);
      const id = appendStoryNode(state.draft,null,currentCrew(state.team).id);
      saveDraft(state);
      navigate(routes.get(routeHash("studio-detail", state.film)), false, id);
    };
    if (teamPermission(state.film, state.team, "script", "video")) createNode();
    else showCrewRoles(state, { allowed: ["script", "video"], reason: "以编剧或制作身份创建节点。", done: createNode });
  };
}

function renderHeaderWallet() {
  if (!walletIsConnected()) {
    headerWallet.innerHTML = `<button class="wallet-entry wallet-connect" type="button" id="header-connect">${icon("wallet")}连接钱包</button>`;
    headerWallet.querySelector("#header-connect").onclick = showWalletConnect;
    return;
  }

  const { totalUsd } = walletPortfolio();
  headerWallet.innerHTML = `
    <a class="wallet-entry wallet-balance" ${routeLink("holdings")}${activePage.view === "holdings" ? ' aria-current="page"' : ""} aria-label="我的资产，折合 ${usdFormatter.format(totalUsd)}">
      ${icon("wallet")}<span><small>资产折合</small><strong>${usdFormatter.format(totalUsd)}</strong></span>${icon("right")}
    </a>`;
}

function changeWallet(connected) {
  setWalletConnection(connected);
  if (activePage.vote || activePage.studio || ["holdings","watch-detail"].includes(activePage.view)) {
    renderPage(activePage);
  } else {
    renderHeaderWallet();
    main.querySelector("[data-token-detail]")?.dispatchEvent(new Event("walletchange"));
    main.querySelector("#request-form")?.dispatchEvent(new Event("walletchange"));
  }
  notify(connected ? "演示钱包已连接" : "钱包已断开");
}

function showWalletConnect(onConnected) {
  openSheet("连接钱包", `
    <p class="dialog-intro">使用本地演示账户，不涉及真实资金。</p>
    <button class="button primary" type="button" id="connect-demo-wallet">${icon("wallet")}连接演示钱包</button>`);
  sheet.querySelector("#connect-demo-wallet").onclick = () => {
    sheet.close();
    changeWallet(true);
    if (typeof onConnected === "function") onConnected();
  };
}

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2800);
}

function openSheet(title, body) {
  restoreMobileQuote();
  for (const video of sheet.querySelectorAll("video")) video.pause();
  sheet.innerHTML = `
    <div class="dialog-heading">
      <h2 id="dialog-heading">${htmlText(title)}</h2>
      <button class="icon-button" id="close-sheet" type="button" aria-label="关闭" autofocus>${icon("close")}</button>
    </div>
    <div class="dialog-body">${body}</div>`;
  sheet.setAttribute("aria-labelledby", "dialog-heading");
  sheet.querySelector("#close-sheet").onclick = () => sheet.close();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop=0;
}

sheet.addEventListener("click", (event) => {
  if (event.target !== sheet) return;
  const box = sheet.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) sheet.close();
});
sheet.addEventListener("close", () => {
  if (!sheet.open) {
    restoreMobileQuote();
    for (const video of sheet.querySelectorAll("video")) video.pause();
  }
});


function showAsset(asset) {
  openSheet(asset.title, `<video class="asset-video" src="${asset.file}" poster="${asset.poster}" controls playsinline preload="metadata"></video>`);
}

function showSuggestions(suggestions, apply) {
  openSheet("AI 建议", `
    <p class="dialog-intro">预设建议 · 可应用到当前选择节点</p>
    <div class="suggestions">${suggestions.map((idea, i) => `
      <article><strong>${idea.label}</strong><p>${idea.prompt}</p><p>${idea.labels.join(" ／ ")}</p>
      <button class="button outline" data-suggestion="${i}" type="button">应用这条建议${icon("right")}</button></article>`).join("")}</div>`);
  for (const button of sheet.querySelectorAll("[data-suggestion]")) {
    button.onclick = () => {
      apply(suggestions[Number(button.dataset.suggestion)]);
      sheet.close();
      notify("建议已填入草稿");
    };
  }
}

function showCollaboration(state) {
  const group=currentCrew(state.team);
  openSheet("成员与权限", `
    ${crewDirectory(state)}
    ${group.members[crewActor]?`<a class="button outline" href="#studio/crews/${group.id}" data-route>剧组详情与画布</a>`:""}
    <button class="button outline" id="edit-crew">选择剧组</button>`);
  sheet.querySelector("#edit-crew").onclick=()=>showCrewRoles(state);
}

document.querySelector(".skip-link").onclick = (event) => {
  event.preventDefault();
  main.focus();
};

createStoryButton.onclick = () => setCreateStoryMenu(createStoryOptions.hidden);
document.querySelector("#create-story-node").onclick = () => {
  setCreateStoryMenu(false);
  showCreateStoryNode();
};
document.querySelector(".header-create").onkeydown = (event) => {
  if (event.key !== "Escape" || createStoryOptions.hidden) return;
  event.preventDefault();
  setCreateStoryMenu(false);
  createStoryButton.focus();
};
document.addEventListener("click", (event) => {
  if (!event.target.closest(".header-create")) setCreateStoryMenu(false);
  const jump=event.target.closest("button[data-work-node]");
  if (jump) {
    const {workFilm,workEdition,workNode}=jump.dataset;
    const state=editions.get(workFilm)?.[workEdition];
    if (!state || !projectEditAccess(state.film).canEdit || !Object.hasOwn(state.draft, workNode)) return;
    selectEdition(state.film,state.edition);
    navigate(resolveRoute(productionHash(state.film,workNode)));
    return;
  }
  const link = event.target.closest("a[data-route]");
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const page = resolveRoute(link.hash);
  if (!page) return;
  event.preventDefault();
  navigate(page, link.hasAttribute("data-route-back"));
});

window.addEventListener("hashchange", () => {
  const page = pageFromHash();
  if (page.hash !== activePage.hash) renderPage(page);
});

renderPage(pageFromHash(), false);
