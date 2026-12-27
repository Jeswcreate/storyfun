"use strict";

// A ballot belongs to one crew's exact asset at one episode and node.
function publishedTake(v){
  const state=targetState(v.target),id=v.target?.node,asset=v.cutId||v.asset;
  const e=state?.elections[id];
  if(!asset||!e)return;
  const index=state.production[id]?.versions.findIndex(item=>item.asset===asset&&
    (!v.crewId||(item.crewId||item.sheet?.crewId)===v.crewId))??-1;
  if(index<0)return;
  const won=Object.values(e.history||{}).filter(r=>r.kind!=="剧情提案"&&r.winner===index)
    .sort((a,b)=>b.number-a.number)[0];
  return {state,id,e,index,won};
}
function cutProgress(v){
  if(v.stage==="series"){
    const r=book.requests.find(r=>r.entryId===v.entryId);
    return {status:"current",label:r?.status==="已上架"?"剧集已上架":r?.status||"已提交"};
  }
  if(v.stage!=="published"){
    const label={accepted:v.videoDraft?"待导演投稿":"已验收",platform:"平台审核中",revision:"待修改"}[v.stage];
    return {status:v.stage||"pending",label:label||"待监制验收"};
  }
  const match=publishedTake(v);
  if(!match)return {status:"published",label:"已投稿"};
  const {e,index,won:record}=match;
  const result=branchVersionStatus(e,index);
  const active=e.round?.phase==="voting"&&e.round.candidates[index]?.status==="approved";
  const round=active?`第 ${e.round.number} 轮 · 截止后揭票`:"";
  if(result.status==="current"){
    const option=record?.options.find(o=>o.index===index);
    const detail=option?`第 ${record.number} 轮 · ${tokenNumber(option.votes)} 票`:"当前分支视频";
    return {status:"current",label:"已经当选",detail:detail+(active?" · 本轮继续参选":"")};
  }
  if(active)return {status:"voting",label:"正在投票",detail:round};
  if(result.status==="approved")return {status:"approved",label:"等待开票"};
  if(result.status==="closed")return {status:"closed",label:result.label};
  return {status:"published",label:"已投稿"};
}
function targetState(target){
  return target&&editions.get(target.filmId)?.[target.edition];
}
function reviewTakeLabel(group,v){
  if(v.stage)return "";
  const roles=group.members[crewActor];
  if(roles.includes("review"))return "监制验收";
  return roles.includes("lead")&&Object.values(group.members).some(j=>j.includes("review"))?"模拟监制验收":"";
}
function cutControls(group,v,inShelf=false,showingUsage=false){
  if(!v?.clip)return "";
  const roles=group.members[crewActor], target=targetState(v.target);
  const {status,label,detail}=cutProgress(v);
  const targetName=target&&!showingUsage?`<p>${htmlText(editionName(target))} · ${htmlText(target.draft[v.target.node]?.title||"")}</p>`:"";
  let actions;
  if(v.stage==="series"){
    const r=book.requests.find(t=>t.entryId===v.entryId);
    actions=r?`<a class="text-button" data-route href="#watch/${r.film}">查看《${htmlText(r.title)}》</a>`:"";
  }else if(v.stage==="published"){
    actions=target&&!showingUsage?'<button class="button outline" data-cut="branch">查看分支详情</button>':"";
  }else if(v.stage==="platform"){
    actions=`<button class="button outline" data-cut="approve">模拟平台审核通过</button>
      <button class="text-button" data-cut="reject">模拟平台退修</button>`;
  }else if(v.stage==="accepted"){
    actions=inShelf&&roles.includes("lead")?'<button class="button primary" data-cut="submit">选择投稿节点</button>':"";
  }else if(v.stage==="revision"){
    actions="<p>请由制作修改后生成新版本。</p>";
  }else{
    const review=reviewTakeLabel(group,v);
    actions=review?`<button class="button outline" data-cut="accept">${review}</button>`:"";
  }
  if(inShelf&&editableTake(v)&&roles.includes("lead")&&!v.reference){
    actions+='<button class="button outline" data-cut="series">加入剧集编排</button>';
  }
  if(!inShelf&&editableTake(v)){
    actions=(v.videoDraft?`<a data-route class="button primary" href="#studio/crews/${group.id}/videos">查看视频草稿 ${icon("right")}</a>
      <button data-cut="save-draft" class="text-button">重命名 · ${htmlText(v.videoDraft.name)}</button>`:
      `<button class="button primary" data-cut="save-draft">${icon("save")}保存到草稿</button>`)+actions;
  }
  return `<div class="cut-actions" data-status="${status}"><strong>${v.stage==="accepted"?"已验收":label}</strong>${targetName}
    ${detail?`<p>${detail}</p>`:""}${originLine(v)}
    ${v.sheet?`<details><summary>署名与分配</summary>${splitDisplay(v.sheet.rows)}</details>`:""}${actions}</div>`;
}
function performCutAction(action,group,board,v,refresh){
  const roles=boardMember(group.id)?.members[crewActor];
  if(!roles||!board.versions.includes(v)||!v.clip)return;
  const target=targetState(v.target);
  function change(stage){
    const before=v.stage;
    v.stage=stage;
    if(!storeBoard(group,board)){v.stage=before;return notify("未能保存状态，请检查存储空间");}
    sheet.close();
    refresh();
  }
  if(action==="save-draft")return draftNameDialog(group,board,v,refresh);
  if(action==="accept"&&!v.stage){
    const supervisor=Object.keys(group.members).find(k=>group.members[k].includes("review"));
    if(!supervisor||!roles.includes("review")&&!roles.includes("lead"))return;
    openSheet(roles.includes("review")?"监制验收":"模拟监制验收",`<div class="sf-stack">
      <p>${htmlText(group.name)} · 监制 ${htmlText(roles.includes("review")?"我":accountName(supervisor))}</p>
      <video class="asset-video" controls playsinline src="${htmlText(v.clip.file)}" poster="${htmlText(v.clip.poster)}"></video>
      <p>检查画面、声音与署名。通过后可用于整剧提交或分支投稿。</p>
      <div class="sf-foot"><button class="button outline" id="revise-cut">退修</button>
      <button class="button primary" id="accept-cut">验收通过</button></div></div>`);
    bindClipPlayers(sheet,[v.clip]);
    sheet.querySelector("#accept-cut").onclick=()=>change("accepted");
    sheet.querySelector("#revise-cut").onclick=()=>change("revision");
  }else if(action==="series"&&v.videoDraft&&roles.includes("lead")&&editableTake(v)&&!v.reference){
    const pick={crewId:group.id,key:board.id+":"+board.versions.indexOf(v),filmId:board.legacy?.film};
    navigate({...routes.get("#edition"),pick});
  }else if(action==="submit"&&v.videoDraft&&roles.includes("lead")&&v.stage==="accepted"){
    chooseTarget(group,board,v,refresh);
  }else if(action==="reject"&&v.stage==="platform"){
    change("revision");
  }else if(action==="approve"&&v.stage==="platform"&&target){
    if(!admitCut(target,v.target.node,group,board,v))return;
    change("published");
    notify(target.elections[v.target.node].round?.phase==="voting"?"已通过平台审核，排入下一轮":"已通过平台审核，可在分支详情演示开票");
  }else if(action==="branch"&&target&&v.stage==="published"){
    selectEdition(target.film,target.edition);
    navigate(resolveRoute(productionHash(target.film,v.target.node)));
  }
}

