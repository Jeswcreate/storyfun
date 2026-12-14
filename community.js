"use strict";

function activeCrewRole(state) {
  const role = state.team.data.grants.self;
  return teamPermission(state.film, state.team, role) ? role : null;
}

function crewStatus(state, access = projectEditAccess(state.film)) {
  const { balance, editMinimum, canEdit, symbol } = access;
  if (balance === null) return { group: "guest", label: "待连接钱包" };
  if (!canEdit) return {
    group: balance ? "short" : "empty",
    label: balance ? "持仓不足" : "未持仓",
    note: `还需 ${tokenNumber(editMinimum - balance)} $${symbol} 才能参与制作`
  };
  const role = activeCrewRole(state);
  const { application, approvedRoles = [] } = state.team.data;
  const approved = approvedRoles.filter((key) => teamRoles[key]?.restricted).map((key) => teamRoles[key].label);
  if (application && teamRoles[application]?.restricted) {
    return { group: "pending", label: teamRoles[application].label + "申请待授权",
      note: role ? "当前岗位 · " + teamRoles[role].label : "只读浏览中，可先选择其他岗位" };
  }
  if (role) return { group: "joined", label: "已加入 · " + teamRoles[role].label,
    note: teamRoles[role].restricted ? "已获岗位授权" : "" };
  if (approved.length) return { group: "invited", label: approved.join("、") + "已授权",
    note: "只读浏览中，选择已授权的岗位即可上岗" };
  return { group: "unassigned", label: "达标未选岗", note: "只读浏览中，想参与创作时再选择岗位。" };
}

function crewHint(state) {
  const status = crewStatus(state);
  if (status.group === "joined") return teamRoles[activeCrewRole(state)].description;
  if (status.group === "unassigned") return status.note;
  return status.label + " · " + status.note;
}

function showCrewGate(main, state) {
  const { film } = state;
  const access = projectEditAccess(film);
  const { symbol, balance, editMinimum } = access;
  const publicStory = (!film.localProject && !film.preproduction) || hasPublicNodes(state);
  main.innerHTML = `<div class="page crew-entry">
    ${detailBar("studio-list", "返回故事中心", "剧组招募")}
    <section class="crew-banner">
      <img src="${htmlText(film.cover)}" alt="">
      <div><p>${htmlText(film.title)} · $${symbol}</p><h1>${balance === null ? "连接钱包参与共创" : "持仓未达共创门槛"}</h1>
        ${renderProjectAccess(access)}
      </div>
    </section>
    <section class="crew-blocked"><p>${balance === null ? "连接钱包后验证项目持仓。" : `还需 ${tokenNumber(editMinimum - balance)} $${symbol} 才能进入制作画布。`}
      ${publicStory ? `观看剧集无需达标，持有 $${symbol} 即可投票。` : balance !== null && !balance ? "当前未持有该故事 Token。" : ""}</p>
      <div class="actions">${balance === null ? '<button type="button" class="button primary" id="join-connect">连接钱包</button>' : buyTokenLink(film)}
      ${voteLink(state)}
      ${publicStory || film.preproduction ? `<a class="button outline" ${routeLink("watch-detail", film)}>查看故事详情</a>` : ""}</div></section>
  </div>`;
  if (balance === null) main.querySelector("#join-connect").onclick = () => showWalletConnect();
}

