"use strict";

// Each finished round owns a snapshot. A clip can run again, even after it wins.
function voteRecord(film, saved, production, id, round) {
  const options = branchEntries(round, true).map(([key]) => {
    const index = Number(key);
    const asset = production[id]?.versions[index]?.asset;
    return { index, asset, title: film.assets[asset]?.title, votes: branchVoteCount(round, index) };
  });
  return {
    number: round.number, outcome: round.outcome, winner: round.winner,
    branch: saved[id]?.title, options, total: branchVoteTotal(round),
    votes: { ...round.votes }, closedAt: Date.now(),
    // Display-only sample amount. Never a wallet transaction or an eligibility credit.
    reward: round.outcome === "winner" ? 120 : 0
  };
}

function restoreVotingRecords(film, saved, production, elections) {
  for (const [id, election] of Object.entries(elections)) {
    if (!saved[id]) continue;
    const { round } = election;
    const history = election.history ??= {};
    if (round?.phase === "closed" && !history[round.number]) {
      const record = voteRecord(film, saved, production, id, round);
      record.closedAt = 0;
      history[round.number] = record;
    }

    // Only the original fixture rounds have preset wallet choices. Do not infer
    // a user's ballot from aggregate totals for other historic versions.
    const demos = {
      "after-last-train/choice": ["doors", "call", 1286, 2000, "won", 180],
      "after-last-train/train-choice": ["carriage", "train", 564, 932, "none", 0],
      "fog-harbor/opening": ["opening", "b", 533, 810, "lost", 0],
      "sunday-lost-and-found/opening": ["opening", "a", 632, 1024, "won", 90]
    };
    const sample = demos[film.id + "/" + id];
    if (!sample || !production[id]) continue;
    const [first, second, votes, total, pick, reward] = sample;
    const versions = production[id].versions;
    const find = (asset) => versions.findIndex((v) => (v.example || v.archiveExample) && v.asset === asset);
    const winner = find(first), other = find(second);
    if (winner < 0 || other < 0) continue;
    if (!history[1] && election.results?.[winner]?.number === 1 && election.results[winner].votes === votes) {
      history[1] = {
        number: 1, outcome: "winner", winner, total, reward, closedAt: 0, branch: saved[id].title,
        votes: pick === "none" ? {} : { [demoWallet.address]: pick === "won" ? winner : other },
        options: [
          { index: winner, asset: first, title: film.assets[first].title, votes },
          { index: other, asset: second, title: film.assets[second].title, votes: total - votes }
        ]
      };
    }

    // A second simultaneous branch for the train story. Preserve existing work
    // and rebuild the fixture clips if only the elections store was saved.
    if (film.id !== "after-last-train" || id !== "train-choice" ||
        (!election.trainBallot && (round || !history[1] || versions.some((v) => !v.archiveExample)))) continue;
    const candidates = {};
    for (const [asset, initialVotes] of [["logbook", 419], ["callback", 508]]) {
      let index = versions.findIndex((v) => v.trainBallot && v.asset === asset);
      if (index < 0) {
        const { versions: unused, ...settings } = defaultProduction(film, { asset });
        index = versions.push({ ...settings, asset, author: "producer", trainBallot: true }) - 1;
      }
      candidates[index] = { author: "producer", reviewer: "reviewer", status: "approved", initialVotes };
    }
    election.trainBallot = true;
    election.round ??= { number: 2, phase: "voting", votes: {}, candidates };
  }
}

function hasVotingHistory(state) {
  return Object.values(state.elections).some((election) => Object.keys(election.history ?? {}).length);
}

function pastVotes(states) {
  return states.flatMap((state) => Object.entries(state.elections).flatMap(([id, election]) =>
    Object.values(election.history ?? {}).map((record) => ({ state, id, record }))
  )).sort((a, b) => b.record.closedAt - a.record.closedAt);
}

function historyLink(film) {
  return `href="#vote/history/${film.id}" data-route`;
}

