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

function nextPower(film){
  const a=account(film);
  return (a.locks||[{units:a.locked,days:a.days}]).reduce((n,l)=>n+l.units*l.days/180,0);
}
function lockDialog(film){
  if(!walletIsConnected())return showWalletConnect(()=>lockDialog(film));
  const a=account(film),{free,backed}=positionLimits(a);
  openSheet("管理 ve 锁仓",`<div class="sf-stack lock-manage">
    <div class="balance-pair">
      <span>可追加锁仓<strong>${tokenNumber(free,10)} $${htmlText(demoMarkets[film.id].symbol)}</strong></span>
      <span>已锁仓<strong>${tokenNumber(a.locked,10)} 枚</strong></span>
    </div>
    ${backed||a.bond?`<p>${[backed&&"已支持剧集 "+tokenNumber(backed,10)+" 枚",a.bond&&"保证金 "+tokenNumber(a.bond,10)+" 枚"].filter(Boolean).join("、")}，已从可锁仓数量中扣除。</p>`:""}
    <div class="qty-input"><label for="lock-amount">追加数量</label><input class="sf-input" id="lock-amount" type="number" value="0" min="0" step="any" inputmode="decimal">
      <button class="text-button" id="max-lock" type="button" ${free?"":"disabled"}>全部</button></div>
    <label>锁期（天）<input class="sf-input" id="lock-days" type="number" value="90" min="1" max="180" inputmode="numeric"></label>
    ${a.locked?`<label><input type="checkbox" id="extend"> 将较短的已有锁仓同时延长至此天数</label>`:""}
    <div class="power-preview"><span>按当前锁期折算</span><b id="lock-preview" aria-live="polite"></b></div>
    <p>变更从下一轮生效，本轮票权不变。锁仓后不能提前解锁或转让。</p>
    <details><summary>如何计算票权？</summary><p>每笔锁仓数量 × 开票时剩余天数 ÷ 180，按钱包合计。最长锁期 180 天。</p></details>
    <p class="trade-error" id="lock-msg" role="alert" hidden></p>
    <button class="button primary" id="do-lock">确认锁仓</button>
    <a class="text-button" ${storySectionLink(film,"trade/lock")}>购买剧币用于锁仓 ${icon("right")}</a></div>`);
  const qty=sheet.querySelector("#lock-amount"),daysField=sheet.querySelector("#lock-days");
  const msg=sheet.querySelector("#lock-msg"),submit=sheet.querySelector("#do-lock");
  function previewLock(){
    const units=qty.valueAsNumber,days=daysField.valueAsNumber;
    const extend=!!sheet.querySelector("#extend")?.checked;
    const locks=structuredClone(a.locks||[{units:a.locked,days:a.days}]);
    const extending=extend&&locks.some(l=>l.units&&l.days<days);
    const error=!Number.isInteger(days)||days<1||days>180?"锁期需为 1 至 180 天的整数。":
      !(units>=0)?"请输入有效数量。":units>free?"最多可追加 "+tokenNumber(free,10)+" 枚。":"";
    msg.textContent=error;msg.hidden=!error;
    submit.disabled=!!error||(!units&&!extending);
    submit.textContent=extending?(units?"确认锁仓并延期":"确认延期"):"确认锁仓";
    if(extend)locks.forEach(l=>l.days=Math.max(l.days,days));
    if(units)locks.push({units,days});
    const power=locks.reduce((n,l)=>n+l.units*l.days/180,0);
    sheet.querySelector("#lock-preview").textContent=error?"—":
      (units||extending?tokenNumber(nextPower(film))+" → ":"")+tokenNumber(power)+" 票";
    return {units,locks};
  }
  sheet.querySelector(".lock-manage").oninput=previewLock;
  sheet.querySelector("#max-lock").onclick=()=>{qty.value=String(free);previewLock();};
  previewLock();
  submit.onclick=()=>{
    const {units,locks}=previewLock();
    if(submit.disabled)return;
    a.locks=locks;a.locked+=units;persistModel();renderPage(activePage,false);
    notify("下一轮生效 · 按当前剩余天数折算 "+tokenNumber(nextPower(film))+" 票");
  };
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
      ${a.locked?`<span>已锁仓 ${tokenNumber(a.locked,10)} 枚</span>`:""}
      ${a.bond?`<span>保证金 ${tokenNumber(a.bond,10)} 枚</span>`:""}
    </div>`:""}
    <div class="sf-grid">${supportNumbers(film).map(({name,n,pct},i)=>`<article class="sf-box sf-stack">
      <img class="sf-cover" src="${htmlText(entries[i].film.seriesCover||film.cover)}" alt="">
      <div class="sf-head"><h3>${htmlText(name)}</h3><strong class="accent">${pct===null?"暂无支持":"支持度 "+(pct*100).toFixed(2)+"%"}</strong></div>
      <p>${seriesCrew(entries[i])?htmlText(seriesCrew(entries[i]))+" · ":""}${htmlText(entries[i].film.teaser)}</p>
      <progress max="1" value="${pct||0}"></progress>
      <p>${tokenNumber(n)} 枚${connected&&a.support[i]?" · 我已支持 "+tokenNumber(a.support[i])+" 枚":""}</p>
      <button class="button outline" data-support="${i}">${connected&&a.support[i]?"追加支持":"支持这部剧集"}</button></article>`).join("")}</div>
    <p>锁仓和保证金暂不能用于支持。支持后暂不能撤回、改投或卖出该叙事的剧币。</p></div>`;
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
        <p class="trade-notice">支持暂不可撤回或改投。确认后，该叙事全部持仓暂停卖出，已支持的数量不能再锁仓。</p>
        <button class="button primary" id="do-support">确认支持</button>`:
        `<p>${a.units?"持仓已用于支持、锁仓或保证金，暂无可追加数量。":"需持有本叙事的剧币才能支持剧集。"}</p>`}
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
  const history=view==="vote-history",all=view==="vote-all",support=view==="support";
  const states=films.map(f=>filmStates.get(f.id));
  const open=states.filter(s=>activeRounds(s.film).length);
  const list=all?[...open,...states.filter(s=>!open.includes(s))]:open;
  root.innerHTML=`<div class="page catalog-page vote-page"><header class="hub-header"><h1>投票</h1></header>
    <nav class="catalog-tabs sf-nav" aria-label="投票分类">${[["vote-list","剧情与正片",!history&&!support],["support","支持剧集",support],["vote-history","历史投票",history]].map(([v,t,on])=>`<a ${routeLink(v)} aria-current="${on?"page":"false"}">${t}</a>`).join("")}</nav>
    <section id="ballot-body"></section></div>`;
  const host=root.querySelector("#ballot-body");
  if(support)return versionSupport(host,activePage.film??films.find(f=>!isPresale(f)));
  if(view==="vote-detail")return renderVoteStory(host,state);
  if(history){
    renderVoteHistory(host,states,state);
    historyExamples(host,state);
    return;
  }
  host.innerHTML=`<div class="sf-head"><h2>${all?"全部叙事":"正在投票"}</h2>
    <a class="text-button" ${routeLink(all?"vote-list":"vote-all")}>${all?"只看投票中":"全部叙事"}${icon("right")}</a></div>
    <p class="sf-note">每周一轮 · 每轮 48 小时 · 按开票时 ve 票权计票，截止后揭票</p>
    <div class="vote-stories">${list.map(({film})=>{
      const items=activeRounds(film),voted=items.filter(x=>x.r.votes[demoWallet.address]!==undefined).length;
      const ideas=items.filter(x=>x.idea).length,clips=items.length-ideas;
      const summary=[ideas&&ideas+" 个提案",clips&&clips+(hasChapterBallots(film)?" 场成片投票":" 场选片")].filter(Boolean).join(" · ");
      return `<a class="vote-story" ${routeLink("vote-detail",film)}><div class="vote-art"><img src="${film.cover}" alt="">
        <div><h2>${film.title}</h2><span>$${demoMarkets[film.id].symbol}</span></div></div>
        ${seriesLine(film)}
        <div class="vote-story-footer"><div><strong>${summary||"暂无投票"}</strong></div>
        <span>${walletIsConnected()&&voted?"已投 "+voted+"/"+items.length:""}${icon("right")}</span></div></a>`;
    }).join("")||"暂无投票"}</div>`;
}
// 同源提案只合并展示，保留各自的开票快照、选择和截止操作。
function proposalCards(group,connected){
  const {state,r}=group[0];
  const common=group.every(item=>item.r.started===r.started&&item.r.snapshot===r.snapshot);
  const deadline=p=>new Date(p.started+48*3600000).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})+
    " 截止"+(connected?(p.snapshot?" · 我的票权 "+tokenNumber(p.snapshot):" · 本轮无票权"):"");
  return `<div>
      <div class="sf-head"><h3>承接节点 · ${htmlText(pitchSource(state,r))}</h3><span class="sf-mark">${group.length} 条剧情提案</span></div>
      <p class="pitch-premise">${htmlText(episodeCase(state)?.premise||state.chapterIntro||state.film.teaser)}</p>
      <p>每条提案独立表决，可同时支持多条，截止后揭票。</p>
      ${common?`<p>${deadline(r)}</p>`:""}
    </div>
    <div class="pitch-grid">${group.map(({id,r:p,index})=>{
      const picked=connected&&p.votes[demoWallet.address]!==undefined;
      const label=htmlText(p.crew+" · "+p.title);
      return `<article class="pitch-card" data-proposal-id="${htmlText(id)}" data-ballot="${index}">
        <div class="sf-head"><b>${htmlText(p.title)}</b><small>${htmlText(p.crew)}</small></div>
        <p>${htmlText(pitchText(state,p))}</p>
        ${common?"":`<small>${deadline(p)}</small>`}
        <div class="pitch-controls">
          ${picked?`<strong class="accent">${icon("check")} 已支持</strong>`:
            connected&&p.snapshot?`<button class="button outline" data-poll="${index}" data-item="0" aria-label="支持此提案 · ${label}">支持此提案</button>`:""}
          <button class="text-button" data-finish="${index}" aria-label="演示截止 · ${label}">演示截止 ${icon("right")}</button>
        </div>
      </article>`;
    }).join("")}</div>`;
}
function votingBlocks(items){
  const blocks=[],groups=new Map();
  items.forEach((item,index)=>{
    const {state,r,idea}=item;
    const source=idea&&hasChapterBallots(state.film)&&r.sourceNode;
    if(!source)return blocks.push({...item,index});
    const key=state.edition+"/"+source;
    if(!groups.has(key)){
      const group=[];
      groups.set(key,group);
      blocks.push({state,group});
    }
    groups.get(key).push({...item,index});
  });
  return blocks;
}
function renderVoteStory(host,state,kind="all"){
  const film=state.film,selected=activePage.voteEdition,connected=walletIsConnected();
  const rounds=activeRounds(film).filter(x=>selected==null||x.state.edition===selected);
  const ideas=rounds.filter(x=>x.idea).length;
  const both=hasChapterBallots(film)&&ideas&&rounds.length>ideas;
  if(!both)kind="all";
  const items=rounds.filter(x=>kind==="all"||x.idea===(kind==="ideas"));
  const ftx=hasChapterBallots(film);
  const blocks=votingBlocks(items),ballotClips=[];
  const types=both?`<nav class="ballot-types" aria-label="投票类型">
    ${[["all","全部"],["ideas","剧情提案 "+ideas],["films","成片投票 "+(rounds.length-ideas)]].map(([k,label])=>
      `<button data-kind="${k}" type="button" aria-pressed="${kind===k}">${label}</button>`).join("")}</nav>`:"";
  host.innerHTML=`<div class="sf-stack${ftx?" ftx-agenda":""}">
    <div class="sf-head"><a href="#vote" data-route class="text-button">${icon("left")}返回投票列表</a><a class="text-button" ${historyLink(film)}>历史结果 ${icon("right")}</a></div>
    <div class="sf-head"><h2>${htmlText(film.title)}</h2>${!isPresale(film)?`<button class="button outline" id="ve">${connected?"管理 ve 锁仓":"连接钱包"}</button>`:""}</div>
    ${ftx?`<div class="sf-head"><a class="text-button" id="vote-to-studio" ${selected==null?routeLink("studio-detail",film):`href="${studioChapterPath(editions.get(film.id)[selected])}" data-route`}>故事中心 · 查看剧组 ${icon("right")}</a>
      ${ftxTry(film,"vote-detail",activePage.hash)}</div>${voteSeriesTabs(film,selected)}`:""}
    <div class="ballot-toolbar">${types}${items.length?`<details class="poll-rules"><summary>投票规则</summary><p>每周投票 48 小时，按开票时的 ve 票权计票，截止后揭票。正片保护 14 天，最后 48 小时选片，到期才替换。</p></details>`:"<p>暂无投票</p>"}</div>
    ${blocks.map(({id,state:s,r,idea,index:i,group})=>{
      const heading=ftx?`<div class="ftx-series"><img src="${s.film.seriesCover}" alt=""><div><b>${htmlText(editionName(s))}</b><small>${htmlText(episodeTitle(s))} · ${htmlText(seriesCrew(s))}</small></div></div>`:"";
      if(group)return `<section class="sf-voting sf-stack pitch-section">${heading}${proposalCards(group,connected)}</section>`;
      const picked=connected?r.votes[demoWallet.address]:undefined;
      const candidates=branchEntries(r,true);
      const contest=ftx&&!idea;
      const crews=contest?new Set(candidates.map(([k])=>s.production[id]?.versions[k]?.sheet?.crewId).filter(Boolean)):null;
      return `<section class="sf-voting sf-stack" data-ballot="${i}">${heading}<div class="sf-head"><h3>${contest?"节点 · ":""}${htmlText(idea?r.title:s.draft[id].title)}</h3><span class="sf-mark">${idea?"剧情提案":ftx?"成片投票":"节点选片"} · 第 ${r.number} 轮</span></div>
        <p>${idea&&r.crew?htmlText(r.crew)+" 提案 · ":""}${ftx?"":htmlText(editionName(s))+" · "}${new Date(r.started+48*3600000).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})} 截止 · ${connected?(r.snapshot?"我的票权 "+tokenNumber(r.snapshot):"本轮无票权"):"截止后揭票"}</p>
        ${r.outline||r.focus?`<p class="vote-outline">${htmlText(r.outline||r.focus)}</p>`:""}
        ${crews?.size?`<b class="ftx-count">${crews.size} 个剧组参选</b>`:""}
        <div class="${idea?"":contest?"sf-grid ftx-contest":"sf-grid"}">${candidates.map(([k,entry])=>{
          const v=s.production[id]?.versions[k],clip=idea?null:s.film.assets[v?.asset];
          const mine=picked===+k;
          return `<article class="${idea?"":"sf-box"} sf-stack">
            ${clip?`<video class="sf-cover" data-vote-clip="${ballotClips.push(clip)-1}" preload="none" controls playsinline src="${htmlText(clip.file)}" poster="${htmlText(clip.poster)}"></video>
            <div class="sf-head"><b>${htmlText(clip.title)}</b><small class="${contest&&entry.incumbent?"ftx-current":""}">${entry.incumbent?"当前分支视频":contest?"挑战片":"候选片 "+(+k+1)}</small></div><p>${htmlText(v.sheet?.name||["光影剧组","星野剧组","拾帧剧组"][k%3])}${contest&&v.sheet?` · ${clip.editStyle?htmlText(clip.editStyle)+" · ":""}${mediaTime(clip.duration)}`:""}</p>`:""}
            ${mine?'<strong class="accent">'+icon("check")+' 已投给当前'+(idea?"提案":"版本")+'</strong>':
              connected&&r.snapshot&&picked===undefined?`<button class="button ${idea?"primary":"outline"}" data-poll="${i}" data-item="${k}">${idea?"支持此提案":"投票给当前版本"}</button>`:""}</article>`;
        }).join("")}</div>
        <button class="text-button" data-finish="${i}">演示截止${idea?"":"与保护期到期"} ${icon("right")}</button>
      </section>`;
    }).join("")}</div>`;
  host.querySelectorAll("[data-kind]").forEach(b=>b.onclick=()=>{
    renderVoteStory(host,state,b.dataset.kind);
    host.querySelector('[data-kind="'+b.dataset.kind+'"]').focus({preventScroll:true});
  });
  // Captions belong to the chosen edit. Previewing a ballot does not count as a watch.
  bindClipPlayers(host,ballotClips);
  if(host.querySelector("#ve"))host.querySelector("#ve").onclick=()=>connected?lockDialog(film):showWalletConnect();
  host.querySelectorAll("[data-poll]").forEach(b=>b.onclick=()=>{
    const {state:s,id,r,idea}=items[b.dataset.poll];
    if(!connected)return showWalletConnect();
    if(closeExpiredRounds(s))return renderVoteStory(host,state);
    if(!r.snapshot)return lockDialog(film);
    if(castBranchVote(s,id,+b.dataset.item,demoWallet.address,idea)){
      const card=b.closest("[data-ballot]"),top=card.getBoundingClientRect().top;
      renderVoteStory(host,state,kind);
      const nextCard=host.querySelector(`[data-ballot="${b.dataset.poll}"]`);
      window.scrollBy(0,nextCard.getBoundingClientRect().top-top);
      notify("已记录 "+tokenNumber(r.snapshot)+" 票，截止后公开结果");
    }
  });
  host.querySelectorAll("[data-finish]").forEach(b=>b.onclick=()=>{
    const {state:s,id,idea,r}=items[b.dataset.finish];
    const notice=idea?`<strong>${htmlText(r.title)}${r.crew?" · "+htmlText(r.crew):""}</strong>
      <p>只揭晓这条提案。有有效支持票即可进入制作，零票暂缓。其他提案继续独立投票。</p>`:
      "<p>按已有票权揭票。最高票当选，平票或零票暂缓。结果保留在当前浏览器。</p>";
    const anchor=idea?pitchSource(s,r):s.saved[id]?.title;
    openSheet("演示本轮截止",`<div class="sf-stack"><p>${htmlText(editionName(s))}${anchor?" · "+htmlText(anchor):""}</p>${notice}<button class="button primary" id="finish-round">揭票并查看历史</button></div>`);
    sheet.querySelector("#finish-round").onclick=()=>{
      closeBallot(s,id,idea);navigate(resolveRoute("#vote/history/"+film.id));
    };
  });
}
function historyExamples(host,filter){
  const supports=walletIsConnected()?book.support.filter(t=>!filter||filter.film.id===t.id):[];
  const samples=!filter||filter.film.id===trainId;
  if(!samples&&!supports.length)return;
  host.insertAdjacentHTML("beforeend",`<section class="sf-stack sf-voting">
    ${supports.length?`<h3>我的剧集支持</h3>${detailRows(supports.map(t=>[demoMarkets[t.id].symbol+" · "+htmlText(seriesRecordName(t.id,t.name)),tokenNumber(t.n)+" 枚"]))}`:""}
    ${samples?`<details><summary>《快讯发出前》 · 分支与选片结果示例</summary>
      ${detailRows([["核实平台赔付安排 · 单候选","3 票 · 上线"],["回访收到假电话的用户","8 比 5 · 独立上线"],["一分钟截稿 / 热线录音 / 两份证据","42 / 35 / 23 · 一分钟截稿当选"],["最高票并列","暂缓，保留原片"],["无人投票","暂缓"]])}</details>`:""}</section>`);
}
function renderVoteHistory(host, states, filter) {
  const connected = walletIsConnected();
  const entries = pastVotes([...editions.values()].flat());
  const included = states.filter((state) => state === filter || editions.get(state.film.id).some(hasVotingHistory));
  host.innerHTML = `${hasChapterBallots(filter?.film)?`<div class="sf-head"><a class="text-button" ${routeLink("vote-detail",filter.film)}>${icon("left")}返回本叙事投票</a>${ftxTry(filter.film,"vote-detail")}</div>`:""}
  <div class="history-tools">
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
      <div><a ${seriesVoteLink(state)}>${htmlText(film.title)}${icon("right")}</a>
        <h3>${htmlText(record.branch || "未命名分支")}</h3>
        <small>${htmlText(editionName(state))} · ${record.sourceTitle?"「"+htmlText(record.sourceTitle)+"」之后 · ":""}${pitch&&record.options[0]?.crew?htmlText(record.options[0].crew)+" · ":""}${record.kind||"节点正片"} · 第 ${record.number} 轮 · 共 ${tokenNumber(record.total)} 票</small></div>
    </div>
    <dl>
      <div><dt>我的投票</dt><dd>${picked ? (pitch?"已支持":describe(picked)) : label}</dd></div>
      <div><dt>最终结果</dt><dd>${result}${winner&&!pitch ? `<small>${tokenNumber(winner.votes)} 票 · ${share(winner.votes)}</small>` : ""}</dd></div>
      <div><dt>执行时间</dt><dd>${record.executed?new Date(record.executed).toLocaleString("zh-CN"):record.closedAt?"暂缓":"往期记录"}</dd></div>
    </dl>
    ${pitch&&record.outline?`<details><summary>查看提案</summary><p>${htmlText(record.outline)}</p></details>`:`<details><summary>票数明细</summary>
      ${record.options.map((entry) => `<div class="result-line">
        <span>${describe(entry)}${entry === picked ? "（我的选择）" : ""}</span>
        <span class="watch-vote-meter"><span style="width:${share(entry.votes)}"></span></span>
        <b>${tokenNumber(entry.votes)} 票 · ${share(entry.votes)}</b>
      </div>`).join("")}
    </details>`}
  </article>`;
}