function showCrewRoles(state, { allowed, reason, done = () => renderPage(activePage) } = {}) {
  const { film, team } = state;
  if (!projectEditAccess(film).canEdit) return;
  const role = activeCrewRole(state);
  const jobs = Object.entries(teamRoles).filter(([key]) => !allowed || allowed.includes(key));
  const applying = jobs.find(([key]) => key === team.data.application)?.[0];
  const redraw = () => {
    const hint = main.querySelector("#crew-hint");
    if (hint && activePage.film?.id === film.id) hint.textContent = crewHint(state);
    showCrewRoles(state, { allowed, reason, done });
  };
  function choose(key) {
    if (!projectEditAccess(film).canEdit || (key && !jobs.some(([id]) => id === key))) return;
    if (key && teamRoles[key].restricted && !team.data.approvedRoles?.includes(key)) {
      if (!team.data.application && teamCommit(state, { application: key })) redraw();
      return;
    }
    if (!teamCommit(state, { grants: { ...team.data.grants, self: key } })) return;
    sheet.close();
    done(key);
  }
  openSheet(role ? "切换岗位身份" : "选择岗位身份", `<div class="crew-picker">
    <p class="dialog-intro">《${htmlText(film.title)}》 · ${reason || "每个故事同时担任一个岗位。切换岗位会保留已有署名。"}</p>
    ${applying ? `<section class="crew-pending"><div><strong>${teamRoles[applying].label}申请待授权</strong><p>项目发起人同意后可上岗。</p></div>
      <button id="review-application" type="button" class="button outline">演示发起人处理</button></section>` : ""}
    <div class="crew-jobs">${jobs.map(([key, job]) => {
      const restricted = job.restricted && !team.data.approvedRoles?.includes(key);
      const current = role === key;
      return `<button class="crew-job" type="button" data-job="${key}" aria-pressed="${current}" ${applying && restricted ? "disabled" : ""}>
        <span>${icon(job.icon)}<small>${current ? "当前岗位" : restricted ? "需授权" : job.restricted ? "已授权" : "可直接加入"}</small></span>
        <strong>${job.label}</strong><span>${job.description}</span>
        <b>${applying === key ? "等待授权" : restricted ? "申请岗位" : current ? "继续共创" : "选择岗位"}${icon("right")}</b>
      </button>`;
    }).join("")}</div>
    <div class="crew-actions">${role && !allowed ? '<button class="text-button" type="button" id="crew-browse">切换为只读浏览</button>' : ""}
      <button class="button outline" type="button" id="crew-return">${role ? "取消" : "暂不选择，继续浏览"}</button></div>
  </div>`);
  sheet.querySelector("#crew-return").onclick = () => sheet.close();
  if (role && !allowed) sheet.querySelector("#crew-browse").onclick = () => choose(null);
  for (const button of sheet.querySelectorAll("[data-job]")) button.onclick = () => choose(button.dataset.job);
  if (applying) sheet.querySelector("#review-application").onclick = () => {
    openSheet("项目发起人 · 授权演示", `<p class="dialog-intro">${htmlText(film.title)} · ${teamRoles[applying].label}申请</p>
      <p>${teamRoles[applying].description}</p>
      <div class="crew-actions"><button type="button" class="button outline" id="decline-job">拒绝</button>
      <button type="button" class="button primary" id="allow-job">同意授权</button></div>`);
    function decide(granted) {
      if (team.data.application !== applying || !projectEditAccess(film).canEdit) return;
      const update = { application: null };
      if (granted) update.approvedRoles = [...(team.data.approvedRoles ?? []), applying];
      if (teamCommit(state, update)) redraw();
    }
    sheet.querySelector("#allow-job").onclick = () => decide(true);
    sheet.querySelector("#decline-job").onclick = () => decide(false);
  };
}

function crewControls(state, membersId) {
  const role = activeCrewRole(state);
  return `<div class="crew-controls" role="group" aria-label="剧组协作">
    <button class="button" type="button" id="crew-role" aria-haspopup="dialog">
      ${icon(role ? teamRoles[role].icon : "swapVertical")}${role ? "我的岗位 · " + teamRoles[role].label : "选择岗位身份"}${role ? icon("swapVertical") : ""}
    </button>
    <button id="${membersId}" class="button outline" type="button" aria-haspopup="dialog">${icon("people")}成员与权限</button>
  </div>`;
}

function crewToolbar(state) {
  return `<div class="crew-toolbar">
    <button type="button" id="crew-ballots">${icon("branch")}选片进度</button>
    <button type="button" id="crew-credits">${icon("wallet")}贡献与激励</button>
    <span id="crew-hint">${crewHint(state)}</span>
  </div>`;
}

function bindCrewToolbar(main, state, node, done) {
  main.querySelector("#crew-role").onclick = () => showCrewRoles(state, { done });
  main.querySelector("#crew-credits").onclick = () => showCredits(state, node);
  main.querySelector("#crew-ballots").onclick = () => showBallotQueue(state);
}