function renderVoting(main, view, state) {
  const states = [...filmStates.values()].filter((item) => !item.film.localProject ||
    hasPublicNodes(item) || openVoteIds(item).length || hasVotingHistory(item));
  if (view === "vote-detail") {
    renderVoteStory(main, state);
    return;
  }
  const history = view === "vote-history";
  const all = view === "vote-all";
  const ongoing = states.filter((item) => openVoteIds(item).length);
  const list = all ? [...ongoing, ...states.filter((item) => !ongoing.includes(item))] : ongoing;
  main.innerHTML = `<div class="page vote-page">
    <header class="vote-title"><h1>分支视频投票</h1></header>
    <nav class="vote-tabs" aria-label="投票分类">
      <a ${routeLink("vote-list")} ${!history && !all ? 'aria-current="page"' : ""}>正在投票 <span>${ongoing.length}</span></a>
      <a ${routeLink("vote-history")} ${history ? 'aria-current="page"' : ""}>历史投票</a>
      <a class="all-votes" ${routeLink("vote-all")} ${all ? 'aria-current="page"' : ""}>全部剧集${icon("right")}</a>
    </nav>
    <section id="ballot-body" aria-label="${history ? "历史投票" : "剧集列表"}"></section>
    <footer class="site-footer"><span>StoryFun</span><span>分支视频投票</span></footer>
  </div>`;
  const host = main.querySelector("#ballot-body");
  if (history) {
    renderVoteHistory(host, states, state);
    return;
  }
  host.innerHTML = list.length ? `<div class="vote-stories">${list.map(voteStoryCard).join("")}</div>` :
    `<div class="vote-empty"><h2>暂无投票</h2><a class="button outline" ${routeLink("vote-history")}>查看历史投票${icon("right")}</a></div>`;
}

function voteStoryCard(state) {
  const { film } = state;
  const ids = openVoteIds(state);
  const candidates = ids.reduce((sum, id) => sum + branchEntries(state.elections[id].round, true).length, 0);
  const voted = ids.filter((id) => Object.hasOwn(state.elections[id].round.votes, demoWallet.address)).length;
  const action = !ids.length ? "查看详情" : walletIsConnected() && voted === ids.length ? "查看投票" : "参与投票";
  return `<a class="vote-story ${ids.length ? "" : "inactive"}" ${routeLink("vote-detail", film)}
    aria-label="${htmlText(film.title)}，${ids.length ? ids.length + " 个分支投票中" : "暂无投票"}">
    <div class="vote-art">
      <img src="${htmlText(film.cover)}" alt="">
      <div><h2>${htmlText(film.title)}</h2><span>$${htmlText(projectEditAccess(film).symbol)}</span></div>
    </div>
    <div class="vote-story-footer">
      <div>${ids.length ? `<strong>${icon("branch")}${ids.length} 个分支</strong><span>${candidates} 个候选视频</span>
        ${walletIsConnected() && voted ? `<span class="accent">已投 ${voted}/${ids.length}</span>` : ""}` : "<span>暂无投票</span>"}</div>
      <span>${action}${icon("right")}</span>
    </div>
  </a>`;
}

function renderVoteStory(main, state) {
  const { film } = state;
  const ids = openVoteIds(state);
  const { symbol, balance } = projectEditAccess(film);
  const back = history.state?.forkcutFrom === "#vote/all" ? "vote-all" : "vote-list";
  main.innerHTML = `<div class="page vote-page vote-detail">
    ${detailBar(back, "返回投票列表", "分支视频投票")}
    <header class="vote-title">
      <h1>${htmlText(film.title)} <small>$${htmlText(symbol)}</small></h1>
      ${ids.length ? `<a class="text-button" ${historyLink(film)}>历史投票${icon("right")}</a>` : ""}
    </header>
    ${ids.length ? `<div class="vote-access">
      <span>持有 $${htmlText(symbol)} 即可投票，每个分支每轮一票。得票占比按各自轮次计算。</span>
      ${balance === null ? `<button type="button" class="button outline" id="vote-connect">${icon("wallet")}连接钱包</button>` :
        balance === 0 ? buyTokenLink(film) : `<strong>${icon("check")}具备投票资格</strong>`}
    </div>
    ${ids.length > 1 ? `<div class="branch-jumps" aria-label="定位投票分支">${ids.map((id, i) =>
      `<button type="button" data-jump="${id}"><span>${String(i + 1).padStart(2, "0")}</span>${htmlText(state.saved[id].title)}<small></small></button>`).join("")}</div>` : ""}
    <div class="ballots">${ids.map((id) => `<div data-watch-branch="${id}" tabindex="-1"></div>`).join("")}</div>` :
    `<div class="vote-empty">${icon("branch")}<h2>暂无投票</h2><p>这部剧集目前没有开放投票的分支。</p>
      ${hasVotingHistory(state) ? `<a class="button outline" ${historyLink(film)}>查看历史结果${icon("right")}</a>` :
        `<a class="button outline" ${routeLink("vote-list")}>查看其他剧集${icon("right")}</a>`}</div>`}
  </div>`;
  const connect = main.querySelector("#vote-connect");
  if (connect) connect.onclick = () => showWalletConnect();
  for (const id of ids) {
    const host = main.querySelector(`[data-watch-branch="${id}"]`);
    const jump = main.querySelector(`[data-jump="${id}"]`);
    function focusBranch() {
      host.focus({ preventScroll: true });
      host.scrollIntoView({ block: "start" });
    }
    function refresh() {
      if (!jump) return;
      const voted = walletIsConnected() && Object.hasOwn(state.elections[id].round.votes, demoWallet.address);
      jump.querySelector("small").textContent = voted ? "已投" : "";
    }
    if (jump) jump.onclick = focusBranch;
    mountBranchElection(host, state, id, {
      onChange: refresh,
      onConnect: () => showWalletConnect(() => main.querySelector(`[data-watch-branch="${id}"]`)?.scrollIntoView())
    });
    refresh();
  }
}

