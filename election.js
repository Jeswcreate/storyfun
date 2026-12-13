"use strict";

const demoBranchVoters = [
  { id: "demo-holder-1", label: "远帆 · 演示持有人", balance: 46_000 },
  { id: "demo-holder-2", label: "白榆 · 演示持有人", balance: 128_000 }
];

function seedTrainChoice(film, node, production, elections) {
  // The two stores are saved independently. Rebuild missing examples without
  // changing the indices of existing versions or replacing a user's election.
  if (elections.choice && !elections.choice.example) return;
  if (!elections.choice && node.asset && node.asset !== "doors") return;
  const data = production.choice ??= defaultProduction(film, { ...node, asset: "doors" });
  const examples = [
    ["doors", "从站台全景切到车窗里的身影，最后拉回车门，暖色雨夜。"],
    ["call", "从手机特写切到值班室的灯，电话里的声音延续到车门前。"],
    ["reflection", "先看车窗里的林澄，再切回站台，让她和倒影短暂重合。"],
    ["light", "从值班室的门外开始，灯亮起后切到手机，最后回到列车。"]
  ];
  const [published, call, reflection, light] = examples.map(([asset, prompt]) => {
    const existing = data.versions.findIndex((version) => version.example && version.asset === asset);
    if (existing >= 0) return existing;
    const version = defaultProduction(film, { asset });
    return data.versions.push({ example: true, asset, prompt, script: version.script, mode: version.mode,
      image: version.image, video: version.video, ratio: version.ratio, seconds: version.seconds }) - 1;
  });
  const approved = { status: "approved", author: "producer", reviewer: "reviewer" };
  const firstResult = { number: 1, votes: 1286, total: 2000 };
  elections.choice ??= {
    example: true,
    current: { version: published, clip: "doors" },
    results: { [published]: firstResult },
    round: { number: 2, phase: "voting", votes: {}, candidates: {
      [call]: { ...approved, initialVotes: 864 },
      [reflection]: { ...approved, initialVotes: 637 }
    } },
    nextRound: { number: 3, phase: "review", votes: {}, candidates: {
      [light]: { status: "pending", author: "producer" }
    } }
  };
  // Older demo ballots saved the winning count without the first round's total.
  const prior = elections.choice.results?.[published];
  if (prior?.number === firstResult.number && prior.votes === firstResult.votes) prior.total ??= firstResult.total;
}

function trainChoiceRehearsal(state) {
  const production = {}, elections = {};
  const choice = structuredClone(trainStory.choice);
  seedTrainChoice(state.film, choice, production, elections);
  choice.asset = elections.choice.current.clip;
  return { ...state, rehearsal: true, production, elections, saved: { choice }, draft: { choice: structuredClone(choice) } };
}

function branchVoters(state, demo = false) {
  if (!walletIsConnected()) return [];
  const { balance } = projectEditAccess(state.film);
  const current = { id: demoWallet.address, label: "当前钱包", balance };
  return [current, ...(demo && activeCrewRole(state) ? demoBranchVoters : [])].filter((voter) => voter.balance > 0);
}

function branchElection(state, id) {
  return state.elections[id] ?? {};
}

function openVoteIds(state) {
  return Object.keys(state.elections).filter((id) => {
    const round = state.elections[id].round;
    return state.saved[id] && round?.phase === "voting" && branchEntries(round, true).some(([key]) =>
      state.film.assets[state.production[id]?.versions[key]?.asset]);
  });
}

function publicVoteLabel(state, ids) {
  const voted = walletIsConnected() && ids.every((id) => Object.hasOwn(state.elections[id].round.votes, demoWallet.address));
  return voted ? "已投票 · 查看" : "参与投票";
}

function voteLink(state) {
  const ids = openVoteIds(state);
  if (!ids.length) return "";
  return `<a class="button outline public-vote-link" ${storySectionLink(state.film, "vote")}>
    ${icon("branch")}<span>${publicVoteLabel(state, ids)}</span></a>`;
}

function buyTokenLink(film) {
  return `<a class="button primary buy-token-link" ${storySectionLink(film, "trade")} aria-label="购买 Token，${htmlText(film.title)}">${icon("plus")}购买 Token</a>`;
}

function branchVersionLabel(index) {
  return `版本 ${Number(index) + 1}`;
}