function showBallotQueue(state) {
  const items = [];
  for (const [id, election] of Object.entries(state.elections)) {
    if (!state.saved[id]) continue;
    for (const round of [election.round, election.nextRound]) {
      if (!round || round.phase === "closed") continue;
      const pending = branchEntries(round).filter(([, item]) => item.status === "pending").length;
      const ready = branchEntries(round, true).length;
      const action = round.phase === "voting" ? "投票中" : pending ? "待审片" : !ready ? "已退回" :
        election.round.phase === "voting" ? "等待上轮结束" : "待发起投票";
      const detail = round.phase === "voting" ? `${ready} 个候选 · 已投 ${tokenNumber(branchVoteTotal(round))} 票` :
        `${pending} 个待审核 · ${ready} 个已通过`;
      items.push(`<a href="${productionHash(state.film, id)}" data-route data-queue-item>
        <div><strong>${htmlText(state.saved[id].title)}</strong><small>第 ${round.number} 轮 · ${detail}</small></div><span>${action}</span>${icon("right")}</a>`);
    }
  }
  openSheet("选片进度", `<p class="dialog-intro">监制审片 → 制片人发起投票 → 持币观众投票 → 公布当选版本</p>
    <div class="crew-queue">${items.join("") || "<p>目前没有待处理的审片或投票。</p>"}</div>`);
  for (const link of sheet.querySelectorAll("[data-queue-item]")) link.onclick = () => {
    sheet.close();
    if (activePage.hash === link.hash) main.querySelector("#production-workflow")?.scrollIntoView({ block: "nearest" });
  };
}

// Archive only versions that actually lost to a winner, never failed reviews or ties.
function restoreCommunityVideos(film, saved, production, elections) {
  const sample = {
    "after-last-train": ["train-choice", "train", 368, 932],
    "fog-harbor": ["opening", "b", 277, 810],
    "sunday-lost-and-found": ["opening", "a", 392, 1024]
  }[film.id];
  if (sample) {
    const [id, asset, votes, total] = sample;
    const seeded = elections[id]?.trainBallot || Object.values(elections[id]?.results ?? {})
      .some((result) => result.number === 1 && result.total === total);
    if (saved[id]?.asset && film.assets[asset] && (seeded || (!elections[id]?.round && !elections[id]?.current))) {
      const data = production[id] ??= defaultProduction(film, saved[id]);
      function example(clip) {
        const found = data.versions.findIndex((v) => v.archiveExample && v.asset === clip);
        if (found >= 0) return found;
        const { versions, ...settings } = defaultProduction(film, { asset: clip });
        return data.versions.push({ ...settings, asset: clip, author: "producer", archiveExample: true }) - 1;
      }
      const original = seeded ? film.story[id].asset : saved[id].asset;
      const winner = example(original);
      const other = example(asset);
      elections[id] ??= {
        current: { version: winner, clip: saved[id].asset },
        results: { [winner]: { number: 1, votes: total - votes, total }, [other]: { number: 1, votes, total } },
        archive: { [other]: { number: 1, votes, total } }
      };
    }
  }
  // The demo wallet holds FOG but cannot join its crew. Keep a public ballot
  // here so that the audience's independent voting eligibility is visible.
  if (film.id === "fog-harbor" && saved.choice && !saved.choice.asset &&
      (!elections.choice || elections.choice.communityDemo)) {
    const data = production.choice ??= defaultProduction(film, saved.choice);
    const candidates = {};
    for (const [asset, initialVotes] of [["a", 324], ["b", 275]]) {
      let index = data.versions.findIndex((item) => item.communityDemo && item.asset === asset);
      if (index < 0) {
        const { versions, ...settings } = defaultProduction(film, { asset });
        index = data.versions.push({ ...settings, asset, author: "producer", communityDemo: true }) - 1;
      }
      candidates[index] = { author: "producer", reviewer: "reviewer", status: "approved", initialVotes };
    }
    elections.choice ??= { communityDemo: true, round: { number: 1, phase: "voting", votes: {}, candidates } };
  }
  for (const [id, data] of Object.entries(production)) {
    const election = elections[id];
    if (election?.round?.phase === "closed") archiveLosingVersions(election);
    for (const version of data.versions) {
      if (!version.reference || !referenceAllowed(film, id, data, version)) continue;
      const source = projectFilms.find((item) => item.id === version.reference.filmId);
      const clip = source?.assets[version.reference.asset];
      if (clip && !clip.reference) film.assets[version.asset] = { ...clip, reference: true };
    }
  }
}