function renderVoteHistory(host, states, filter) {
  const connected = walletIsConnected();
  const entries = pastVotes(states);
  const included = states.filter((state) => state === filter || hasVotingHistory(state));
  host.innerHTML = `<div class="history-tools">
    <select aria-label="筛选剧集">
      <option value="">全部剧集</option>
      ${included.map((state) => `<option value="${state.film.id}" ${state === filter ? "selected" : ""}>${htmlText(state.film.title)}</option>`).join("")}
    </select>
    ${connected ? `<label><input type="checkbox">只看我参与的</label>` :
      `<button type="button" class="text-button">${icon("wallet")}连接钱包查看我的投票</button>`}
  </div>
  ${connected ? '<p class="vote-reward-note">投中奖励仅作演示，不计入钱包持仓。</p>' : ""}
  <div class="vote-records" aria-live="polite"></div>`;
  const list = host.querySelector(".vote-records");
  const select = host.querySelector("select");
  select.onchange = () => navigate(resolveRoute(select.value ? "#vote/history/" + select.value : "#vote/history"));
  const mine = host.querySelector("input");
  if (mine) mine.onchange = draw;
  else host.querySelector("button").onclick = () => showWalletConnect();
  function draw() {
    const rows = entries.filter(({ state, record }) =>
      (!filter || filter === state) && (!mine?.checked || Object.hasOwn(record.votes, demoWallet.address)));
    list.innerHTML = rows.map(({ state, record }) => historyRow(state, record, connected)).join("") ||
      `<div class="vote-empty"><h2>${mine?.checked ? "暂无我参与的历史投票" : "暂无历史投票"}</h2>
        <a class="button outline" ${routeLink("vote-list")}>查看正在投票的剧集${icon("right")}</a></div>`;
  }
  draw();
}

function historyRow(state, record, connected) {
  const { film } = state;
  const winner = record.options.find((entry) => entry.index === record.winner);
  const picked = connected ? record.options.find((entry) => entry.index === record.votes[demoWallet.address]) : null;
  const won = !!winner && winner === picked;
  const describe = (entry) => branchVersionLabel(entry.index) + (entry.title ? " · " + htmlText(entry.title) : "");
  const result = winner ? describe(winner) : record.outcome === "tie" ? "最高票并列，保留原片" : "无人投票，保留原片";
  const poster = film.assets[winner?.asset]?.poster ?? film.cover;
  const label = !connected ? "连接钱包后可见" : !picked ? "未参与" : !winner ? "无当选版本" : "未投中";
  const share = (count) => (record.total ? count * 100 / record.total : 0).toFixed(1) + "%";
  return `<article class="history-row">
    <div class="result-main">
      <img src="${htmlText(poster)}" alt="">
      <div><a ${routeLink("vote-detail", film)}>${htmlText(film.title)}${icon("right")}</a>
        <h3>${htmlText(record.branch || "未命名分支")}</h3>
        <small>第 ${record.number} 轮 · 共 ${tokenNumber(record.total)} 票</small></div>
    </div>
    <dl>
      <div><dt>我的投票</dt><dd>${picked ? describe(picked) : label}</dd></div>
      <div><dt>最终结果</dt><dd>${result}${winner ? `<small>${tokenNumber(winner.votes)} 票 · ${share(winner.votes)}</small>` : ""}</dd></div>
      <div class="result-reward"><dt>投中奖励</dt><dd>${won ?
        `<strong>${icon("check")}已投中</strong><b>+${tokenNumber(record.reward)} $${htmlText(projectEditAccess(film).symbol)}</b>` :
        !connected || !picked ? "—" : label}</dd></div>
    </dl>
    <details><summary>票数明细</summary>
      ${record.options.map((entry) => `<div class="result-line">
        <span>${describe(entry)}${entry === picked ? "（我的选择）" : ""}</span>
        <span class="watch-vote-meter"><span style="width:${share(entry.votes)}"></span></span>
        <b>${tokenNumber(entry.votes)} 票 · ${share(entry.votes)}</b>
      </div>`).join("")}
    </details>
  </article>`;
}