function validTarget(state,id,board,v){
  const node=state?.draft[id], ref=v.reference;
  return !!node?.title.trim()&&!isPresale(state.film)&&eligibleToProduce(state,id)&&
    (!ref||ref.targetEdition===state.edition&&referenceAllowed(state.film,id,board,v));
}

function chooseTarget(group,board,v,refresh){
  if(!v.videoDraft||v.stage!=="accepted")return;
  if(!covered(group.members))return showMissingJobs(group);
  const ref=v.reference;
  const topics=projectFilms.filter(f=>!ref||ref.targetFilm===f.id);
  openSheet("选择投稿节点",`<form class="sf-stack" id="cut-target">
    <p>${htmlText(group.name)} · ${htmlText(v.videoDraft.name)}</p>
    <label class="field">叙事<select name="topic" required><option value="">请选择叙事</option>
      ${topics.map(f=>`<option value="${f.id}">${htmlText(f.title)}${isPresale(f)?" · "+(phaseNames[saleStage(f)]||"待核验"):!projectEditAccess(f).canEdit?" · 持仓未达标":""}</option>`).join("")}</select></label>
    <label class="field">剧集<select name="series" required></select></label>
    <label class="field">分支节点<select name="node" required></select></label>
    <div class="sf-note" role="status"></div>
    <button class="button primary">确认分配表 ${icon("right")}</button></form>`);
  const form=sheet.querySelector("#cut-target"), {topic,series,node}=form.elements;
  const tip=form.querySelector("[role=status]"), next=form.querySelector("button");
  function state(){return editions.get(topic.value)?.[series.value];}
  function updateNodes(){
    const s=state();
    const targets=s?Object.keys(s.draft).filter(key=>validTarget(s,key,board,v)):[];
    node.innerHTML='<option value="">请选择分支节点</option>'+targets.map(key=>
      `<option value="${key}">${htmlText(s.draft[key].title)}${s.elections[key]?.round?.phase==="voting"?" · 下轮参选":""}</option>`).join("");
    node.disabled=!targets.length;
    if(targets.length===1)node.value=targets[0];
    if(s)tip.textContent=!targets.length?"暂无可投稿节点。新剧情须先通过提案投票。":ref?"引用授权仅限此节点。":"仅列出可投稿节点。正在投票的分支将在下轮接收新片。";
    next.disabled=!node.value;
  }
  function updateSeries(){
    const list=editions.get(topic.value)||[],film=list[0]?.film;
    const choices=list.filter(s=>!isPresale(s.film)&&crewCanEnter(s,group)&&(!ref||ref.targetEdition===s.edition));
    series.innerHTML='<option value="">请选择剧集</option>'+choices.map(s=>`<option value="${s.edition}">${htmlText(editionName(s))}</option>`).join("");
    series.disabled=!choices.length;
    if(choices.length===1)series.value=choices[0].edition;
    tip.innerHTML=!film?"":isPresale(film)?(earlyPhase(film)?"开盘前由获批剧组提交完整首版，不开放分支选片。":"尚未开盘，暂不开放分支选片。"):!choices.length?
      `共创持仓未达标。${buyTokenLink(film)}`:"";
    updateNodes();
  }
  topic.onchange=updateSeries;
  series.onchange=updateNodes;
  node.onchange=()=>{next.disabled=!node.value;};
  if(ref)topic.value=ref.targetFilm;
  updateSeries();
  form.onsubmit=event=>{
    event.preventDefault();
    const s=state(), id=node.value;
    if(!s||!crewCanEnter(s,group)||!validTarget(s,id,board,v))return;
    splitEditor(s,id,group,board,v,refresh);
  };
}