function commitBranchElection(state, id, election) {
  const next = { ...state.elections, [id]: election };
  if (!state.rehearsal && !writeLocal(state.storage.election, next)) {
    notify("无法保存选片结果，请检查浏览器存储空间");
    return false;
  }
  state.elections = next;
  return true;
}

function branchEntries(round, approvedOnly = false) {
  return Object.entries(round?.candidates ?? {}).filter(([, entry]) => !approvedOnly || entry.status === "approved");
}

function branchVoteCount(round, index) {
  return (round.candidates[index]?.initialVotes ?? 0) +
    Object.values(round.votes).filter((vote) => vote === Number(index)).length;
}

function branchVoteTotal(round) {
  return branchEntries(round, true).reduce((sum, [key]) => sum + branchVoteCount(round, key), 0);
}

function branchVersionStatus(election, index) {
  const { current, round, nextRound, results } = election;
  const active = nextRound?.candidates[index] ? nextRound : round;
  const entry = active?.candidates[index];
  const tally = results?.[index] ?? election.archive?.[index];
  if ((current?.version ?? -1) === index) {
    const last = tally ?? (round?.winner === index ? { number: round.number, votes: branchVoteCount(round, index) } : {});
    return { status: "current", label: "当前分支视频", ...last };
  }
  if (entry?.status === "approved" && active.phase === "voting") {
    const votes = branchVoteCount(active, index);
    const total = branchVoteTotal(active);
    return { status: "voting", label: "正在投票", number: active.number, votes, share: total ? 100 * votes / total : 0 };
  }
  if (entry && (active.phase === "review" || entry.status === "rejected")) {
    const labels = { pending: "待审核", approved: "审核通过", rejected: "已退回" };
    return { status: entry.status, label: labels[entry.status], number: active.number, votes: 0 };
  }
  if (entry || tally) {
    return { status: "closed", label: election.archive?.[index] ? "未当选" : "投票结束", ...(tally ?? { number: active.number, votes: branchVoteCount(active, index) }) };
  }
  return { status: "ready", label: "已生成", votes: 0 };
}

// Keep an open ballot fixed while allowing new work to be reviewed for the next one.
function branchReviewKey(election) {
  return election.nextRound || election.round?.phase === "voting" ? "nextRound" : "round";
}

function mayNominateVersion(state, id, index) {
  const { round, nextRound, current } = branchElection(state, id);
  return teamPermission(state.film, state.team, "video") && current?.version !== index &&
    !nextRound?.candidates[index] && (!round || round.phase === "closed" || !round.candidates[index]);
}

function nominateBranchVersion(state, id, index) {
  const version = state.production[id]?.versions[index];
  if (!version || !mayNominateVersion(state, id, index) || !referenceAllowed(state.film, id, state.production[id], version) ||
      !Object.hasOwn(state.film.assets, version.asset)) return false;
  if (!state.saved[id] || !state.saved[id].title.trim()) {
    notify("请先在剧情设置命名并保存该节点");
    return false;
  }
  const election = branchElection(state, id);
  const key = branchReviewKey(election);
  const round = election[key]?.phase === "review" ? election[key] : {
    number: (election.round?.number ?? 0) + 1, phase: "review", candidates: {}, votes: {}
  };
  const entry = { status: "pending", author: state.team.memberId };
  return commitBranchElection(state, id, { ...election, [key]: { ...round, candidates: { ...round.candidates, [index]: entry } } });
}

function reviewEligible(state, id, index, reviewer) {
  const election = branchElection(state, id);
  const round = election[branchReviewKey(election)];
  const entry = round?.candidates[index];
  const version = state.production[id]?.versions[index];
  return version && round?.phase === "review" && entry?.status === "pending" &&
    teamPermission(state.film, { ...state.team, memberId: reviewer }, "review") &&
    ![entry.author, version.author, version.reference?.author].includes(reviewer) &&
    referenceAllowed(state.film, id, state.production[id], version);
}

function reviewBranchVersion(state, id, index, decision, note, reviewer = state.team.memberId) {
  const election = branchElection(state, id);
  const key = branchReviewKey(election);
  const round = election[key];
  const entry = round?.candidates[index];
  if (!reviewEligible(state, id, index, reviewer)) return false;
  if (decision === "rejected" && !note) {
    notify("请填写退回原因");
    return false;
  }
  if (!["approved", "rejected"].includes(decision)) return false;
  const reviewed = { ...entry, status: decision, reviewer, note };
  return commitBranchElection(state, id, { ...election, [key]: { ...round, candidates: { ...round.candidates, [index]: reviewed } } });
}

