"use strict";

// Fixed, independent demo contests. Never write to series support, the wallet or node elections.
const seriesPollExamples={
  "after-last-train":[4920000,3810000,3260000],
  "fog-harbor":[2490000,2130000,1650000],
  "sunday-lost-and-found":[3150000,3390000,2850000],
  "ftx-verdict":[1720000,1580000,1200000]
};
function setupSeriesPolls(){
  const polls=new Map();
  for(const [id,totals] of Object.entries(seriesPollExamples)){
    const film=filmStates.get(id)?.film;
    if(!film||isPresale(film))continue;
    // Use original series slots, not their current popularity or episode order.
    const entries=publicSeries(film).filter(s=>!s.publication&&!s.entryId);
    if(entries.length!==totals.length)continue;
    const key="storyfun-series-pick-v1:"+id;
    let round=readLocal(key,null);
    if(!round){
      round=ballotOpening(film);
      writeLocal(key,round);
    }
    polls.set(id,{key,film,round,entries:entries.map((state,i)=>({state,key:seriesKey(state),base:totals[i]}))});
  }
  return polls;
}
function seriesPollEnd(round){
  return round.closedAt??round.started+48*3600000;
}
function seriesPollCard(poll){
  const {film,round,entries}=poll;
  const connected=walletIsConnected(),symbol="$"+htmlText(demoMarkets[film.id].symbol);
  const closed=Date.now()>=seriesPollEnd(round);
  const picked=connected?round.pick:null;
  const canVote=connected&&round.snapshotUnits>0&&!closed&&!picked;
  const status=closed?"评选结束":!connected?"":round.snapshotUnits>0?
    (picked?"已投 ":"可投 ")+tokenNumber(round.snapshotUnits,10)+" 票":"快照时未持有 "+symbol+"，仅可查看";
  const ranked=closed?entries.map(item=>({...item,
    votes:roundTo(item.base+(round.pick===item.key?round.snapshotUnits:0))
  })).sort((a,b)=>b.votes-a.votes):entries;
  const total=closed?ranked.reduce((sum,item)=>sum+item.votes,0):0;
  function candidate(item){
    const {state,key,votes}=item;
    const title=htmlText(seriesName(state)),crew=htmlText(seriesCrew(state)),chosen=picked===key;
    const rank=closed?ranked.findIndex(entry=>entry.votes===votes)+1:0;
    const share=closed?(votes/total*100).toFixed(1):"";
    return `<article class="pick-card" data-chosen="${chosen}">
      <button type="button" class="pick-cover" data-play-pick="${state.edition}" aria-label="观看《${title}》">
        <img src="${htmlText(state.film.seriesCover||state.film.cover)}" alt=""><span>${icon("play")}</span>
      </button>
      <div class="pick-copy"><div class="pick-title"><h3>${title}</h3><small>${crew}</small></div>
        ${closed?`<div class="pick-result"><div><b>第 ${rank} 名</b><span>${tokenNumber(votes,10)} 票 · ${share}%</span></div>
          <progress value="${votes}" max="${total}"></progress></div>`:
          `<p>${htmlText(state.film.teaser||state.film.synopsis)}</p>`}
        ${chosen?`<strong class="pick-mine">${icon("check")} 已投给这部剧</strong>`:
          canVote||(!connected&&!closed)?`<button type="button" class="button outline pick-select" data-pick="${htmlText(key)}" aria-label="投给《${title}》">投给这部剧</button>`:""}
      </div>
    </article>`;
  }
  return `<section class="pick-round" data-pick-topic="${film.id}">
    <div class="pick-heading"><div class="pick-title"><h2>${htmlText(film.title)}</h2><b>${symbol}</b></div>
      <div class="pick-status">${status?`<span>${status}</span>`:""}${closed?"":`<span>${ballotDeadline(round)}</span>`}
        <button class="text-button" type="button" data-pick-end>${closed?"重新演示":"演示截止"}</button>
      </div>
    </div>
    <div class="pick-grid">${ranked.map(candidate).join("")}</div>
  </section>`;
}
function renderSeriesPolls(host,filter){
  const polls=[...seriesPolls.values()];
  host.innerHTML=`<div class="pick-tools"><p>每组选一部，按持仓快照计票。1 枚 1 票，仅用于排名。</p>
    <select class="sf-input" aria-label="筛选叙事" id="pick-filter"><option value="">全部叙事</option>
    ${polls.map(({film})=>`<option value="${film.id}" ${filter===film.id?"selected":""}>${htmlText(film.title)}</option>`).join("")}</select>
    </div><div class="pick-list"></div>`;
  const select=host.querySelector("#pick-filter");
  host.closest(".vote-page").querySelector(".hub-header").append(select);
  select.onchange=e=>navigate(resolveRoute(e.target.value?"#vote/series/"+e.target.value:"#vote"));
  const list=host.querySelector(".pick-list");
  const shown=polls.filter(p=>!filter||p.film.id===filter);
  let timer;
  function draw(){
    clearTimeout(timer);
    list.innerHTML=shown.map(seriesPollCard).join("")||'<p class="sf-note">暂无剧集评选</p>';
    const now=Date.now();
    const next=Math.min(...shown.map(p=>seriesPollEnd(p.round)).filter(end=>end>now));
    if(Number.isFinite(next))timer=setTimeout(draw,next-now+20);
  }
  function storeRound(poll,round){
    if(!writeLocal(poll.key,round)){notify("保存失败，请检查浏览器存储空间");return false;}
    poll.round=round;
    draw();
    return true;
  }
  list.onclick=event=>{
    const button=event.target.closest("button");
    if(!button)return;
    const section=button.closest("[data-pick-topic]"),id=section.dataset.pickTopic;
    const poll=seriesPolls.get(id),{film,entries,round}=poll;
    if(button.hasAttribute("data-play-pick")){
      const state=entries.find(item=>item.state.edition===Number(button.dataset.playPick))?.state;
      if(state)playEpisode(recentChapter(chapterList(state)));
      return;
    }
    const closed=Date.now()>=seriesPollEnd(round);
    if(button.hasAttribute("data-pick-end")){
      const label=closed?"重新演示":"演示截止";
      const copy=closed?"仅重置这组演示，按当前持仓重新生成快照。":"结束本组评选并公布三部剧的排名。";
      openSheet(label,`<div class="sf-stack"><b>${htmlText(film.title)}</b><p>${copy}</p>
        <button class="button primary" type="button" id="confirm-pick-end">${closed?"重置本组演示":"公布排名"}</button></div>`);
      sheet.querySelector("#confirm-pick-end").onclick=()=>{
        sheet.close();
        storeRound(poll,closed?ballotOpening(film):{...round,closedAt:Date.now()});
        list.querySelector('[data-pick-topic="'+id+'"]').scrollIntoView({block:"center"});
      };
      return;
    }
    if(closed){draw();return;}
    if(!walletIsConnected())return showWalletConnect(()=>{
      main.querySelector('[data-pick-topic="'+id+'"]')?.scrollIntoView({block:"center"});
    });
    const pick=button.dataset.pick,entry=entries.find(e=>e.key===pick);
    if(round.pick||!(round.snapshotUnits>0)||!entry)return;
    // Do not replace a selection already made in another tab.
    const saved=readLocal(poll.key,null);
    if(saved&&(saved.pick||saved.closedAt||saved.started!==round.started)){
      poll.round=saved;draw();return;
    }
    if(storeRound(poll,{...round,pick}))notify("已投给《"+seriesName(entry.state)+"》");
  };
  draw();
  return ()=>clearTimeout(timer);
}
