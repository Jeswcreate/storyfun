"use strict";

// Each finished round owns a snapshot. A clip can run again, even after it wins.
function voteRecord(film, saved, production, id, round) {
  const options = branchEntries(round, true).map(([key]) => {
    const index = Number(key);
    const asset = production[id]?.versions[index]?.asset;
    return { index, asset, title: film.assets[asset]?.title, crew:production[id]?.versions[index]?.sheet?.name, votes: branchVoteCount(round, index) };
  });
  return {
    number: round.number, outcome: round.outcome, winner: round.winner,
    branch: saved[id]?.title, options, total: branchVoteTotal(round),
    votes: { ...round.votes }, closedAt: Date.now()
  };
}

function restoreVotingRecords(film, saved, production, elections) {
  for (const [id, election] of Object.entries(elections)) {
    if (!saved[id]) continue;
    const { round } = election;
    const history = election.history ??= {};
    if (round?.phase === "closed" && !history[round.number] && !history["film-"+round.number]) {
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

function supportNumbers(film){
  const a=account(film);
  const seed=film.id===trainId?[500000,300000,200000]:film.id===ftxId?ftxCases.map(x=>x.support):[];
  const entries=publicSeries(film),titles=entries.map(seriesName);
  const amounts=entries.map((s,i)=>(!s.publication && marketDramas[film.id]?.[s.head]?.support||seed[i]||0)+(a.support[i]||0));
  const total=amounts.reduce((sum,n)=>sum+n,0);
  return amounts.map((n,i)=>({name:titles[i],n,pct:total?n/total:null}));
}
function recordCreatorFee(film,amount,source){
  // This is a fee receipt. The eligible shows and both weights are evaluated at settlement.
  return book.receipts.push({id:film.id,source,amount,time:Date.now(),status:"pending"})-1;
}
function versionSupport(host,film=films[0]){
  const list=films.filter(f=>!isPresale(f));
  const entries=publicSeries(film);
  const a=account(film),connected=walletIsConnected(),symbol=demoMarkets[film.id].symbol;
  const {free,backed}=positionLimits(a);
  host.innerHTML=`<div class="sf-stack"><div class="sf-head"><h2>用剧币支持剧集</h2>
    <select aria-label="选择叙事" class="sf-input" id="support-film">${list.map(f=>`<option value="${f.id}" ${f===film?"selected":""}>${f.title} · $${demoMarkets[f.id].symbol}</option>`).join("")}</select></div>
    <p>支持度与有效观看时长共同决定剧集分账。支持数量按实际投入的剧币计算。</p>
    ${connected?`<div class="support-overview">
      <span>可支持 <strong>${tokenNumber(free,10)} $${htmlText(symbol)}</strong></span>
      <span>已支持 <strong>${tokenNumber(backed,10)} 枚</strong></span>
      ${a.bond?`<span>保证金 ${tokenNumber(a.bond,10)} 枚</span>`:""}
    </div>`:""}
    <div class="sf-grid">${supportNumbers(film).map(({name,n,pct},i)=>`<article class="sf-box sf-stack">
      <img class="sf-cover" src="${htmlText(entries[i].film.seriesCover||film.cover)}" alt="">
      <div class="sf-head"><h3>${htmlText(name)}</h3><strong class="accent">${pct===null?"暂无支持":"支持度 "+(pct*100).toFixed(2)+"%"}</strong></div>
      <p>${seriesCrew(entries[i])?htmlText(seriesCrew(entries[i]))+" · ":""}${htmlText(entries[i].film.teaser)}</p>
      <progress max="1" value="${pct||0}"></progress>
      <p>${tokenNumber(n)} 枚${connected&&a.support[i]?" · 我已支持 "+tokenNumber(a.support[i])+" 枚":""}</p>
      <button class="button outline" data-support="${i}">${connected&&a.support[i]?"追加支持":"支持这部剧集"}</button></article>`).join("")}</div>
    <p>支持后暂不能撤回、改投或卖出该叙事的剧币。</p>
    ${connected&&backed? `<details><summary>我的支持记录</summary>${detailRows(book.support.filter(t=>t.id===film.id).map(t=>[seriesRecordName(t.id,t.name),tokenNumber(t.n,10)+" 枚"]))}</details>`:""}</div>`;
  host.querySelector("#support-film").onchange=e=>navigate(resolveRoute("#vote/support/"+e.target.value));
  host.querySelectorAll("[data-support]").forEach((b,i)=>b.onclick=()=>{
    if(!connected)return showWalletConnect(()=>{
      const body=main.querySelector("#ballot-body");
      versionSupport(body,film);
      body.querySelector(`[data-support="${i}"]`).click();
    });
    openSheet("支持《"+seriesName(entries[i])+"》",`<div class="sf-stack support-amount">
      <p>可支持 <b>${tokenNumber(free,10)} $${htmlText(symbol)}</b>${a.support[i]?" · 本剧已支持 "+tokenNumber(a.support[i],10)+" 枚":""}</p>
      ${free?`<div class="qty-input"><label for="support-qty">支持数量</label>
        <input class="sf-input" id="support-qty" type="number" min="0" step="any" inputmode="decimal" placeholder="输入剧币数量">
        <button class="text-button" id="support-max" type="button">全部</button></div>
        <p class="trade-notice">支持暂不可撤回或改投。确认后，该叙事全部持仓暂停卖出。</p>
        <button class="button primary" id="do-support">确认支持</button>`:
        `<p>${a.units?"持仓已用于支持或保证金，暂无可追加数量。":"需持有本叙事的剧币才能支持剧集。"}</p>`}
      <a class="${free?"text-button":"button primary"}" ${storySectionLink(film,"trade/support")}>购买剧币支持剧集</a></div>`);
    if(!free)return;
    sheet.querySelector("#support-max").onclick=()=>{
      const input=sheet.querySelector("#support-qty");
      input.value=String(free);input.setCustomValidity("");
    };
    sheet.querySelector("#do-support").onclick=()=>{
      const input=sheet.querySelector("#support-qty"),n=input.valueAsNumber;
      if(!(n>0&&n<=free)){input.setCustomValidity("请检查支持数量和可用余额");input.reportValidity();input.oninput=()=>input.setCustomValidity("");return;}
      a.support[i]=(a.support[i]||0)+n;book.support.push({id:film.id,name:seriesName(entries[i]),n,time:Date.now()});
      persistModel();sheet.close();versionSupport(host,film);notify("剧集支持已记录");
    };
  });
}
function activeRounds(film){
  if(isPresale(film))return [];
  return editions.get(film.id).flatMap(state=>Object.entries(state.elections).flatMap(([id,e])=>
    ["proposal","round"].filter(key=>e[key]?.phase==="voting").map(key=>({state,id,r:e[key],idea:key==="proposal"}))));
}
function renderVoting(root,view,state){
  const history=view==="vote-history",support=view==="support";
  const states=Array.from(filmStates.values()).filter(s=>!s.film.localProject||hasPublicNodes(s)||openVoteIds(s).length||hasVotingHistory(s));
  const tabs=[["vote-list","进行中",!history&&!support],["vote-history","历史投票",history],["support","支持剧集",support]];
  root.innerHTML=`<div class="page catalog-page vote-page"><header class="hub-header"><h1>投票</h1></header>
    <nav class="catalog-tabs sf-nav" aria-label="投票分类">${tabs.map(([v,t,on])=>
      `<a ${routeLink(v)} aria-current="${on?"page":"false"}">${t}</a>`).join("")}</nav>
    <section id="ballot-body"></section></div>`;
  const host=root.querySelector("#ballot-body");
  if(support)return versionSupport(host,activePage.film??films.find(f=>!isPresale(f)));
  if(history)return renderVoteHistory(host,states,state);
  renderVoteAgenda(host,states,state);
}

// Group only for display. Each proposal keeps its own deadline, weight and result.
function seriesBallots(items){
  const shows=new Map();
  for(const item of items){
    const {state,id,idea,r}=item;
    const key=seriesKey(state);
    if(!shows.has(key))shows.set(key,{state,blocks:new Map()});
    const blocks=shows.get(key).blocks;
    const groupKey=[state.edition,idea?"pitch":"clip",idea&&r.sourceNode||id].join("/");
    if(!blocks.has(groupKey))blocks.set(groupKey,[]);
    blocks.get(groupKey).push(item);
  }
  return Array.from(shows.values());
}
function ballotDeadline(r){
  return new Date(r.started+48*3600000).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})+" 截止";
}
function ballotTitle({state,r,idea,id}){
  return idea?pitchSource(state,r)||r.title:state.saved[id]?.title||state.draft[id]?.title||r.title||"未命名节点";
}
function hasVoted(r){
  return walletIsConnected()&&Object.hasOwn(r.votes,demoWallet.address);
}
function renderVoteAgenda(host,states,filter){
  const connected=walletIsConnected(),selected=activePage.voteEdition;
  const topics=states.map(({film})=>({film,items:activeRounds(film)}))
    .filter(t=>t.items.length||filter?.film.id===t.film.id);
  const all=topics.filter(t=>!filter||filter.film.id===t.film.id).flatMap(t=>t.items)
    .filter(item=>selected==null||item.state.edition===selected);
  const part=selected==null?null:editions.get(filter.film.id)[selected];
  host.innerHTML=`<div class="agenda-tools">
    <nav class="ballot-types" aria-label="投票类型">${[["all","全部"],["ideas","剧情提案"],["films","成片投票"]].map(([k,t])=>
      `<button type="button" data-kind="${k}" aria-pressed="${k==="all"}">${t}</button>`).join("")}</nav>
    <select aria-label="筛选叙事" class="sf-input" id="vote-topic">
      <option value="">全部叙事</option>
      ${topics.map(({film:f})=>`<option value="${f.id}" ${filter?.film.id===f.id?"selected":""}>${htmlText(f.title)} · $${htmlText(demoMarkets[f.id].symbol)}</option>`).join("")}
    </select>
  </div>
  ${part?`<div class="agenda-scope"><span>${htmlText(editionName(part))}</span>
    <a ${routeLink("vote-detail",part.film)}>查看全部剧集 ${icon("right")}</a></div>`:""}
  <div class="vote-agenda"></div>`;
  host.querySelector("#vote-topic").onchange=e=>{
    const kind=host.querySelector("[data-kind][aria-pressed=true]").dataset.kind;
    navigate(resolveRoute(e.target.value?"#vote/"+e.target.value:"#vote"));
    if(kind!=="all")main.querySelector('.ballot-types [data-kind="'+kind+'"]')?.click();
  };
  const agenda=host.querySelector(".vote-agenda");
  function draw(kind){
    const blocks=[];
    const items=all.filter(item=>kind==="all"||item.idea===(kind==="ideas"));
    function row(group,common){
      const first=group[0],{state,r,idea}=first;
      const voted=group.filter(item=>hasVoted(item.r)).length;
      const count=idea?group.length:branchEntries(r,true).length;
      const available=group.some(item=>!hasVoted(item.r)&&item.r.snapshotUnits>0);
      const action=voted===group.length?"已投":voted?`已投 ${voted}/${count}`:connected&&!available?"仅查看":"去投票";
      const label=idea?"剧情提案":"成片投票";
      return `<button type="button" class="poll-row" data-block="${blocks.push(group)-1}" aria-haspopup="dialog">
        <span class="poll-ep">第 ${episodeNo(state)} 集</span>
        <span class="poll-subject"><b>${htmlText(ballotTitle(first))}</b>
          <small>${label} · ${count}${idea?" 条":" 部"}${common?"":" · "+ballotDeadline(r)}</small></span>
        <span class="poll-action${action==="去投票"?" accent":""}">${action} ${icon("right")}</span></button>`;
    }
    agenda.innerHTML=seriesBallots(items).map(({state,blocks:groups})=>{
      const {film}=state;
      const sorted=Array.from(groups.values()).sort(([a],[b])=>episodeNo(a.state)-episodeNo(b.state)||Number(b.idea)-Number(a.idea));
      const end=ballotDeadline(sorted[0][0].r);
      const common=sorted.every(g=>g.every(x=>ballotDeadline(x.r)===end));
      return `<article class="agenda-series">
        <header><img src="${htmlText(film.seriesCover||film.cover)}" alt="">
          <div><small>${htmlText(film.title)} · $${htmlText(demoMarkets[film.id].symbol)}</small>
          <h2>${htmlText(seriesName(state))}</h2></div>${common?`<small>${end}</small>`:""}</header>
        ${sorted.map(group=>row(group,common)).join("")}
      </article>`;
    }).join("")||`<div class="vote-empty"><h2>暂无进行中的投票</h2><a class="button outline" ${filter?historyLink(filter.film):routeLink("vote-history")}>查看历史投票 ${icon("right")}</a>
      ${!ftxSession&&!all.length?`<a class="text-button" href="?demo=crypto#vote">体验投票演示 ${icon("right")}</a>`:""}</div>`;
    for(const b of agenda.querySelectorAll("[data-block]")){
      const group=blocks[b.dataset.block];
      b.onclick=()=>showPoll(group,()=>draw(kind));
    }
    // Direct links from production point to the appropriate group, not just its narrative.
    host.openBallot=(state,id,idea)=>{
      const index=blocks.findIndex(group=>group.some(x=>x.state===state&&x.id===id&&x.idea===idea));
      const row=agenda.querySelector('[data-block="'+index+'"]');
      if(row){row.scrollIntoView({block:"center"});row.click();}
    };
  }
  const types=host.querySelectorAll("[data-kind]");
  for(const b of types)b.onclick=()=>{
    for(const other of types)other.setAttribute("aria-pressed",String(b===other));
    draw(b.dataset.kind);
  };
  draw("all");
}
function openNodeBallot(state,id,idea){
  main.querySelector("#ballot-body")?.openBallot?.(state,id,idea);
}
function showPoll(group,refresh){
  const first=group[0],{state,idea,r,id}=first,{film}=state;
  const symbol="$"+htmlText(demoMarkets[film.id].symbol);
  const connected=walletIsConnected(),clips=[];
  const common=group.every(item=>ballotDeadline(item.r)===ballotDeadline(r)&&item.r.snapshotUnits===r.snapshotUnits);
  const deadline=ballot=>`<span>${ballotDeadline(ballot)}</span>`;
  const power=ballot=>!connected?"":ballot.snapshotUnits>0?
    `<span>本轮票权 <b class="accent">${tokenNumber(ballot.snapshotUnits,10)} 票</b></span>`:
    `<span>投票创建时未持有 ${symbol}，本轮仅可查看</span>`;
  const action=(ballot,i,k)=>{
    if(hasVoted(ballot))return ballot.votes[demoWallet.address]===k?
      `<strong class="poll-picked">${icon("check")} ${idea?"已支持":"已投给此版本"}</strong>`:"";
    if(!connected||!ballot.snapshotUnits)return "";
    return `<button class="button primary" data-poll="${i}" data-item="${k}">${idea?"支持此提案":"投票给当前版本"}</button>`;
  };
  const finish=i=>`<button class="text-button poll-finish" data-finish="${i}">演示截止 ${icon("right")}</button>`;
  function proposal({r:p,id},i){
    return `<article class="pitch-card" data-proposal-id="${htmlText(id)}">
      <div class="sf-head"><b>${htmlText(p.title)}</b><small>${htmlText(p.crew||"")}</small></div>
      ${p.outline?`<p>${htmlText(pitchText(state,p))}</p>`:""}
      ${common?"":`<div class="poll-info">${deadline(p)}${power(p)}</div>`}
      <div class="pitch-controls">${action(p,i,0)}${finish(i)}</div></article>`;
  }
  function version([index,entry]){
    const k=Number(index),v=state.production[id]?.versions[k],clip=film.assets[v?.asset];
    return `<article class="poll-cut">
      ${clip?`<video class="sf-cover" data-vote-clip="${clips.push(clip)-1}" preload="none" controls playsinline src="${htmlText(clip.file)}" poster="${htmlText(clip.poster)}"></video>`:""}
      <div class="sf-head"><b>${htmlText(clip?.title||branchVersionLabel(k))}</b><small class="${entry.incumbent?"ftx-current":""}">${entry.incumbent?"当前分支视频":"候选片"}</small></div>
      <p>${htmlText([v?.sheet?.name||["光影剧组","星野剧组","拾帧剧组"][k%3],clip?.editStyle,clip?.duration&&mediaTime(clip.duration)].filter(Boolean).join(" · "))}</p>
      ${action(r,0,k)}</article>`;
  }
  const title=(idea?"剧情提案":"成片投票")+" · "+ballotTitle(first);
  const intro=idea&&r.sourceNode?episodeCase(state)?.premise||state.chapterIntro:r.focus;
  openSheet(title,`<div class="poll-modal sf-stack">
    <div class="poll-info"><strong>${htmlText(seriesName(state))} · 第 ${episodeNo(state)} 集</strong>
      ${common?deadline(r)+power(r):""}</div>
    ${connected&&!group.some(x=>x.r.snapshotUnits>0)?ftxTry(film,"vote-detail",activePage.hash):""}
    ${intro?`<p class="vote-outline">${htmlText(intro)}</p>`:""}
    <p>${idea?"每条提案可独立支持。":"本轮只能选一个版本。"}按投票创建时的持仓计算，1 枚 ${symbol} 计 1 票。截止后公布结果。</p>
    ${connected?"":`<button type="button" class="button primary" id="poll-connect">连接钱包投票</button>`}
    ${idea?`<div class="pitch-grid">${group.map(proposal).join("")}</div>`:
      `<div class="sf-grid ftx-contest">${branchEntries(r,true).map(version).join("")}</div>
       <div class="sf-head"><small>最高票当选，平票或零票暂缓。正片保护期满后换片。</small>${finish(0)}</div>`}
  </div>`);
  bindClipPlayers(sheet,clips);
  const login=sheet.querySelector("#poll-connect");
  if(login)login.onclick=()=>{
    const kind=main.querySelector(".ballot-types [aria-pressed=true]")?.dataset.kind;
    showWalletConnect(()=>{
      main.querySelector('[data-kind="'+kind+'"]')?.click();
      openNodeBallot(state,id,idea);
    });
  };
  for(const b of sheet.querySelectorAll("[data-poll]"))b.onclick=()=>{
    const pos=Number(b.dataset.poll),item=group[pos];
    if(closeExpiredRounds(state)){
      sheet.close();renderPage(activePage,false);notify("投票已截止，请查看历史投票");return;
    }
    if(!castBranchVote(state,item.id,Number(b.dataset.item),demoWallet.address,idea))return;
    item.r=state.elections[item.id][idea?"proposal":"round"];
    refresh();
    const scroll=sheet.scrollTop;
    showPoll(group,refresh);
    sheet.scrollTop=scroll;
  };
  for(const b of sheet.querySelectorAll("[data-finish]"))b.onclick=()=>{
    const item=group[b.dataset.finish],ballot=item.r;
    const notice=idea?"仅结算这条提案。有支持票即可进入制作，零票暂缓。":"最高票当选，平票或零票暂缓。本次同时演示保护期到期。";
    openSheet("演示本轮截止",`<div class="sf-stack"><strong>${htmlText(seriesName(state))} · 第 ${episodeNo(state)} 集 · ${htmlText(idea?ballot.title:ballotTitle(item))}</strong>
      <p>${notice}</p><button class="button primary" id="finish-round">揭票并查看历史</button></div>`);
    sheet.querySelector("#finish-round").onclick=()=>{
      closeBallot(state,item.id,idea);navigate(resolveRoute("#vote/history/"+film.id));
    };
  };
}
function renderVoteHistory(host, states, filter) {
  const connected = walletIsConnected();
  const entries = pastVotes([...editions.values()].flat());
  const included = states.filter((state) => state === filter || editions.get(state.film.id).some(hasVotingHistory));
  host.innerHTML = `<div class="history-tools">
    <select aria-label="筛选叙事">
      <option value="">全部叙事</option>
      ${included.map((state) => `<option value="${state.film.id}" ${state === filter ? "selected" : ""}>${htmlText(state.film.title)}</option>`).join("")}
    </select>
    ${connected ? `<label><input type="checkbox">只看我参与的</label>` :
      `<button type="button" class="text-button">${icon("wallet")}连接钱包查看我的投票</button>`}
  </div>
  <div class="vote-records" aria-live="polite"></div>`;
  const list = host.querySelector(".vote-records");
  const select = host.querySelector("select");
  select.onchange = () => navigate(resolveRoute(select.value ? "#vote/history/" + select.value : "#vote/history"));
  const mine = host.querySelector("input");
  if (mine) mine.onchange = draw;
  else host.querySelector("button").onclick = () => showWalletConnect();
  function draw() {
    const rows = entries.filter(({ state, record }) =>
      (!filter || filter.film.id === state.film.id) && (!mine?.checked || Object.hasOwn(record.votes, demoWallet.address)));
    list.innerHTML = rows.map(({ state, record }) => historyRow(state, record, connected)).join("") ||
      `<div class="vote-empty"><h2>${mine?.checked ? "暂无我参与的历史投票" : "暂无历史投票"}</h2>
        <a class="button outline" ${routeLink("vote-list")}>查看进行中的投票${icon("right")}</a></div>`;
  }
  draw();
}

function historyRow(state, record, connected) {
  const { film } = state;
  const winner = record.options.find((entry) => entry.index === record.winner);
  const picked = connected ? record.options.find((entry) => entry.index === record.votes[demoWallet.address]) : null;
  const won = !!winner && winner === picked;
  const describe = (entry) => (record.kind==="剧情提案"?htmlText(entry.title):branchVersionLabel(entry.index) + (entry.title ? " · " + htmlText(entry.title) : ""))+(entry.crew?" · "+htmlText(entry.crew):"");
  const pitch=record.kind==="剧情提案";
  const result = pitch ? (winner?"已通过，可进入制作":"无人投票，暂缓") : winner ? describe(winner) : record.outcome === "tie" ? "最高票并列，暂缓" : "无人投票，暂缓";
  const poster = film.assets[winner?.asset]?.poster ?? film.seriesCover ?? film.cover;
  const label = !connected ? "连接钱包后可见" : !picked ? "未参与" : !winner ? "无当选版本" : "未投中";
  const share = (count) => (record.total ? count * 100 / record.total : 0).toFixed(1) + "%";
  return `<article class="history-row">
    <div class="result-main">
      <img src="${htmlText(poster)}" alt="">
      <div><a ${seriesVoteLink(state)}>${htmlText(seriesName(state))} · 第 ${episodeNo(state)} 集${icon("right")}</a>
        <h3>${htmlText(record.branch || "未命名分支")}</h3>
        <small>${htmlText(film.title)} · ${record.sourceTitle?"「"+htmlText(record.sourceTitle)+"」之后 · ":""}${pitch&&record.options[0]?.crew?htmlText(record.options[0].crew)+" · ":""}${record.kind||"节点正片"} · 第 ${record.number} 轮 · 共 ${tokenNumber(record.total,10)} 票</small></div>
    </div>
    <dl>
      <div><dt>我的投票</dt><dd>${picked ? (pitch?"已支持":describe(picked)) : label}</dd></div>
      <div><dt>最终结果</dt><dd>${result}${winner&&!pitch ? `<small>${tokenNumber(winner.votes,10)} 票 · ${share(winner.votes)}</small>` : ""}</dd></div>
      <div><dt>执行时间</dt><dd>${record.executed?new Date(record.executed).toLocaleString("zh-CN"):record.closedAt?"暂缓":"往期记录"}</dd></div>
    </dl>
    ${pitch&&record.outline?`<details><summary>查看提案</summary><p>${htmlText(record.outline)}</p></details>`:`<details><summary>票数明细</summary>
      ${record.options.map((entry) => `<div class="result-line">
        <span>${describe(entry)}${entry === picked ? "（我的选择）" : ""}</span>
        <span class="watch-vote-meter"><span style="width:${share(entry.votes)}"></span></span>
        <b>${tokenNumber(entry.votes,10)} 票 · ${share(entry.votes)}</b>
      </div>`).join("")}
    </details>`}
  </article>`;
}