function openBranchVote(state, id) {
  const election = branchElection(state, id);
  const round = election.nextRound ?? election.round;
  if (!teamPermission(state.film, state.team, "lead") || election.round?.phase === "voting" || round?.phase !== "review" ||
      !branchEntries(round, true).length || branchEntries(round).some(([, entry]) => entry.status === "pending")) return false;
  return commitBranchElection(state, id, { ...election, nextRound: undefined, round: { ...round, phase: "voting" } });
}

function castBranchVote(state, id, index, voter, demo) {
  const election = branchElection(state, id);
  const { round } = election;
  if (round?.phase !== "voting" || round.candidates[index]?.status !== "approved" ||
      Object.hasOwn(round.votes, voter) || !branchVoters(state, demo).some((entry) => entry.id === voter)) return false;
  return commitBranchElection(state, id, { ...election, round: { ...round, votes: { ...round.votes, [voter]: index } } });
}

function settleBranchVote(state, id) {
  const election = branchElection(state, id);
  const { round } = election;
  if (!teamPermission(state.film, state.team, "lead") || round?.phase !== "voting") return false;
  const counts = branchEntries(round, true).map(([key]) => [Number(key), branchVoteCount(round, key)]);
  const highest = Math.max(0, ...counts.map(([, count]) => count));
  const winners = counts.filter(([, count]) => count === highest);
  const winner = highest && winners.length === 1 ? winners[0][0] : undefined;
  const outcome = winner !== undefined ? "winner" : highest ? "tie" : "empty";
  const results = { ...election.results };
  const total = counts.reduce((sum, [, votes]) => sum + votes, 0);
  for (const [index, votes] of counts) results[index] = { number: round.number, votes, total };
  const result = { ...election, results, round: { ...round, phase: "closed", outcome, winner } };
  if (winner !== undefined) {
    const version = state.production[id]?.versions[winner];
    if (!version || !referenceAllowed(state.film, id, state.production[id], version)) return false;
    const clip = version.asset;
    if (!state.saved[id] || !Object.hasOwn(state.film.assets, clip)) return false;
    result.current = { version: winner, clip, credits: releaseCredits(state, id, version, round.candidates[winner]) };
    archiveLosingVersions(result);
  }
  if (!commitBranchElection(state, id, result)) return false;
  if (result.current) {
    state.saved[id].asset = result.current.clip;
    state.draft[id].asset = result.current.clip;
  }
  return true;
}

function watchBranchVersions(state, id) {
  const { current, round, results } = branchElection(state, id);
  const total = branchVoteTotal(round);
  const versions = [];
  const published = state.film.assets[current?.clip ?? state.saved[id].asset];
  const index = current?.version ?? -1;
  if (published) {
    const result = results?.[index];
    const electedNow = round.phase === "closed" && round.winner === index;
    versions.push({
      index, clip: published, status: "current", label: "当前分支视频",
      number: electedNow ? round.number : result?.number,
      votes: electedNow ? branchVoteCount(round, index) : result?.votes,
      total: electedNow ? total : result?.total
    });
  }
  // Only approved entries from the public round can be played or compared.
  for (const [key] of branchEntries(round, true)) {
    const candidate = Number(key);
    const clip = state.film.assets[state.production[id]?.versions[candidate]?.asset];
    if (!clip || candidate === index) continue;
    versions.push({
      index: candidate, clip, status: round.phase, label: round.phase === "voting" ? "正在投票" : "投票结束",
      number: round.number, votes: branchVoteCount(round, candidate), total
    });
  }
  return versions;
}

function watchVoteMetrics({ votes, total }) {
  if (votes === undefined) return '<p class="watch-no-tally">暂无历史投票记录</p>';
  if (total === undefined) return `<p class="watch-no-tally">${tokenNumber(votes)} 票 · 暂无本轮总票数</p>`;
  const share = total ? 100 * votes / total : 0;
  return `<div class="watch-vote-stats">
    <span><strong>${tokenNumber(votes)} 票</strong><small> / 共 ${tokenNumber(total)} 票</small></span>
    <strong>${share.toFixed(1)}%</strong>
  </div>
  <div class="watch-vote-meter" aria-hidden="true"><span style="width:${share.toFixed(1)}%"></span></div>`;
}