function archiveLosingVersions(election) {
  const { round } = election;
  if (round.outcome !== "winner") return;
  election.archive = { ...election.archive };
  for (const [key] of branchEntries(round, true)) {
    if (Number(key) === round.winner) continue;
    election.archive[key] = { number: round.number, votes: branchVoteCount(round, key), total: branchVoteTotal(round), author: round.candidates[key].author };
  }
}

function availableVersions(state, id) {
  const list = [];
  for (const source of filmStates.values()) {
    for (const [nodeId, election] of Object.entries(source.elections)) {
      if (!source.saved[nodeId] || (source.film === state.film && nodeId === id)) continue;
      for (const [key, result] of Object.entries(election.archive ?? {})) {
        const index = Number(key);
        const version = source.production[nodeId]?.versions[index];
        if (!version || version.reference || !source.film.assets[version.asset] || index === election.current?.version) continue;
        if (election.nextRound?.candidates[key] || (election.round?.phase !== "closed" && election.round?.candidates[key])) continue;
        const author = version.author ?? result.author ?? election.round?.candidates[key]?.author;
        if (!teamMembers[author]) continue;
        list.push({
          key: source.film.id + "/" + nodeId + "/" + index, index, result, author,
          filmId: source.film.id, filmTitle: source.film.title, nodeId, nodeTitle: source.saved[nodeId].title,
          asset: version.asset, clip: source.film.assets[version.asset], credits: version.credits ?? baseCredits(author)
        });
      }
    }
  }
  return list.sort((a, b) => Number(b.filmId === state.film.id) - Number(a.filmId === state.film.id));
}

function referenceAllowed(film, id, data, version) {
  const ref = version.reference;
  if (!ref) return true;
  if (ref.targetFilm !== film.id || ref.targetNode !== id) return false;
  if (ref.filmId === film.id) return ref.nodeId !== id;
  const permission = data.permissions?.[ref.key];
  return permission?.status === "approved" && permission.author === ref.author &&
    permission.targetFilm === film.id && permission.targetNode === id;
}

function originLine(version) {
  const ref = version?.reference;
  if (!ref) return "";
  return `<p class="borrow-attribution">${icon("branch")}引用自《${htmlText(ref.filmTitle)}》 · ${htmlText(ref.nodeTitle)} · ${branchVersionLabel(ref.index)}<br>原作者 ${htmlText(teamMembers[ref.author].name)} · ${ref.filmId === ref.targetFilm ? "同故事引用" : "已获原作者授权"}</p>`;
}