// Publication copies a render, credits and the locked agreement, never board data.
function admitCut(state,id,group,board,v){
  if(!validTarget(state,id,board,v)||!v.sheet||v.sheet.crewId!==group.id){
    notify("目标节点或授权已变更，请重新核对");
    return false;
  }
  const e=branchElection(state,id), data=state.production[id]||{versions:[]};
  if(data.versions.some(item=>item.asset===v.cutId))return true;
  const asset=v.cutId, publishedCut=renderClip(v.clip);
  const cut={asset,publishedCut,sheet:structuredClone(v.sheet),crewId:group.id,author:v.author,seconds:publishedCut.duration,
    credits:v.split.map(({key,role})=>({member:key,role}))};
  if(v.reference){cut.reference=structuredClone(v.reference);cut.credits=uniqueCredits([...(v.credits||[]),...cut.credits]);}
  const index=data.versions.length;
  const next={...data,versions:[...data.versions,cut]};
  const grant=v.reference?.permissionKey||v.reference?.key;
  if(grant&&board.permissions?.[grant])next.permissions={...next.permissions,[grant]:board.permissions[grant]};
  const key=e.round?.phase==="voting"||e.nextRound?"nextRound":"round";
  const round=e[key]?.phase==="review"?e[key]:{number:(e.round?.number||0)+1,phase:"review",candidates:{},votes:{}};
  const entry={status:"approved",author:cut.author,node:structuredClone(state.draft[id])};
  const production={...state.production,[id]:next};
  if(!writeLocal(state.storage.production,production)){notify("存储空间不足，无法加入选片");return false;}
  if(!commitBranchElection(state,id,{...e,[key]:{...round,candidates:{...round.candidates,[index]:entry}}})){
    writeLocal(state.storage.production,state.production);
    return false;
  }
  state.production=production;
  state.film.assets[asset]=publishedCut;
  return true;
}