function renderWatchComparison(state, id, items) {
  const { round } = branchElection(state, id);
  const { symbol } = projectEditAccess(state.film);
  const connected = walletIsConnected();
  const eligible = branchVoters(state).length > 0;
  const voted = connected ? round.votes[demoWallet.address] : undefined;
  const voting = round.phase === "voting";
  const result = { tie: "最高票并列，保留原成片。", empty: "本轮无有效投票，保留原成片。", winner: round.winner === undefined ? "" : `${branchVersionLabel(round.winner)} 已当选。` };
  const message = !voting ? result[round.outcome] : voted !== undefined ? `已投给 ${branchVersionLabel(voted)}。` :
    connected && !eligible ? `可先播放对比，持有 $${symbol} 后即可投票。` : `持有 $${symbol} 即可投票，每个钱包每轮一票。`;

  function action(item) {
    const { index, status } = item;
    if (status !== "voting") return `<button class="button outline" type="button" data-watch-play="${index}">${icon("play")}${status === "current" ? "播放当前分支视频" : "播放视频"}</button>`;
    if (!connected) return '<button class="button outline" type="button" data-election-connect>连接钱包投票</button>';
    if (!eligible) return `<button class="button outline" type="button" data-watch-play="${index}">${icon("play")}播放候选视频</button>`;
    if (voted !== undefined) return `<button class="button outline" type="button" disabled>${voted === index ? icon("check") + "已投此版本" : "本轮已投票"}</button>`;
    return `<button class="button primary" type="button" data-election-action="vote" data-version="${index}">投给${branchVersionLabel(index)}</button>`;
  }

  return `<section class="watch-comparison">
    <div class="watch-branch-heading">
      <h3>${icon("branch")}${htmlText(state.saved[id].title || "未命名分支")}</h3>
      <span>第 ${round.number} 轮 · ${voting ? "投票中" : "已结束"}</span>
      <p role="status">${message ?? ""}</p>
    </div>
    <div class="watch-version-grid">${items.map((item) => {
      const { clip, index, status, label, number } = item;
      const version = index < 0 ? "原片" : branchVersionLabel(index);
      return `<article class="watch-version" data-status="${status}">
        <button class="watch-version-cover" type="button" data-watch-play="${index}" aria-haspopup="dialog" aria-label="播放对比，${label}，${version}，${htmlText(clip.title)}">
          <img src="${htmlText(clip.poster)}" alt="">
          <span class="version-status">${label}</span>
          <span class="production-output-play">${icon("play")}</span>
          <span class="version-duration">${mediaTime(clip.duration)}</span>
        </button>
        <div class="watch-version-body">
          <div class="watch-version-name"><h4>${htmlText(clip.title)}</h4>
            <span>${version}${number ? ` · 第 ${number} 轮${status === "current" ? "当选" : ""}` : ""}</span>
          </div>
          ${originLine(state.production[id]?.versions[index])}
          ${watchVoteMetrics(item)}
          ${action(item)}
        </div>
      </article>`;
    }).join("")}</div>
  </section>`;
}

function playWatchComparison(items, index) {
  const active = items.find((item) => item.index === index);
  if (!active) return;
  openSheet("分支视频对比", `<div class="watch-compare-player">
    <video controls playsinline autoplay src="${htmlText(active.clip.file)}" poster="${htmlText(active.clip.poster)}"></video>
    <div class="watch-compare-tabs" aria-label="切换视频">${items.map((item) => `
      <button type="button" data-compare-version="${item.index}" aria-pressed="${item === active}">
        <span>${item.index < 0 ? "原片" : branchVersionLabel(item.index)} · ${item.label}</span>
        <strong>${htmlText(item.clip.title)}</strong>
      </button>`).join("")}
    </div>
  </div>`);
  const video = sheet.querySelector("video");
  video.setAttribute("aria-label", active.clip.title);
  const tabs = sheet.querySelectorAll("[data-compare-version]");
  for (const tab of tabs) {
    tab.onclick = () => {
      const item = items.find((entry) => entry.index === Number(tab.dataset.compareVersion));
      for (const button of tabs) button.setAttribute("aria-pressed", String(button === tab));
      video.setAttribute("aria-label", item.clip.title);
      video.poster = item.clip.poster;
      video.src = item.clip.file;
      video.play().catch(() => { /* Native controls remain available if autoplay is blocked. */ });
    };
  }
}

