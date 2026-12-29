"use strict";
function seedTrainChoice(film, node, production, elections) {
  // The two stores are saved independently. Rebuild missing examples without
  // changing the indices of existing versions or replacing a user's election.
  if (elections.choice && !elections.choice.example) return;
  if (!elections.choice && node.asset && node.asset !== "doors") return;
  const data = production.choice ??= defaultProduction(film, { ...node, asset: "doors" });
  const examples = [
    ["doors", "从夜间编辑部切到读者来信，让截稿倒计时保持可见。"],
    ["call", "切入财经热线的录音波形，衔接编辑部收到的截图。"],
    ["reflection", "交叉展示公告和待核截图，使用不同颜色标注来源。"],
    ["light", "深夜的编辑部，焦点从桌上的文件转到直播控制台。"]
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

function branchElection(state, id) {
  return state.elections[id] ?? {};
}

function openVoteIds(state) {
  return Object.keys(state.elections).filter((id) => {
    const round = state.elections[id].round;
    return state.draft[id] && round?.phase === "voting" && branchEntries(round, true).some(([key]) =>
      state.film.assets[state.production[id]?.versions[key]?.asset]);
  });
}

function voteLink(state) {
  if(isPresale(state.film)||state.film.localProject)return "";
  const rounds=activeRounds(state.film);
  if(!rounds.length)return "";
  const voted=walletIsConnected() && rounds.every(({r})=>Object.hasOwn(r.votes,demoWallet.address));
  return `<a class="button outline public-vote-link" ${routeLink("vote-detail", state.film)}>
    ${icon("branch")}<span>${voted?"查看投票":"参与投票"}</span></a>`;
}

function buyTokenLink(film) {
  if(film.localProject)return "";
  if(isPresale(film))return releaseLink(film);
  return `<a class="button primary buy-token-link" ${storySectionLink(film, "trade/create")} aria-label="补齐共创持仓，${htmlText(film.title)}">${icon("plus")}补齐共创持仓</a>`;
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

function branchVoteCount(round,index){
  return roundTo((round.candidates[index].initialVotes||0)+walletVotes(round,index));
}
function walletVotes(round,index){
  return round.votes[demoWallet.address]===Number(index)?round.myWeight||0:0;
}
function branchVoteTotal(round) {
  return roundTo(branchEntries(round, true).reduce((sum, [key]) => sum + branchVoteCount(round, key), 0));
}

function branchVersionStatus(election,index){
  const {current,round,nextRound,results}=election;
  const active=round?.phase==="voting"&&round.candidates[index]?.status==="approved";
  const pending=(nextRound||round)?.candidates[index];
  if((current?.version??-1)===index)return {status:"current",label:"当前分支视频",...(active?{}:results?.[index])};
  if(active)return {status:"voting",label:"投票中",number:round.number};
  if(pending&&(nextRound||round).phase==="review"){
    const labels={pending:"监制验收",platform:"平台审核",approved:"待投票",rejected:"已退修",initial:"首期已审"};
    return {status:pending.status,label:labels[pending.status]};
  }
  if(election.archive?.[index]||results?.[index])return {status:"closed",label:election.archive?.[index]?"未当选":"已结束",...results?.[index]};
  return {status:"ready",label:"已生成"};
}
function eligibleToProduce(state,id){
  return (!state.draft[id].parent&&!state.elections[id]?.proposal)||isPresale(state.film)||state.elections[id]?.proposal?.outcome==="winner";
}
// Snapshot the demo address when voting opens, independently of wallet connection.
function ballotOpening(film){
  return {started:Date.now(),snapshotUnits:account(film).units};
}
function migrateOpenBallot(film,r){
  if(r?.phase!=="voting" || r.snapshotUnits!==undefined)return;
  // Only real demo trades have a receipt. The seeded history is already in the starting balance.
  let units=account(film).units;
  for(const order of book.orders){
    if(order.id!==film.id || order.receipt==null || order.time<=r.started)continue;
    units+=order.side==="sell"?order.quantity:-order.quantity;
  }
  r.snapshotUnits=Math.max(0,roundTo(units));
  if(Object.hasOwn(r.votes,demoWallet.address))r.myWeight=r.snapshotUnits;
  delete r.snapshot;
}
function prepareRound(state,e,round){
  Object.assign(round,ballotOpening(state.film));
  if(e.current){
    round.candidates[e.current.version]={author:"producer",status:"approved",incumbent:true,initialVotes:e.example||e.trainBallot?320:0};
  }
}
function closeExpiredRounds(state){
  let closed=false;
  for(const [id,e] of Object.entries(state.elections)){
    for(const key of ["round","proposal"]){
      const r=e[key];
      if(r?.phase==="voting"&&Date.now()>=r.started+48*3600000){
        closeBallot(state,id,key==="proposal");
        closed=true;
      }
    }
  }
  return closed;
}
function hydrateBallots(state){
  for(const e of Object.values(state.elections)){
    if(e.round?.phase==="voting" && e.round.started==null){
      if(e.round.votes[demoWallet.address]!==undefined){
        e.previousPick=e.round.votes[demoWallet.address];
        e.round.votes={};
      }
      prepareRound(state,e,e.round);
    }
  }
  if(state.film.id===trainId && !state.edition){
    for(const [id,title,...old] of [["idea-check","核实平台赔付安排","核对收款账户","跟随检票员"],["idea-tunnel","回访收到假电话的用户","采访未收到退款的客户","走进地下通道"]]){
      state.elections[id]??={proposal:newProposal(state,title)};
      const p=state.elections[id].proposal;
      if(old.includes(p?.title))p.title=title;
      if(old.includes(p?.candidates?.[0]?.title))p.candidates[0].title=title;
    }
  }
  // Settle expired records on their original terms before upgrading still-open rounds.
  closeExpiredRounds(state);
  for(const e of Object.values(state.elections)){
    migrateOpenBallot(state.film,e.round);
    migrateOpenBallot(state.film,e.proposal);
  }
  writeLocal(state.storage.election,state.elections);
}
function newProposal(state,title,opening=ballotOpening(state.film)){
  return {number:1,phase:"voting",title,...opening,votes:{},candidates:{0:{status:"approved",title}}};
}
function proposalControl(state,id){
  const node=state.draft[id],p=state.elections[id]?.proposal;
  if(isPresale(state.film))return "<p>首期制作 · 平台独立审核</p>";
  if(p?.phase==="voting")return `<a class="button outline" ${seriesVoteLink(state)}>剧情提案投票中</a>`;
  if(p?.outcome==="winner")return "<p>剧情已通过，可制作成片</p>";
  return `<button class="button outline" type="button" id="propose">${node.parent?"提交新分支提案":"提交新剧情提案"}</button>${p?"<p>提案暂缓，可修改后重新提交。</p>":node.standalone?"<p>沿用已定剧情，导演可从视频草稿投稿。</p>":""}`;
}
function bindProposal(form,state,id){
  const b=form.querySelector("#propose");
  if(b)b.onclick=()=>proposalDialog(filmStates.get(state.film.id),id);
}
function proposalDialog(state,id,sourceNode=state.elections[id]?.proposal?.sourceNode){
  const {film,draft,team}=state;
  if(!projectEditAccess(film).canEdit||isPresale(film))return;
  if(!teamPermission(film,team,"script","lead")){
    return showCrewRoles(state,{allowed:["lead","script"],reason:"由导演或编剧代表剧组提交剧情提案。",
      done:()=>{renderPage(activePage,false);proposalDialog(state,id,sourceNode);}});
  }
  const group=currentCrew(team);
  if(!covered(group.members))return showMissingJobs(group);
  const name=id?draft[id].title.trim():"";
  if(id&&!name)return notify("先给节点填写名称");
  const prior=state.elections[id]?.proposal;
  const origin=pitchSource(state,{sourceNode});
  openSheet("正式提交剧情提案",`<form class="sf-stack" id="proposal-form">
    <strong>${htmlText(group.name)}${origin?" · 接在「"+htmlText(origin)+"」之后":""}</strong>
    ${id?`<b>${htmlText(name)}</b>`:'<label>提案名称<input class="sf-input" name="heading" required maxlength="28"></label>'}
    <label>剧情走向<textarea id="outline" class="sf-input" rows="3" maxlength="200" required placeholder="接下来会发生什么？">${prior?htmlText(pitchText(state,prior)):htmlText(name)}</textarea></label>
    <p>${submissionNote(false)}</p><button class="button primary" id="pitch">确认并演示开票</button>
  </form>`);
  sheet.querySelector("#proposal-form").onsubmit=event=>{
    event.preventDefault();
    const title=name||event.currentTarget.elements.heading.value.trim();
    const outline=sheet.querySelector("#outline").value.trim();
    if(!title||!outline)return notify("请填写提案名称和剧情走向");
    const proposal={...newProposal(state,title),number:(prior?.number||0)+1,crew:group.name,crewId:group.id,outline,sourceNode};
    const key=id||appendStoryNode(draft,null,group.id);
    if(!id)Object.assign(draft[key],{title,script:outline});
    if(!saveDraft(state)){
      if(!id)delete draft[key];
      return notify("无法保存提案，请检查浏览器存储空间");
    }
    if(!commitBranchElection(state,key,{...state.elections[key],proposal})){
      if(!id){delete draft[key];saveDraft(state);}
      return;
    }
    navigate(resolveRoute(routeHash("vote-detail",film)+(hasChapterBallots(film)?"/"+(state.edition+1):"")));
    openNodeBallot(state,key,true);
  };
}
function castBranchVote(state,id,index,voter=demoWallet.address,proposal=false){
  const e=branchElection(state,id),key=proposal?"proposal":"round",r=e[key];
  if(isPresale(state.film)||!walletIsConnected()||voter!==demoWallet.address||r?.phase!=="voting"||Date.now()>=r.started+48*3600000||!(r.snapshotUnits>0)||r.candidates[index]?.status!=="approved"||r.votes[voter]!==undefined)return false;
  return commitBranchElection(state,id,{...e,[key]:{...r,myWeight:r.snapshotUnits,votes:{...r.votes,[voter]:index}}});
}
function closeBallot(state,id,proposal=false){
  const e=state.elections[id],r=proposal?e.proposal:e.round;
  if(r?.phase!=="voting")return;
  const counts=branchEntries(r,true).map(([idx])=>[+idx,branchVoteCount(r,idx)]);
  const high=Math.max(...counts.map(x=>x[1]),0);
  const best=counts.filter(x=>x[1]===high);
  r.outcome=!high?"empty":best.length>1?"tie":"winner";
  r.winner=r.outcome==="winner"?best[0][0]:undefined;
  r.phase="closed";
  const result=voteRecord(state.film,state.draft,state.production,id,r);
  result.branch=proposal?r.title:result.branch;
  result.executed=r.outcome==="winner"?Date.now():null;
  result.kind=proposal?"剧情提案":"节点正片";
  if(proposal){
    Object.assign(result.options[0],{title:r.title,crew:r.crew});
    result.crewId=r.crewId;
    result.sourceNode=r.sourceNode;
    result.sourceTitle=pitchSource(state,r);
    result.outline=pitchText(state,r);
  }
  e.history??={};
  e.history[(proposal?"proposal-":"film-")+r.number]=result;
  if(!proposal){
    e.results??={};
    for(const [i,n] of counts)e.results[i]={number:r.number,votes:n,total:result.total};
    if(r.winner!==undefined){
      const v=state.production[id].versions[r.winner],entry=r.candidates[r.winner];
      if(!entry.incumbent&&referenceAllowed(state.film,id,state.production[id],v)){
        const node=structuredClone(entry.node||state.saved[id]||state.draft[id]);
        node.asset=v.asset;
        state.saved[id]=node;
        state.draft[id].asset=v.asset;
        e.current={version:r.winner,clip:v.asset,credits:v.credits||baseCredits()};
        writeLocal(state.storage.public,state.saved);
        saveDraft(state);
      }
      archiveLosingVersions(e);
    }
  }
  commitBranchElection(state,id,e);
}
function startRound(state,id){
  const e=state.elections[id],r=e.nextRound||e.round;
  if(r?.phase!=="review"||e.round?.phase==="voting")return;
  const current=e.current;
  if(!current&&state.saved[id]?.asset){
    const data=state.production[id],clip=state.saved[id].asset;
    const index=data.versions.push({asset:clip,author:"producer",seconds:state.film.assets[clip].duration,ratio:"16:9"})-1;
    e.current={version:index,clip};
    writeLocal(state.storage.production,state.production);
  }
  prepareRound(state,e,r);
  r.phase="voting";e.round=r;delete e.nextRound;
  commitBranchElection(state,id,e);
}


