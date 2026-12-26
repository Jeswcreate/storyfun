"use strict";

function freshPart(){
  return {title:"",nodes:[{id:"opening",title:"",key:"",label:"",prompt:"",summary:""}]};
}
function newSeriesDraft(crewId,film=""){
  return {id:crypto.randomUUID(),crewId,film,title:"",synopsis:"",parts:[freshPart()],status:"draft"};
}
function saveSeriesDraft(d){
  const rest=(book.dramaDrafts||[]).filter(item=>item.id!==d.id);
  return saveBookFields({dramaDrafts:[structuredClone(d),...rest]});
}
function draftList(group){
  if(!boardMember(group.id))return [];
  return (book.dramaDrafts||[]).filter(d=>d.crewId===group.id);
}
function canWriteSeries(group){
  return group.members[crewActor].some(role=>["script","lead"].includes(role));
}
function approvedFor(d){
  return d.planId&&book.plans?.some(p=>p.id===d.planId&&p.id===d.id&&p.crewId===d.crewId&&p.film===d.film&&p.approved);
}
function maySendDrama(d,g){
  const film=filmStates.get(d.film)?.film;
  if(!film||!boardMember(g.id)?.members[crewActor].includes("lead")||!covered(g.members))return false;
  return isPresale(film)?earlyPhase(film)&&approvedFor(d):projectEditAccess(film).canEdit;
}
function crewCuts(group){
  return crewBoards(group).flatMap(board=>board.versions.flatMap((v,index)=>
    v.stage==="accepted"&&v.clip?.file&&!v.reference&&(!v.crewId||v.crewId===group.id)
      ? [{board,v,index,key:board.id+":"+index}] : []));
}