function mountBranchElection(host, state, id, { internal = false, onChange, onConnect = showWalletConnect } = {}) {
  let voter = demoWallet.address;

  function renderRound(round, queued = false) {
    const { current } = branchElection(state, id);
    const status = { review: "成片审核", voting: "持币投票中", closed: "投票已结束" }[round.phase];
    const { symbol } = projectEditAccess(state.film);
    const voters = branchVoters(state, internal);
    const canLead = internal && teamPermission(state.film, state.team, "lead");
    const canReview = internal && teamPermission(state.film, state.team, "review");
    const tallyVisible = round.phase !== "review";
    const currentVoter = voters.find((entry) => entry.id === voter);
    const voted = round.votes[voter];
    const entries = branchEntries(round, !internal);
    const badge = { pending: "待成片审核", approved: round.phase === "voting" ? "正在投票" : round.phase === "closed" ? "投票结束" : "审核通过", rejected: "已退回" };
    const result = { tie: "最高票并列，保留原成片。", empty: "本轮无有效投票，保留原成片。", winner: round.winner === undefined ? "" : `${branchVersionLabel(round.winner)} 已当选。` }[round.outcome];
    const waiting = queued && branchElection(state, id).round.phase === "voting";
    return `<section class="branch-election">
      <div class="branch-election-heading"><strong>${queued ? "下一轮候选" : internal ? "成片审核与投票" : htmlText(state.saved[id].title || "未命名分支")}</strong><span class="stage-label">第 ${round.number} 轮 · ${status}</span></div>
      ${waiting ? "<p>本轮投票结束后，可为已通过审核的版本开启下一轮投票。</p>" : ""}
      ${round.phase === "voting" ? `<p>持有 $${symbol} 的钱包每轮可投一票。</p>
        ${internal && voters.length > 1 ? `<label class="field"><span>投票钱包（含演示持有人）</span><select data-branch-voter><option value="${demoWallet.address}"${voter === demoWallet.address ? " selected" : ""}>当前钱包</option>${voters.filter((entry) => entry.id !== demoWallet.address).map((entry) => `<option value="${entry.id}"${voter === entry.id ? " selected" : ""}>${entry.label} · ${tokenNumber(entry.balance)} $${symbol}</option>`).join("")}</select></label>` : ""}
        ${!walletIsConnected() ? '<button class="button outline" type="button" data-election-connect>连接钱包投票</button>' : !currentVoter ? `<p>该钱包暂无 $${symbol}。</p>` : voted !== undefined ? `<p>已投给 ${branchVersionLabel(voted)}。</p>` : ""}` : ""}
      ${result ? `<p role="status">${result}</p>` : ""}
      <ul class="branch-candidates">${entries.map(([key, entry]) => {
        const index = Number(key);
        const video = state.film.assets[state.production[id]?.versions[index]?.asset];
        const reviewable = canReview && round.phase === "review" && reviewEligible(state, id, index, state.team.memberId);
        const demoReview = internal && !reviewable && round.phase === "review" && entry.author === "self" &&
          ["video", "review"].includes(activeCrewRole(state)) && anotherReviewer(state, id, index);
        return `<li><div class="branch-candidate-heading"><strong>${branchVersionLabel(index)}</strong>${current?.version === index ? '<span class="current-branch-label">当前分支视频</span>' : `<span>${badge[entry.status]}</span>`}
          ${tallyVisible && entry.status === "approved" ? `<span>${tokenNumber(branchVoteCount(round, index))} 票</span>` : ""}</div>
          ${video ? `<p>${htmlText(video.title)}</p>` : ""}
          ${video ? `<details><summary>预览片段</summary><video class="production-preview" src="${htmlText(video.file)}" poster="${htmlText(video.poster)}" controls playsinline preload="none"></video></details>` : ""}
          ${originLine(state.production[id]?.versions[index])}
          ${demoReview ? `<button type="button" class="button outline" data-election-action="other-review" data-version="${index}">演示监制 ${teamMembers[demoReview].name} 审片</button>` : ""}
          ${entry.note && internal ? `<p>${htmlText(entry.note)}</p>` : ""}
          ${reviewable ? `<label class="field"><span>审核意见</span><textarea data-election-note="${index}" rows="2" maxlength="160" placeholder="退回时填写原因"></textarea></label><div class="node-workflow-actions"><button class="button primary" type="button" data-election-action="approved" data-version="${index}">通过审核</button><button class="button outline" type="button" data-election-action="rejected" data-version="${index}">退回</button></div>` : ""}
          ${round.phase === "voting" && entry.status === "approved" && currentVoter && voted === undefined ? `<button class="button outline" type="button" data-election-action="vote" data-version="${index}">投给${branchVersionLabel(index)}</button>` : ""}</li>`;
      }).join("")}</ul>
      ${canLead && !waiting && round.phase === "review" ? `<button class="button primary" type="button" data-election-action="open"${!branchEntries(round, true).length || branchEntries(round).some(([, entry]) => entry.status === "pending") ? " disabled" : ""}>开启投票</button>` : ""}
      ${canLead && round.phase === "voting" ? '<button class="button outline" type="button" data-election-action="settle">结束投票并公布结果</button>' : ""}
    </section>`;
  }

  function draw() {
    const { round, nextRound } = branchElection(state, id);
    if (!internal) {
      host.innerHTML = renderWatchComparison(state, id, watchBranchVersions(state, id));
      return;
    }
    host.innerHTML = round ? renderRound(round) + (internal && nextRound ? renderRound(nextRound, true) : "")
      : '<p class="production-hint">提交一个生成版本后，可发起成片审核。</p>';
  }

  host.onclick = (event) => {
    const preview = event.target.closest("[data-watch-play]");
    if (preview) {
      playWatchComparison(watchBranchVersions(state, id), Number(preview.dataset.watchPlay));
      return;
    }
    if (event.target.closest("[data-election-connect]")) { onConnect(draw); return; }
    const button = event.target.closest("[data-election-action]");
    if (!button) return;
    const { electionAction: action } = button.dataset;
    const index = Number(button.dataset.version);
    let changed;
    if (action === "vote") changed = castBranchVote(state, id, index, voter, internal);
    if (internal && action === "other-review") {
      showPeerReview(state, id, index, () => { draw(); onChange?.(); });
      return;
    }
    if (internal && action === "open") changed = openBranchVote(state, id);
    if (internal && action === "settle") changed = settleBranchVote(state, id);
    if (internal && ["approved", "rejected"].includes(action)) {
      const note = host.querySelector(`[data-election-note="${index}"]`)?.value.trim() ?? "";
      changed = reviewBranchVersion(state, id, index, action, note);
    }
    if (!changed) return;
    draw();
    onChange?.();
  };
  host.onchange = (event) => {
    if (!event.target.matches("[data-branch-voter]")) return;
    voter = event.target.value;
    draw();
    host.querySelector("[data-branch-voter]").focus();
  };
  draw();
  return { draw, get voter() { return voter; } };
}

