"use strict";

const unassignedCrewLabel = "暂未参与创作";

function activeCrewRole(state){
  return projectEditAccess(state.film).canEdit?projectMember(state.team).role:null;
}
function crewStatus(state,access=projectEditAccess(state.film)){
  const {balance,canEdit,early,editMinimum,symbol}=access;
  if(balance===null)return {group:"guest",label:"待连接钱包"};
  if(early)return {group:canEdit?"early":"paused",label:canEdit?"首期剧组":phaseNames[saleFor(state.film).status]};
  if(!canEdit)return {group:balance?"short":"empty",label:balance?"持仓不足":"未持仓",note:"还差 "+tokenNumber(editMinimum-balance)+" $"+symbol};
  const role=activeCrewRole(state);
  return currentCrew(state.team).members.self?{group:"joined",label:"已加入 · "+(teamRoles[role]?.label||"待分配岗位")}:{group:"unassigned",label:unassignedCrewLabel};
}
function crewHint(state){
  const group=currentCrew(state.team);
  return group.members.self?(roleNames(group.members.self)||"待分配岗位 · 只读浏览")+" · "+editionName(state):"可先浏览，创作时再选择剧组";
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
      <div><h1>${htmlText(film.title)}</h1>
        ${renderProjectAccess(access)}
      </div>
    </section>
    ${ftxLineup(film)}
    <section class="crew-blocked"><p>${balance === null ? "连接钱包，查看共创资格。" : access.stage==="refund"?"本次发行已结束，暂未开放共创。":access.stage==="announced"?"预售尚未开始。":access.early?"预购订单暂不计入共创持仓。": `还差 ${tokenNumber(editMinimum - balance)} $${symbol} 即可参与共创。`}
      ${publicStory ? `观影看购入本金，选片看 ve 票权。两者均无需共创资格。` : ""}</p>
      <div class="actions">${balance === null ? '<button type="button" class="button primary" id="join-connect">连接钱包</button>' : buyTokenLink(film)}
      ${voteLink(state)}
      ${ftxTry(film,"studio-detail")}
      ${publicStory || film.preproduction ? `<a class="button outline" ${routeLink("watch-detail", film)}>查看命题详情</a>` : ""}</div></section>
  </div>`;
  if (balance === null) main.querySelector("#join-connect").onclick = () => showWalletConnect();
}

function crewControls(state, membersId) {
  const role = activeCrewRole(state);
  const group=currentCrew(state.team);
  return `<div class="crew-controls" role="group" aria-label="剧组协作">
    <button class="button" type="button" id="crew-role" aria-haspopup="dialog">
      ${icon(role ? teamRoles[role].icon : "swapVertical")}${group.members.self ? htmlText(group.name) : "选择剧组"}${role ? icon("swapVertical") : ""}
    </button>
    <button id="${membersId}" class="button outline" type="button" aria-haspopup="dialog">${icon("people")}成员与权限</button>
  </div>`;
}

function crewToolbar(state) {
  return `<div class="crew-toolbar">
    ${isPresale(state.film)?`<button type="button" id="first-submit">${icon("film")}${saleFor(state.film).complete?"首版已上架":"提交首版审核"}</button>`:`<button type="button" id="crew-ballots">${icon("branch")}选片进度</button>`}
    <button type="button" id="crew-credits">${icon("wallet")}作品与分账</button>
    <span id="crew-hint">${crewHint(state)}</span>
  </div>`;
}

function bindCrewToolbar(main, state, node, done) {
  main.querySelector("#crew-role").onclick = () => showCrewRoles(state, { done });
  main.querySelector("#crew-credits").onclick = () => publishedSplits(state,true,node);
  const first=main.querySelector("#first-submit");
  if(first)first.onclick=()=>firstEditionReview(state);
  else main.querySelector("#crew-ballots").onclick = () => showBallotQueue(state);
}

function showBallotQueue(state){
  if(state.film.id===ftxId){
    const rows=Object.entries(state.elections).filter(([id,e])=>state.draft[id]&&(e.proposal||e.round));
    return openSheet(editionName(state)+" · 投票进度",`<div class="sf-stack">
      ${rows.map(([id,e])=>{
        const r=e.round||e.proposal;
        const source=pitchSource(state,r);
        return `<div><b>${e.round?"成片投票":"剧情提案"} · ${htmlText(state.draft[id].title)}</b>
          <p>${source?"「"+htmlText(source)+"」之后 · "+htmlText(r.crew)+" · ":""}${r.phase==="voting"?"投票中 · 截止后揭票":r.phase==="review"?"审片中":r.outcome==="winner"?"已通过":"暂缓"}</p>
          ${workNodeButton(state.film,state.edition,id,"查看制作画布")}</div>`;
      }).join("")}
      <a class="button outline" ${seriesVoteLink(state)}>查看本剧投票</a></div>`);
  }
  openSheet("选片进度",`<div class="sf-stack">${Object.entries(state.elections).map(([id,e])=>`<div><strong>${htmlText(state.draft[id]?.title||id)}</strong>
    <p>${e.round?.phase==="voting"?"投票中 · 截止后揭票":e.round?.phase==="review"?"审片中":"已结束"} · ${e.current?"已有正片":"尚无正片"}</p>
    <a class="text-button" href="${productionHash(state.film,id)}" data-route>查看候选片</a></div>`).join("")||"暂无选片"}
    <a class="button outline" ${routeLink("vote-detail",state.film)}>查看内容投票</a></div>`);
}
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
        return data.versions.push({ ...settings, asset: clip, author: film.id===trainId && clip===asset ? "self" : "producer", archiveExample: true }) - 1;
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
  restoreReferences(film,production,elections);
}
function restoreReferences(film,production,elections){
  for (const [id, data] of Object.entries(production)) {
    const election = elections[id];
    if (election?.round?.phase === "closed") archiveLosingVersions(election);
    for (const version of data.versions) {
      if (!version.reference || !referenceAllowed(film, id, data, version)) continue;
      const source = projectFilms.find((item) => item.id === version.reference.filmId);
      const clip = source && seriesFilm(source, version.reference.sourceEdition).assets[version.reference.asset];
      if (clip && !clip.reference) film.assets[version.asset] = { ...clip, reference: true };
    }
  }
}

function archiveLosingVersions(election) {
  const { round } = election;
  if (round.outcome !== "winner") return;
  election.archive = { ...election.archive };
  for (const [key] of branchEntries(round, true)) {
    if (Number(key) === round.winner || round.candidates[key].incumbent) continue;
    election.archive[key] = { number: round.number, votes: branchVoteCount(round, key), total: branchVoteTotal(round), author: round.candidates[key].author };
  }
}

function availableVersions(state, id) {
  const list = [];
  for (const source of [...editions.values()].flat()) {
    for (const [nodeId, election] of Object.entries(source.elections)) {
      if (!source.saved[nodeId] || (source.film.id === state.film.id && nodeId === id)) continue;
      for (const [key, result] of Object.entries(election.archive ?? {})) {
        const index = Number(key);
        const version = source.production[nodeId]?.versions[index];
        if (!version || version.reference || !source.film.assets[version.asset] || index === election.current?.version) continue;
        if (election.nextRound?.candidates[key] || (election.round?.phase !== "closed" && election.round?.candidates[key])) continue;
        const author = version.author ?? result.author ?? election.round?.candidates[key]?.author;
        if (!teamMembers[author]) continue;
        list.push({
          key: source.film.id + (source.edition?"/ed-"+source.edition:"") + "/" + nodeId + "/" + index, index, result, author,
          filmId: source.film.id, sourceEdition: source.edition, filmTitle: source.film.topic ? editionName(source) : source.film.title, nodeId, nodeTitle: source.saved[nodeId].title,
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
  return `<p class="borrow-attribution">${icon("branch")}引用自《${htmlText(seriesRecordName(ref.filmId,ref.filmTitle))}》 · ${htmlText(ref.nodeTitle)} · ${branchVersionLabel(ref.index)}<br>原作者 ${htmlText(teamMembers[ref.author].name)} · ${ref.filmId === ref.targetFilm ? "直接引用" : "已获原作者授权"}</p>`;
}

function showVideoLibrary(state, id, data, onAdded) {
  const { team, film } = state;
  const allowed = () => !state.rehearsal && teamPermission(film, team, "video");
  if (!allowed()) return;
  if(!eligibleToProduce(state,id))return notify("请先提交新剧情提案并通过投票");
  if (!state.draft[id]?.title.trim()) { notify("先在剧情设置中命名并保存节点，再引用视频"); return; }
  const target = htmlText(state.draft[id].title);
  const items = availableVersions(state, id);
  const alreadyUsed = (item) => data.versions.some((version) => version.reference?.key === item.key);
  function permission(item) { return data.permissions?.[item.key]?.status; }
  function draw() {
    openSheet("引用落选视频", `<p class="dialog-intro">目标节点 · ${target}。仅展示已通过审核、投票落选的原创版本。引用后保留原署名，票数从零开始。</p>
      <div class="borrow-list">${items.map((item, n) => {
        const local = item.filmId === film.id;
        const status = permission(item);
        const ready = local || status === "approved";
        const label = alreadyUsed(item) ? "已引用" : ready ? "引用到画布" : status === "pending" ? (item.author === "self" ? "处理授权申请" : "演示原作者处理") : status === "rejected" ? "重新申请" : "申请授权";
        return `<article>
          <video src="${htmlText(item.clip.file)}" poster="${htmlText(item.clip.poster)}" controls playsinline preload="none"></video>
          <div><small>${local ? "可直接引用" : status === "approved" ? "原作者已授权" : status === "pending" ? "等待原作者授权" : status === "rejected" ? "授权被拒绝" : "需原作者授权"}</small>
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
        <p>允许《${htmlText(film.topic?editionName(state):film.title)}》的「${target}」引用《${htmlText(item.filmTitle)}》的「${htmlText(item.clip.title)}」参加选片并在当选后播放？</p>
        <p class="dialog-intro">仅限本节点，保留原作者与参与成员署名，不允许再次转授权。</p>
        <div class="crew-actions"><button type="button" id="deny-use" class="button outline">拒绝</button><button type="button" id="grant-use" class="button primary">同意授权</button></div>`);
      sheet.querySelector("#grant-use").onclick = () => authorize(item, "approved");
      sheet.querySelector("#deny-use").onclick = () => authorize(item, "rejected");
      return;
    }
    const { clip, credits, result, ...origin } = item;
    const reference = { ...origin, targetFilm: film.id, targetNode: id };
    const index = data.versions.length;
    const asset = "shared-" + (state.edition?"e"+state.edition+"-":"") + id + "-" + index;
    const version = { asset, reference, crewId:currentCrew(team).id, owner:team.data.active, ratio: "16:9", seconds: clip.duration, author: team.memberId,
      credits: [...credits, { member: team.memberId, role: "引用与编排" }] };
    if (!referenceAllowed(film, id, data, version) || !store({ versions: [...data.versions, version] })) return;
    film.assets[asset] = { ...clip, reference: true };
    sheet.close();
    onAdded(index);
    notify("引用已保存，请核对许可并重新确认分配表");
  }
  draw();
}