function showVideoLibrary(state, id, data, onAdded) {
  const { team, film } = state;
  const allowed = () => !state.rehearsal && teamPermission(film, team, "video");
  if (!allowed()) return;
  if (!state.saved[id]?.title.trim()) { notify("先在剧情设置中命名并保存节点，再引用视频"); return; }
  const target = htmlText(state.saved[id].title);
  const items = availableVersions(state, id);
  const alreadyUsed = (item) => data.versions.some((version) => version.reference?.key === item.key);
  function permission(item) { return data.permissions?.[item.key]?.status; }
  function draw() {
    openSheet("引用落选视频", `<p class="dialog-intro">目标节点 · ${target}。仅展示已通过审核、投票落选的原创版本。引用后保留原署名，票数从零开始。</p>
      <div class="borrow-list">${items.map((item, n) => {
        const local = item.filmId === film.id;
        const status = permission(item);
        const ready = local || status === "approved";
        const label = alreadyUsed(item) ? "已引用" : ready ? "引用并送审" : status === "pending" ? (item.author === "self" ? "处理授权申请" : "演示原作者处理") : status === "rejected" ? "重新申请" : "申请授权";
        return `<article>
          <video src="${htmlText(item.clip.file)}" poster="${htmlText(item.clip.poster)}" controls playsinline preload="none"></video>
          <div><small>${local ? "同一故事" : status === "approved" ? "原作者已授权" : status === "pending" ? "等待原作者授权" : status === "rejected" ? "授权被拒绝" : "跨故事 · 需授权"}</small>
            <strong>${htmlText(item.clip.title)}</strong>
            <p>《${htmlText(item.filmTitle)}》 · ${htmlText(item.nodeTitle)}</p>
            <p>原作者 ${teamMembers[item.author].name} · 第 ${item.result.number} 轮 · ${tokenNumber(item.result.votes)} 票</p>
            <button type="button" class="button ${ready ? "primary" : "outline"}" data-borrow="${n}" ${alreadyUsed(item) ? "disabled" : ""}>${label}</button>
          </div>
        </article>`;
      }).join("") || "<p>暂无可引用的落选视频</p>"}</div>`);
    for (const button of sheet.querySelectorAll("[data-borrow]")) button.onclick = () => act(items[Number(button.dataset.borrow)]);
    const videos = sheet.querySelectorAll("video");
    for (const video of videos) video.onplay = () => {
      for (const other of videos) if (other !== video) other.pause();
    };
  }
  function store(changes) {
    const updated = { ...data, ...changes };
    const next = { ...state.production, [id]: updated };
    if (!writeLocal(state.storage.production, next)) { notify("无法保存，请检查浏览器存储空间"); return false; }
    Object.assign(data, changes);
    state.production[id] = data;
    return true;
  }
  function authorize(item, status) {
    if (!allowed()) return;
    const record = { status, author: item.author, targetFilm: film.id, targetNode: id };
    if (store({ permissions: { ...data.permissions, [item.key]: record } })) draw();
  }
  function act(item) {
    if (!item || !allowed() || alreadyUsed(item)) return;
    if (!availableVersions(state, id).some((source) => source.key === item.key)) { notify("该版本已不在可引用列表中"); return; }
    if (item.filmId !== film.id && permission(item) !== "approved") {
      if (permission(item) !== "pending") { authorize(item, "pending"); return; }
      openSheet(item.author === "self" ? "原作者授权" : "原作者授权 · 演示", `<p class="dialog-intro">原作者 · ${teamMembers[item.author].name}</p>
        <p>允许《${htmlText(film.title)}》的「${target}」引用《${htmlText(item.filmTitle)}》的「${htmlText(item.clip.title)}」参加选片并在当选后播放？</p>
        <p class="dialog-intro">仅限本节点，保留原作者与参与成员署名，不允许再次转授权。</p>
        <div class="crew-actions"><button type="button" id="deny-use" class="button outline">拒绝</button><button type="button" id="grant-use" class="button primary">同意授权</button></div>`);
      sheet.querySelector("#grant-use").onclick = () => authorize(item, "approved");
      sheet.querySelector("#deny-use").onclick = () => authorize(item, "rejected");
      return;
    }
    const { clip, credits, result, ...origin } = item;
    const reference = { ...origin, targetFilm: film.id, targetNode: id };
    const index = data.versions.length;
    const asset = "shared-" + id + "-" + index;
    const version = { asset, reference, ratio: "16:9", seconds: clip.duration, author: team.memberId,
      credits: [...credits, { member: team.memberId, role: "引用与编排" }] };
    if (!referenceAllowed(film, id, data, version) || !store({ versions: [...data.versions, version] })) return;
    film.assets[asset] = { ...clip, reference: true };
    const submitted = nominateBranchVersion(state, id, index);
    sheet.close();
    onAdded(index);
    notify(submitted ? "已保留原署名并提交监制审片" : "引用已保存，请重新提交审核");
  }
  draw();
}

function anotherReviewer(state, id, index) {
  return Object.keys(teamMembers).find((person) => person !== state.team.memberId && reviewEligible(state, id, index, person));
}

function showPeerReview(state, id, index, done) {
  const reviewer = anotherReviewer(state, id, index);
  if (!reviewer || !teamPermission(state.film, state.team, "video", "review")) return;
  const version = state.production[id].versions[index];
  const clip = state.film.assets[version.asset];
  openSheet("监制审片 · " + teamMembers[reviewer].name + "（演示）", `
    <p class="dialog-intro">投稿人不能自审。当前演示由另一名监制处理。</p>
    <video class="asset-video" controls playsinline src="${htmlText(clip.file)}" poster="${htmlText(clip.poster)}"></video>
    ${originLine(version)}
    <label class="field"><span>审片意见</span><textarea id="peer-note" rows="2" maxlength="160" placeholder="退回时填写原因"></textarea></label>
    <div class="crew-actions"><button type="button" class="button outline" id="peer-reject">退回</button><button type="button" class="button primary" id="peer-approve">通过审核</button></div>`);
  function decide(decision) {
    const note = sheet.querySelector("#peer-note").value.trim();
    if (decision === "rejected" && !note) { sheet.querySelector("#peer-note").focus(); sheet.querySelector("#peer-note").placeholder = "请先填写退回原因"; return; }
    if (!reviewBranchVersion(state, id, index, decision, note, reviewer)) return;
    sheet.close();
    done();
  }
  sheet.querySelector("#peer-approve").onclick = () => decide("approved");
  sheet.querySelector("#peer-reject").onclick = () => decide("rejected");
}