function renderWatchElections(main, state) {
  const host = main.querySelector("[data-watch-elections]");
  const voting = openVoteIds(state);
  const ids = [...voting, ...Object.keys(state.elections).filter((id) => state.saved[id] &&
    state.elections[id].round?.phase === "closed")];
  host.hidden = !ids.length && activePage.section !== "vote";
  if (!ids.length) {
    host.innerHTML = host.hidden ? "" : '<p class="public-vote-info">当前没有开放的分支投票。</p>';
    return;
  }
  const access = projectEditAccess(state.film);
  host.innerHTML = `<section class="watch-elections watch-elections-cards" aria-labelledby="watch-election-heading">
    <div class="section-line compact"><h2 id="watch-election-heading">分支视频投票</h2><span class="section-meta">得票占比按各自轮次计算</span></div>
    ${voting.length ? `<div class="public-vote-info">
      <div><strong>${htmlText(state.film.title)} · $${access.symbol}</strong>
        <p>点击封面对比成片，选出你希望播出的版本。投票无需达到共创持币门槛或选择岗位。</p></div>
      ${access.balance === 0 ? buyTokenLink(state.film) : access.balance > 0 ? `<span>${icon("check")}具备投票资格</span>` : ""}
    </div>` : ""}
    <div class="watch-election-grid">${ids.map((id) => `<div data-watch-branch="${id}"></div>`).join("")}</div>
  </section>`;
  function updateVoteLinks() {
    for (const label of main.querySelectorAll(".public-vote-link > span")) label.textContent = publicVoteLabel(state, voting);
  }
  updateVoteLinks();
  for (const id of ids) mountBranchElection(host.querySelector(`[data-watch-branch="${id}"]`), state, id, { onChange: updateVoteLinks });
}
