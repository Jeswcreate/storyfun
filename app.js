"use strict";

const main = document.querySelector("#main");
const sheet = document.querySelector("#sheet");
const toast = document.querySelector("#toast");
const homeNav = document.querySelector("#nav-home");
const storiesNav = document.querySelector("#nav-stories");
const voteNav = document.querySelector("#nav-vote");
const headerWallet = document.querySelector("#header-wallet");
const createStoryButton = document.querySelector("#create-story");
const createStoryOptions = document.querySelector("#create-story-options");
const pages = {
  "watch-list": { title: "剧集列表" },
  "watch-detail": { title: "剧集详情" },
  "vote-list": { title: "分支视频投票", vote: true, hash: "#vote" },
  "vote-all": { title: "全部剧集投票", vote: true, hash: "#vote/all" },
  "vote-history": { title: "历史投票", vote: true, hash: "#vote/history" },
  "vote-detail": { title: "分支视频投票", vote: true },
  player: { title: "播放短片", suffix: "/play" },
  "studio-list": { title: "项目列表", studio: true },
  "studio-detail": { title: "项目详情", studio: true },
  "project-create": { title: "创建项目", studio: true, hash: "#create" },
  preview: { title: "预览作品", studio: true, suffix: "/preview" },
  holdings: { title: "我的资产", hash: "#wallet" }
};

const interactiveFilms = films.filter((film) => film.story);
const projectFilms = [...localProjectDrafts.map(localProjectFilm), ...films.map(studioProject)];
for (const order of demoPurchases) applyDemoPurchase(order);
const routes = new Map(Object.entries(pages).flatMap(([view, page]) => {
  const entries = (page.hash || view.endsWith("-list")) ? [null] : page.suffix ? interactiveFilms : page.studio ? projectFilms : films;
  return entries.map((film) => {
    const hash = routeHash(view, film);
    return [hash, { ...page, view, film, hash }];
  });
}));

function buildFilmState(film) {
  const suffix = film.id === "after-last-train" ? "" : ":" + film.id;
  const storage = Object.fromEntries(Object.entries(keys).map(([kind, key]) => [kind, key + suffix]));
  storage.route = storage.discovered + ":route-v1";
  const saved = restoreStory(film, readLocal(storage.story, film.story));
  const production = readLocal(storage.production, {});
  const elections = readLocal(storage.election, {});
  if (film.id === "after-last-train" && saved.choice) {
    seedTrainChoice(film, saved.choice, production, elections);
  }
  restoreCommunityVideos(film, saved, production, elections);
  restoreVotingRecords(film, saved, production, elections);
  for (const [id, { current }] of Object.entries(elections)) {
    if (saved[id] && current && Object.hasOwn(film.assets, current.clip)) saved[id].asset = current.clip;
  }
  const plays = readLocal(storage.plays, {});
  const progress = restoreRouteProgress(film, saved, storage, plays);
  return {
    film, storage, saved, draft: structuredClone(saved),
    progress, watched: progress.watched,
    comments: readLocal(storage.comments, film.comments),
    team: { memberId: "self", data: readLocal(storage.team, initialTeamData(film)) },
    plays,
    production,
    elections,
    zoom: 100
  };
}

const filmStates = new Map(projectFilms.filter((film) => film.story).map((film) => [film.id, buildFilmState(film)]));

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