function baseCredits(author = "producer") {
  return [{ member: "writer", role: "编剧" }, { member: "artist", role: "素材编辑" }, { member: author, role: "AI 导演" }];
}

function markSource(data, type, team, source) {
  data.sources ??= {};
  data.sources[type] = source ? source.by ?? (projectMember(team).role === "art" ? team.memberId : "artist") : null;
}

function versionCredits(node, data, author) {
  const credits = [{ member: author, role: "AI 导演" }];
  if (data.script.trim()) credits.push({ member: data.writer ?? node.writer ?? "writer", role: "编剧" });
  for (const type of ["image", "video"]) {
    if (data[type]) credits.push({ member: data.sources?.[type] ?? "artist", role: "素材编辑" });
  }
  return uniqueCredits(credits);
}

function uniqueCredits(list) {
  return Array.from(new Map(list.map((item) => [item.member + ":" + item.role, item])).values());
}

function releaseCredits(state, id, version, entry) {
  const node = state.saved[id];
  const credits = [...(version.credits ?? baseCredits(version.author))];
  if (node.creator === demoWallet.address) credits.push({ member: "self", role: "节点创建" });
  if (node.writer) credits.push({ member: node.writer, role: "编剧" });
  if (entry.reviewer) credits.push({ member: entry.reviewer, role: "监制" });
  credits.push({ member: state.team.memberId, role: "制片人" });
  return uniqueCredits(credits);
}

function publishedCredits(state, id) {
  const current = state.elections[id]?.current;
  if (current?.credits) return current.credits;
  const contributors = [...baseCredits(), { member: "reviewer", role: "监制" }, { member: "lead", role: "制片人" }];
  if (demoNodeIncome[state.film.id]?.[id]) contributors.push({ member: "self", role: "镜头制作" });
  return contributors;
}

function playbackKey(state, id) {
  const current = state.elections[id]?.current;
  return id + "/" + (current?.version ?? state.saved[id]?.asset ?? "draft");
}

function recordStoryPlayback(state, id) {
  if (state.rehearsal || !state.saved[id]?.asset) return;
  const key = playbackKey(state, id);
  const previous = state.plays[key];
  const row = previous ?? {
    node: id, title: state.saved[id].title, version: state.elections[id]?.current?.version,
    credits: publishedCredits(state, id), count: 0
  };
  state.plays[key] = { ...row, count: row.count + 1 };
  writeLocal(state.storage.plays, state.plays);
}

function creditList(credits, incentive = "") {
  const byPerson = new Map();
  for (const { member, role } of uniqueCredits(credits)) {
    if (!byPerson.has(member)) byPerson.set(member, []);
    byPerson.get(member).push(role);
  }
  return Array.from(byPerson, ([member, roles]) => `<li><span class="team-avatar" style="--member-color:${teamMembers[member]?.color ?? "#aaa"}">${teamMembers[member]?.name[0] ?? "创"}</span>
    <strong>${teamMembers[member]?.name ?? "创作者"}</strong><span>${roles.join("、")}</span>${incentive ? `<small>${incentive}</small>` : ""}</li>`).join("");
}