// A separate set of signed demo renders lets the director try a complete two-part release.
// The existing boards and their actual submission/voting states are left untouched.
function sampleSeriesBoards(group){
  if(!ftxSession||group.id!=="ftx-trace")return [];
  const root=editions.get(ftxId)[0],roles=Object.keys(group.members);
  return [
    ["opening","一张旧照片","周然换手机时，发现了一张两年前的照片。|一个陌生人在背面写着：款已收到。"],
    ["choice","发送失败","他把照片传给朋友。|系统提醒，文件已失效。"],
    ["a","账本里的字","周然拿出纸质账本，收款人的签名跟照片上的一模一样。|他拨通了朋友的电话。"],
    ["b","另一个人","电话那头说：「照片是我拍的。你再看一眼背景。」|周然把照片放大，角落里还有个人。"],
    ["opening","借来的工位","那是他们合租过的办公室。|「当时你不在，我借了小吴的工位。」"],
    ["a","相纸背面","原图多出半截文字。「款已收到，办公室租金。」|他们终于知道，该把这张照片放回哪本账了。"]
  ].map(([key,title,lines],i)=>{
    const b=blankBoard(group,title,"demo-reel-"+i);
    const clip=clipForLine(root.film.assets[key],title,lines.split("|"));
    b.script=lines.replaceAll("|","\n");
    const split=roles.map((key,i)=>({key,name:accountName(key),role:roleNames(group.members[key]),pct:group.split[i],floor:group.split[i],ok:true}));
    b.versions=[{clip,crewId:group.id,author:roles[2],seconds:clip.duration,stage:"accepted",split,rights:true}];
    b.video="clip:own-0";b.image="poster:own-0";
    return b;
  });
}
function ensureDraftExample(group){
  if(!ftxSession||group.id!=="ftx-trace"||book.sampleCreated)return;
  const d=newSeriesDraft(group.id,ftxId);
  d.id="photo";d.title="照片背面";d.synopsis="周然在旧手机里发现一张收据照片。签名、工位和拍照的人，指向了一笔从未记进账里的钱。";
  d.parts=["收款人","角落里的人"].map((title,i)=>{
    const nodes=["opening","a","b"].map((id,j)=>({
      id,parentId:j?"opening":undefined,title:sampleSeriesBoards(group)[i*3+j].name,key:"demo-reel-"+(i*3+j)+":0",
      prompt:j?"":i?"周然该找谁核实？":"先把照片交给谁？",
      label:j?[["发给朋友","自己查账"],["联系同事","找朋友要原图"]][i][j-1]:"",
      summary:j?[["朋友没有收到照片。周然决定直接打电话。","签名对上了，照片的来历还没弄明白。"],["两人决定去旧办公室核对房租收据。","这是一张租金收据，被误放进了投资账本。"]][i][j-1]:""
    }));
    return {title,nodes};
  });
  saveBookFields({sampleCreated:true,dramaDrafts:[d,...(book.dramaDrafts||[])]});
}
function makeDraft(group,topicId,pick,old){
  if(!canWriteSeries(group))return;
  const d=newSeriesDraft(group.id,topicId||"");
  const first=d.parts[0].nodes[0];
  if(old){
    for(const key of ["title","synopsis","cover","source","rights","type","episode"])d[key]=old[key]||"";
    first.key=old.cutKey||"";
  }
  if(pick)first.key=pick.key;
  if(first.key)first.title=crewCuts(group).find(c=>c.key===first.key)?.v.clip.title||"";
  if(!d.film&&ftxSession)d.film=ftxId;
  if(!saveSeriesDraft(d))return;
  if(old)saveBookFields({requests:book.requests.filter(r=>r!==old)});
  navigate(resolveRoute(seriesPath(group.id,d.id)));
}
function draftCards(group,list){
  return list.map(d=>`<a class="draft-link" href="${seriesPath(group.id,d.id)}" data-route>
    <span class="draft-icon">${icon("film")}</span><span><b>${htmlText(d.title||"未命名剧集")}</b>
    <small>${d.parts.length} 集 · ${{draft:"编排中",review:"整剧审核中",approved:"整剧已通过",live:"已上架"}[d.status]}</small></span>${icon("right")}</a>`).join("");
}
function mountCrewSeries(host,g){
  ensureDraftExample(g);
  const drafts=draftList(g),plans=(book.plans||[]).filter(p=>p.crewId===g.id&&!p.approved);
  host.innerHTML=`<div class="sf-head"><h2>我的剧集</h2>${canWriteSeries(g)?`<button class="button outline" id="new-drama">${icon("plus")}创建剧集</button>`:""}</div>
    <div class="drama-grid">${draftCards(g,drafts)}
    ${plans.map(p=>`<a data-route href="#watch/${p.film}" class="draft-link">${icon("film")}<span>${htmlText(p.title)}<small>意向剧集 · 等待平台审核</small></span>${icon("right")}</a>`).join("")}</div>
    ${plans.length||drafts.length?"":'<p class="sf-note">暂无剧集，可由导演或编剧创建。</p>'}`;
  host.querySelector("#new-drama")?.addEventListener("click",()=>makeDraft(g));
}
function chooseSeriesHome(root,topicId,pick){
  const topic=films.find(f=>f.id===topicId);
  const groups=memberCrews().filter(g=>(canWriteSeries(g)||crewOwner(g))&&(!pick||pick.crewId===g.id));
  const key=topicId||pick?.filmId;
  root.innerHTML=`<div class="page drama-choice">${detailBar("crew-list","返回我的剧组","剧集编排")}
    <div class="sf-head"><h1>${pick?"成片加入剧集":topic?"提交剧集":"剧集编排"}</h1>
     ${walletIsConnected()&&!pick?'<button class="text-button" id="create-crew">创建剧组</button>':""}</div>
    <p>${topic?htmlText(topic.title)+" · ":""}${pick?"选择新剧集，或打开草稿为节点选片。":"导演或编剧创建剧集，导演完成整剧提交。"}</p>
    ${!walletIsConnected()?'<button class="button primary" id="login">连接钱包</button>':groups.length?"":'<p>当前账户未在剧组中担任导演或编剧。</p>'}
    ${groups.map((g,i)=>{
      if(!canWriteSeries(g))return `<section><div class="sf-head"><h2>${htmlText(g.name)}</h2><button class="button outline" data-assign-crew="${i}">分配岗位</button></div></section>`;
      ensureDraftExample(g);
      const available=draftList(g).filter(d=>d.status==="draft"&&!d.planId&&(!key||!d.film||d.film===key));
      const legacy=book.requests.filter(r=>r.edition&&r.status==="草稿"&&r.crewId===g.id&&(!key||key===r.film));
      return `<section><div class="sf-head"><h2>${htmlText(g.name)}</h2><button class="button outline" data-start="${i}">${icon("plus")}创建剧集</button></div>
        <div class="drama-grid">${draftCards(g,available)}
        ${legacy.map(r=>`<button class="draft-link" data-legacy="${book.requests.indexOf(r)}">继续编排 · ${htmlText(r.title||"旧草稿")}</button>`).join("")}</div></section>`;
    }).join("")}</div>`;
  root.querySelector("#login")?.addEventListener("click",()=>showWalletConnect(()=>chooseSeriesHome(root,topicId,pick)));
  root.querySelector("#create-crew")?.addEventListener("click",()=>createCrewDialog(()=>{sheet.close();chooseSeriesHome(root,topicId,pick);}));
  for(const b of root.querySelectorAll("[data-assign-crew]"))b.onclick=()=>crewRosterDialog(groups[b.dataset.assignCrew],()=>chooseSeriesHome(root,topicId,pick));
  for(const b of root.querySelectorAll("[data-start]"))b.onclick=()=>makeDraft(groups[b.dataset.start],key,pick);
  for(const b of root.querySelectorAll("[data-legacy]"))b.onclick=()=>{
    const r=book.requests[b.dataset.legacy];makeDraft(boardMember(r.crewId),r.film,null,r);
  };
  for(const a of root.querySelectorAll(".draft-link[href]"))a.onclick=e=>{
    e.preventDefault();navigate({...resolveRoute(a.hash),topicId,pick});
  };
}