function resolveRoute(hash) {
  if (routes.has(hash)) return routes.get(hash);
  const archive = /^#vote\/history\/([a-z0-9-]+)$/.exec(hash);
  if (archive) {
    const state = filmStates.get(archive[1]);
    if (!state || (state.film.localProject && !hasVotingHistory(state))) return routes.get("#vote/history");
    return { ...routes.get("#vote/history"), film: state.film, hash };
  }
  const vote = /^#vote\/([a-z0-9-]+)$/.exec(hash);
  if (vote) {
    const state = filmStates.get(vote[1]);
    if (state && (!state.film.localProject || hasPublicNodes(state) || openVoteIds(state).length || hasVotingHistory(state))) {
      return { ...pages["vote-detail"], view: "vote-detail", film: state.film, hash };
    }
    return routes.get("#vote");
  }
  const section = /^#watch\/([a-z0-9-]+)\/(trade|vote)$/.exec(hash);
  if (section) {
    const film = filmStates.get(section[1])?.film;
    if (!film) return;
    if (section[2] === "vote") return resolveRoute(routeHash("vote-detail", film));
    const detail = routes.get(routeHash("watch-detail", film)) ?? { ...pages["watch-detail"], view: "watch-detail", film };
    return { ...detail, hash, section: section[2] };
  }
  const project = filmStates.get(/^#watch\/(project-[a-z0-9-]+)$/.exec(hash)?.[1]);
  if (project?.film.localProject && hasPublicNodes(project)) {
    return { ...pages["watch-detail"], view: "watch-detail", film: project.film, hash };
  }
  const match = /^#studio\/([a-z0-9-]+)\/node\/([a-z0-9-]+)$/.exec(hash);
  if (!match) return;
  const [, filmId, node] = match;
  const state = filmStates.get(filmId);
  if (!state) return;
  const story = projectEditAccess(state.film).canEdit ? state.draft : state.saved;
  if (!Object.hasOwn(story, node)) return;
  return { hash, view: "production", studio: true, title: "视频制作画布", film: state.film, node };
}

function pageFromHash() {
  const page = resolveRoute(location.hash);
  if (page?.vote && page.hash !== location.hash) history.replaceState(history.state, "", page.hash);
  return page ?? routes.get(location.hash.startsWith("#studio/") ? "#studio" : "#watch");
}

function productionHash(film, node) {
  return routeHash("studio-detail", film) + "/node/" + node;
}

function focusStorySection(page) {
  const target = page.section === "trade" && main.querySelector(".token-quote");
  if (!target || target.hidden) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start" });
}

function navigate(page, back = false, initialNode) {
  if (page.hash === activePage.hash) {
    if (initialNode) renderPage(page, true, initialNode);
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

function renderPage(page, focus = true, initialNode) {
  toast.hidden = true;
  activePage = page;
  setCreateStoryMenu(false);
  if (sheet.open) sheet.close();
  viewCleanup?.();
  viewCleanup = undefined;
  const { view, film } = page;
  const state = film && filmStates.get(film.id);
  document.title = [film?.title, page.title, "StoryFun"].filter(Boolean).join(" · ");
  homeNav.removeAttribute("aria-current");
  storiesNav.removeAttribute("aria-current");
  voteNav.removeAttribute("aria-current");
  if (view !== "holdings") (page.vote ? voteNav : page.studio ? storiesNav : homeNav).setAttribute("aria-current", "page");
  renderHeaderWallet();

  if (state && page.studio && !projectEditAccess(film).canEdit) {
    showCrewGate(main, state);
  } else if (view === "holdings") {
    renderHoldings(main, { filmStates, onConnect: showWalletConnect, onDisconnect: () => changeWallet(false) });
  } else if (view === "project-create") {
    renderCreateProject(main, saveLocalProject);
  } else if (page.vote) {
    renderVoting(main, view, state);
  } else if (film && !state) {
    renderCoverDetail(main, film, page.studio);
  } else if (view === "watch-list") {
    renderWatchList(main, projectFilms.filter((item) => !item.localProject || publishedExtras(filmStates.get(item.id)).length), filmStates);
  } else if (view === "watch-detail") {
    if (state.film.preproduction) renderCoverDetail(main, film, false);
    else if (film.localProject) renderCommunityDetail(main, state);
    else renderWatchDetail(main, film, state.saved, state.watched,
      () => navigate(routes.get(routeHash("player", film))),
      () => showRoutes(film, state.saved, state.progress,
        (id) => navigate(routes.get(routeHash("player", film)), false, id)));
    mountPublishedExtras(main, state);
  } else if (view === "studio-list") {
    renderStudioList(main, projectFilms, filmStates);
  } else if (view === "production") {
    const story = projectEditAccess(film).canEdit ? state.draft : state.saved;
    if (!Object.hasOwn(story, page.node)) {
      navigate(routes.get(routeHash("studio-detail", film)), true);
      return;
    }
    viewCleanup = renderProduction(main, page.rehearsal ?? state, page.node, {
      onSettings: () => navigate(routes.get(routeHash("studio-detail", film)), false, page.node),
      onTeam: () => showCollaboration(state, page.node),
      onRehearse: () => {
        const rehearsal = page.rehearsal ? undefined : trainChoiceRehearsal(state);
        renderPage({ ...page, rehearsal });
      }
    });
  } else if (view === "studio-detail") {
    viewCleanup = renderStudio(main, {
      ...state,
      initialNode,
      onZoom: (level) => { state.zoom = level; },
      onSave: () => {
        if (!teamPermission(film, state.team, "script", "video")) return false;
        state.saved = structuredClone(state.draft);
        const persisted = writeLocal(state.storage.story, state.saved);
        notify(persisted ? (film.preproduction ? "剧情草稿已保存" : "更改已保存，观看端已同步") : "更改已应用到当前会话");
        return persisted;
      },
      onPreview: () => navigate(routes.get(routeHash("preview", film))),
      onAsset: (id) => showAsset(film.assets[id]),
      onCollab: (node) => showCollaboration(state, node),
      onSuggest: (apply) => {
        if (teamPermission(film, state.team, "script")) showSuggestions(film.suggestions, apply);
      }
    });
  } else {
    const preview = view === "preview";
    const draftPreview = preview && projectEditAccess(film).canEdit;
    const story = draftPreview ? structuredClone(state.draft) : state.saved;
    const progress = preview ? { watched: [], preview: true } : state.progress;
    const detail = routes.get(routeHash(preview ? "studio-detail" : "watch-detail", film));
    viewCleanup = mountPlayer(main, {
      film, story, preview, draftPreview, progress, initialNode,
      onBack: () => navigate(detail, true),
      onVisit: (id) => {
        if (preview) return;
        progress.current = id;
        if (!progress.seen.includes(id)) progress.seen.push(id);
        writeLocal(state.storage.route, progress);
      },
      onPlay: (id) => recordStoryPlayback(state, id),
      onExtra: (id) => playExtra(state, id, preview)
    });
  }

  window.scrollTo({ top: 0, behavior: "instant" });
  if (focus && !initialNode && view !== "player" && view !== "preview") main.focus({ preventScroll: true });
  if (page.section) focusStorySection(page);
}

function saveLocalProject(project) {
  if (!writeLocal(localProjectsKey, [project, ...localProjectDrafts])) return false;
  localProjectDrafts.unshift(project);
  const film = localProjectFilm(project);
  projectFilms.unshift(film);
  filmStates.set(film.id, buildFilmState(film));
  const view = "studio-detail";
  const hash = routeHash(view, film);
  const page = { ...pages[view], view, film, hash };
  routes.set(hash, page);
  navigate(page);
  notify("项目草稿已创建");
  return true;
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
    openSheet("创建故事节点", `<p class="dialog-intro">当前没有可编辑的项目。</p><a class="button primary" ${routeLink("project-create")}>创建项目</a>`);
    return;
  }
  openSheet("创建故事节点", `
    <form id="create-node-form" class="create-node-form">
      <p class="dialog-intro">仅展示持仓达标的故事。创建节点需要编剧或 AI 导演岗位。</p>
      <label class="field"><span>所属故事</span><select name="project" required>
        ${editable.map((film) => `<option value="${film.id}"${activePage.film === film ? " selected" : ""}>${htmlText(film.title)} · $${projectEditAccess(film).symbol}</option>`).join("")}
      </select></label>
      <button class="button primary" type="submit">${icon("plus")}创建节点</button>
    </form>`);
  sheet.querySelector("#create-node-form").onsubmit = (event) => {
    event.preventDefault();
    const state = filmStates.get(event.currentTarget.elements.project.value);
    if (!state || !projectEditAccess(state.film).canEdit) return;
    const createNode = () => {
      if (!teamPermission(state.film, state.team, "script", "video")) return;
      const id = appendStoryNode(state.draft);
      navigate(routes.get(routeHash("studio-detail", state.film)), false, id);
    };
    if (teamPermission(state.film, state.team, "script", "video")) createNode();
    else showCrewRoles(state, { allowed: ["script", "video"], reason: "选择编剧或 AI 导演即可继续创建节点。", done: createNode });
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
  if (activePage.vote || ["holdings", "studio-detail", "studio-list", "production", "preview"].includes(activePage.view)) {
    renderPage(activePage);
  } else {
    renderHeaderWallet();
    main.querySelector("[data-token-detail]")?.dispatchEvent(new Event("walletchange"));
    main.querySelector("#create-project-form")?.dispatchEvent(new Event("walletchange"));
  }
  notify(connected ? "演示钱包已连接" : "钱包已断开");
}

function showWalletConnect(onConnected) {
  openSheet("连接钱包", `
    <p class="dialog-intro">连接演示钱包后可查看资产，并按持币门槛解锁项目编辑。</p>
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
}

sheet.addEventListener("click", (event) => {
  if (event.target !== sheet) return;
  const box = sheet.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) sheet.close();
});
sheet.addEventListener("close", () => {
  if (!sheet.open) for (const video of sheet.querySelectorAll("video")) video.pause();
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

function showCollaboration(state, node) {
  const { film, draft, saved, comments, storage, team } = state;
  const { canEdit } = projectEditAccess(film);
  const story = canEdit ? draft : saved;
  const actor = projectMember(team);
  const joined = activeCrewRole(state);
  const canGrant = teamPermission(film, team, "lead");
  openSheet("项目协作", `
    <div class="team-directory">${Object.keys(teamMembers).map((id) => {
      const person = projectMember(team, id);
      const role = teamRoles[person.role] ?? { label: "只读浏览", description: "选择岗位后可以参与创作和批注。" };
      return `<div class="team-directory-member">
        <span class="team-avatar" style="--member-color:${person.color}">${person.name[0]}</span>
        <div><strong>${person.name} · ${role.label}${id === team.memberId ? "（当前）" : ""}</strong><p>${role.description}</p></div>
        ${canGrant && !["lead", "self"].includes(id) ? `<select aria-label="授予${person.name}的角色" data-team-grant="${id}">${Object.entries(teamRoles).filter(([key]) => key !== "lead").map(([key, option]) => `<option value="${key}"${key === person.role ? " selected" : ""}>${option.label}</option>`).join("")}</select>` : ""}
      </div>`;
    }).join("")}</div>
    <h3 class="comment-heading">节点批注</h3>
    <div id="comments" class="comments" aria-live="polite"></div>
    ${canEdit && story[node] && !joined ? '<button class="button outline" type="button" id="join-comment">选择岗位后批注</button>' : ""}
    ${joined && story[node] ? `<form class="comment-form" id="comment-form">
      <label class="field"><span>批注到 ${htmlText(story[node]?.title || storyNodeMeta(node).type)}</span>
      <textarea name="comment" rows="2" maxlength="160" required placeholder="写下对这个节点的修改意见…"></textarea></label>
      <button class="button primary" type="submit">添加批注</button>
    </form>` : ""}`);
  const list = sheet.querySelector("#comments");
  for (const select of sheet.querySelectorAll("[data-team-grant]")) select.onchange = (event) => {
    if (!teamPermission(film, team, "lead")) return;
    const { value: role, dataset: { teamGrant: id } } = event.currentTarget;
    if (["lead", "self"].includes(id) || !Object.hasOwn(teamMembers, id) || role === "lead" || !Object.hasOwn(teamRoles, role)) return;
    if (teamCommit(state, { grants: { ...team.data.grants, [id]: role } })) {
      renderPage(activePage, true, activePage.view === "studio-detail" && story[node] ? node : undefined);
      showCollaboration(state, node);
    } else event.currentTarget.value = projectMember(team, id).role;
  };
  function drawComments() {
    list.innerHTML = [...comments].reverse().map((comment) => `
      <article><div><strong>${htmlText(comment.author)}</strong><span>${htmlText(comment.role)} · ${htmlText(story[comment.node]?.title || storyNodeMeta(comment.node).type)}</span></div>
      <p>${htmlText(comment.text)}</p></article>`).join("");
  }
  drawComments();
  if (!canEdit || !story[node]) return;
  if (!joined) {
    sheet.querySelector("#join-comment").onclick = () => showCrewRoles(state, {
      reason: "选择岗位后即可添加节点批注。",
      done: () => {
        renderPage(activePage, true, activePage.view === "studio-detail" ? node : undefined);
        showCollaboration(state, node);
        sheet.querySelector("#comment-form").elements.comment.focus();
      }
    });
    return;
  }
  sheet.querySelector("#comment-form").onsubmit = (event) => {
    event.preventDefault();
    if (activeCrewRole(state) !== joined) return;
    const field = event.currentTarget.elements.comment;
    const value = field.value.trim();
    if (!value) {
      field.value = "";
      field.reportValidity();
      return;
    }
    comments.push({ author: actor.name, role: teamRoles[actor.role].label, node, text: value });
    writeLocal(storage.comments, comments);
    drawComments();
    list.scrollTop = 0;
    field.value = "";
    field.focus();
  };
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