function showCredits(state, node) {
  const symbol = projectEditAccess(state.film).symbol;
  const nodes = node ? [node] : Object.keys(state.draft);
  const rows = nodes.map((id) => {
    const scene = state.draft[id];
    const current = state.elections[id]?.current;
    const data = state.production[id];
    const active = current?.version;
    const clip = state.film.assets[scene.asset];
    const plays = state.plays[playbackKey(state, id)]?.count ?? 0;
    const history = Object.values(state.plays).filter((row) => row.node === id && row.version !== active);
    const pending = data?.versions.filter((_, i) => i !== active && !history.some((row) => row.version === i)) ?? [];
    return `<article><strong>${htmlText(scene.title || "未命名节点")}</strong>
      <p>${clip ? `${active === undefined ? "当前成片" : branchVersionLabel(active)} · 本地正片播放 ${plays} 次 · ${plays ? "贡献待结算" : "等待播放"}` : "尚未当选 · 等待选片"}</p>
      ${clip ? `<ul class="crew-credit-list">${creditList(publishedCredits(state, id), plays ? `$${symbol} · 待结算` : "正在统计")}</ul>${originLine(data?.versions[active])}` : ""}
      ${history.length ? `<details><summary>历史成片与播放记录 · ${history.length}</summary>
        ${history.map((row) => `<p>${row.version === undefined ? "原片" : branchVersionLabel(row.version)} · 正片播放 ${tokenNumber(row.count)} 次</p>
          ${originLine(data?.versions[row.version])}<ul class="crew-credit-list">${creditList(row.credits, `$${symbol} · 待结算`)}</ul>`).join("")}</details>` : ""}
      ${pending.length ? `<details><summary>其他版本与署名 · ${pending.length}</summary>
        ${data.versions.map((version, i) => !pending.includes(version) ? "" : `<p>${branchVersionLabel(i)} · ${branchVersionStatus(branchElection(state, id), i).label}</p>
        ${originLine(version)}<ul class="crew-credit-list">${creditList(version.credits ?? baseCredits(version.author))}</ul>`).join("")}</details>` : ""}
    </article>`;
  }).join("");
  openSheet("贡献与激励", `<p class="dialog-intro">正片播放后，按版本记录参与成员的贡献，使用 $${symbol} 激励。分配规则待定，制作预览和投票对比不计入。</p>
    <div class="crew-ledger">${rows || "创建故事节点后查看署名"}</div>`);
}

function hasPublicNodes(state) {
  return Object.entries(state.elections).some(([id, election]) => state.saved[id] && election.current);
}

function renderCommunityDetail(main, state) {
  const { film } = state;
  const { symbol } = projectEditAccess(film);
  main.innerHTML = `<div class="watch-page page">
    ${detailBar("watch-list", "返回剧集列表", "共创故事")}
    ${filmHero(film, `<span class="project-token">$${htmlText(symbol)}</span>`)}
    <div data-extras></div><div data-token-detail></div>
  </div>`;
  mountDraftQuote(main, film);
}

function publishedExtras(state) {
  return Object.keys(state.saved).filter((id) => {
    const node = state.saved[id];
    return (state.film.preproduction || node.parent || node.standalone) && state.elections[id]?.current && state.film.assets[node.asset];
  });
}

function playExtra(state, id, preview = false) {
  if (!publishedExtras(state).includes(id)) return;
  const node = state.saved[id];
  const asset = state.film.assets[node.asset];
  openSheet(node.title, `<video controls playsinline autoplay class="asset-video" src="${htmlText(asset.file)}" poster="${htmlText(asset.poster)}"></video>
    ${originLine(state.production[id]?.versions[state.elections[id].current.version])}
    <ul class="crew-credit-list">${creditList(publishedCredits(state, id))}</ul>`);
  if (!preview) sheet.querySelector("video").addEventListener("playing", () => recordStoryPlayback(state, id), { once: true });
}

function mountPublishedExtras(main, state) {
  const host = main.querySelector("[data-extras]");
  const ids = publishedExtras(state);
  if (!ids.length) return;
  host.innerHTML = `<section class="episodes"><div class="section-line compact"><h2>${state.film.localProject || state.film.preproduction ? "当选成片" : "共创番外"}</h2></div>
    <div class="crew-extras">${ids.map((id) => {
      const node = state.saved[id];
      return `<button type="button" data-extra="${id}"><img src="${htmlText(state.film.assets[node.asset].poster)}" alt=""><span>${htmlText(node.title)}</span>${icon("play")}</button>`;
    }).join("")}</div></section>`;
  for (const button of host.querySelectorAll("[data-extra]")) button.onclick = () => playExtra(state, button.dataset.extra);
}