function sceneCuts(d,group){
  const cuts=crewCuts(group);
  return new Map(cuts.map(c=>[c.key,c]));
}
function sceneReady(cut){
  const v=cut?.v;
  return v?.rights&&v.split?.length&&v.split.every(x=>x.ok&&x.pct>=x.floor)&&roundTo(v.split.reduce((n,x)=>n+x.pct,0))===100;
}
function assembleDrama(d,g,cuts,preview=false){
  if(!d.title.trim()||!d.synopsis.trim())throw Error("请填写剧集名称和简介");

  return d.parts.map((part,i)=>{
    const prefix="第 "+(i+1)+" 集";
    const scenes=part.nodes.map((n,k)=>{
      const c=cuts.get(n.key),where=prefix+"「"+(n.title||"节点 "+(k+1))+"」";
      if(!c)throw Error(where+" 请选择本组已验收的成片");

      const children=part.nodes.filter(child=>child.parentId===n.id);
      if(children.length>1&&(!n.prompt.trim()||children.some(child=>!child.label.trim())))throw Error(where+" 请补全问题和选项");
      const title=n.title.trim()||c.v.clip.title||c.board.name;
      const node={title,asset:n.id};
      if(children.length){
        node.prompt=n.prompt;
        node.options=children.map(child=>({label:child.label.trim()||"继续",target:child.id}));
      }else node.summary=n.summary.trim()||"";
      if(!preview&&!sceneReady(c))throw Error(where+" 请确认分配和授权");
      const rows=c.v.split||[];
      return {id:n.id,node,clip:renderClip(c.v.clip),sheet:{name:g.name,crewId:g.id,rows:rows.map(r=>[r.name,r.role,r.pct])},
        credits:rows.map(r=>({member:r.key,role:r.role}))};
    });
    return {title:part.title.trim()||scenes[0].node.title,scenes};
  });
}
function publishDrama(d,g){
  let chapters;
  const initial=!!d.planId;
  if(!maySendDrama(d,g)||d.status!=="draft")return;
  const cuts=sceneCuts(d,g);
  try{chapters=assembleDrama(d,g,cuts);}catch(e){return notify(e.message);}
  if(!initial&&publicSeries(filmStates.get(d.film).film).some(s=>seriesName(s)===d.title.trim()))return notify("本叙事下已有同名剧集");
  const entryId="series-"+d.id;
  const r={title:d.title.trim(),synopsis:d.synopsis.trim(),group:g.name,crewId:g.id,author:crewActor,film:d.film,
    roster:{id:g.id,name:g.name,members:structuredClone(g.members),names:g.names,createdBy:g.createdBy},entryId,edition:true,status:initial?"整剧审核中":"已上架",cover:d.cover||chapters[0].scenes[0].clip.poster,
    chapters,type:d.type,source:d.source,episode:d.episode,rights:d.rights};
  const boards=crewBoards(g);
  const updated=structuredClone(boards);
  for(const n of d.parts.flatMap(p=>p.nodes)){
    const c=cuts.get(n.key),b=updated.find(b=>b.id===c.board.id);
    Object.assign(b.versions[c.index],{stage:"series",entryId});
  }
  const finished={...d,status:initial?"review":"live"};
  if(!writeLocal(boardKey(g),updated))return notify("存储空间不足");
  const fields={requests:[r,...book.requests],dramaDrafts:book.dramaDrafts.map(x=>x.id===d.id?finished:x)};
  if(initial)fields.sales={...book.sales,[d.film]:{...saleFor({id:d.film}),dramaReview:true}};
  if(!saveBookFields(fields)){
    writeLocal(boardKey(g),boards);return;
  }
  if(initial){renderPage(activePage);return notify("整剧已提交平台，等待整剧审核");}
  loadSeriesPublication(r);
  const film=filmStates.get(d.film).film;
  for(const view of ["player","preview"]){
    const hash=routeHash(view,film);
    if(!routes.has(hash))routes.set(hash,{...pages[view],view,film,hash});
  }
  navigate(routes.get("#watch/"+d.film));
  locateSeries(entryId);
  notify("剧集已上架");
}
function approveDrama(d,g){
  if(d.status!=="review"||!approvedFor(d)||!boardMember(g.id))return;
  const sale=saleFor({id:d.film});
  if(!earlyPhase({id:d.film}))return;
  if(saveBookFields({
    plans:book.plans.map(p=>p.id===d.id?{...p,complete:true}:p),
    dramaDrafts:book.dramaDrafts.map(x=>x.id===d.id?{...x,status:"approved"}:x),
    requests:book.requests.map(r=>r.entryId==="series-"+d.id?{...r,status:"整剧已通过"}:r),
    sales:{...book.sales,[d.film]:{...sale,sampleComplete:sale.sampleComplete??!!sale.complete,complete:true,dramaReview:book.requests.some(r=>r.film===d.film&&r.entryId!=="series-"+d.id&&r.status==="整剧审核中")}}
  })){
    navigate(routes.get("#watch/"+d.film));
    refreshPlan(d.id,"整剧审核通过，等待开盘核验");
  }
}