function baseCredits(author = "producer") {
  return [{ member: "writer", role: "编剧" }, { member: "artist", role: "素材编辑" }, { member: author, role: "制作" }];
}

function markSource(data, type, team, source) {
  data.sources ??= {};
  data.sources[type] = source ? source.by ?? (projectMember(team).role === "art" ? team.memberId : "artist") : null;
}

function versionCredits(node, data, author) {
  const credits = [{ member: author, role: "制作" }];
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
  if(state.edition===1&&id==="train-choice")contributors.push({member:"self",role:"编剧"});
  if (!state.edition&&demoNodeIncome[state.film.id]?.[id]) contributors.push({ member: "self", role: "镜头制作" });
  return contributors;
}

function playbackKey(state, id) {
  const current = state.elections[id]?.current;
  return id + "/" + (current?.version ?? state.saved[id]?.asset ?? "draft");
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

function hasPublicNodes(state) {
  return Object.entries(state.elections).some(([id, election]) => state.saved[id] && election.current);
}

function renderCommunityDetail(main, state) {
  const { film } = state;
  const { symbol } = projectEditAccess(film);
  main.innerHTML = `<div class="watch-page page">
    ${detailBar("watch-list", "返回命题列表", "共创故事")}
    ${filmHero(film, `<span class="project-token">$${htmlText(symbol)}</span>`)}
    <div data-extras></div><div data-token-detail></div>
  </div>`;
  main.querySelector("[data-token-detail]").innerHTML="<p>原本地草稿 · 尚未正式发行</p>";
}

function publishedExtras(state) {
  return Object.keys(state.saved).filter((id) => {
    const node = state.saved[id];
    return (state.film.preproduction || node.parent || node.standalone) && state.elections[id]?.current && state.film.assets[node.asset];
  });
}

function playExtra(state, id, preview = false) {
  if (!publishedExtras(state).includes(id)) return;
  if(!preview&&!mayWatch(state.film))return watchGate(state,()=>playExtra(state,id));
  const node = state.saved[id];
  const asset = state.film.assets[node.asset];
  openSheet(node.title, `<video controls playsinline autoplay class="asset-video" src="${htmlText(asset.file)}" poster="${htmlText(asset.poster)}"></video>
    ${originLine(state.production[id]?.versions[state.elections[id].current.version])}
    <ul class="crew-credit-list">${creditList(publishedCredits(state, id))}</ul>`);
  if (!preview) sheet.querySelector("video").addEventListener("ended", (e) => recordCompletion(state,id,e.target));
}

function mountPublishedExtras(main, state) {
  const host = main.querySelector("[data-extras]");
  if (!host || isPresale(state.film)) return;
  const list = editions.get(state.film.id);
  const extras = list.flatMap(item => publishedExtras(item).map(id => ({ item, id })));
  if (!extras.length) return;
  host.innerHTML = `<section class="episodes"><div class="section-line compact"><h2>${state.film.localProject || state.film.preproduction ? "当选成片" : "共创番外"}</h2></div>
    <div class="crew-extras">${extras.map(({ item, id }) => {
      const node = item.saved[id];
      const title = (list.length > 1 ? editionName(item) + " · " : "") + node.title;
      return `<button type="button" data-extra="${id}" data-extra-edition="${item.edition}"><img src="${htmlText(item.film.assets[node.asset].poster)}" alt=""><span>${htmlText(title)}</span>${icon("play")}</button>`;
    }).join("")}</div></section>`;
  for (const button of host.querySelectorAll("[data-extra]")) {
    button.onclick = () => playExtra(list[button.dataset.extraEdition], button.dataset.extra);
  }
}
