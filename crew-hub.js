"use strict";

// Legacy groups were local to an edition. Keep their array indices intact for saved video owners.
function crewKey(state,index){
  return "g-"+state.film.id+"-"+state.edition+"-"+index;
}
function identifyCrews(state){
  const {groups}=state.team.data;
  groups.forEach((g,index)=>{
    g.id??=crewKey(state,index);
    // Only the original group was predefined. Subsequent entries were created by the local account.
    g.createdBy??=index===0?"lead":"self";
  });
  // Keep the previously active project group and the settled crew as separate choices.
  const history=state.film.id===trainId&&state.edition===1?crewHistory.ticket:
    !state.edition&&demoNodeIncome[state.film.id]?crewHistory.light:null;
  if(history&&!groups.some(g=>g.id===history.id))groups.push(structuredClone(history));
  groups.forEach((g,index)=>{
    if(book.crewProfiles?.[g.id])groups[index]=book.crewProfiles[g.id];
  });
}
function rememberCrew(group){
  book.crewProfiles??={};
  book.crewProfiles[group.id]=group;
  for(const list of editions.values())for(const s of list){
    const groups=s.team.data.groups;
    const i=groups.findIndex(g=>g.id===group.id);
    if(i>=0)groups[i]=group;
  }
  persistModel();
}
function studioSectionTabs(mine){
  return `<header class="hub-header"><h1>故事中心</h1>
    <nav class="sf-tabs hub-tabs" aria-label="故事中心">
      <a ${routeLink("studio-list")} ${mine?"":'aria-current="page"'}>项目列表</a>
      <a ${routeLink("crew-list")} ${mine?'aria-current="page"':""}>我的剧组</a>
    </nav></header>`;
}

const crewHistory={
  light:{id:"light",name:"光影剧组",createdBy:"self",members:{self:["video"],lead:["lead"],writer:["script"],producer:["video"],reviewer:["review"]}},
  ticket:{id:"ticket",name:"乙剧组",createdBy:"alex",members:{alex:["lead","manager"],self:["script"],david:["video"],bob:["video"],lily:["review"]},
    names:{alex:"Alex",self:"Alice",david:"David",bob:"Bob",lily:"Lily"}}
};
function crewReceipt(state,id){
  if(state.film.id===trainId&&state.edition===1&&id==="train-choice"){
    return {group:crewHistory.ticket,own:2400,total:12000,percent:20,rows:exampleShares};
  }
  const own=!state.edition&&demoNodeIncome[state.film.id]?.[id];
  return own?{group:crewHistory.light,own,percent:25}:null;
}
function crewForVersion(state,v){
  return v.sheet?.crewId||v.crewId||state.team.data.groups[v.owner]?.id;
}
function earlyExampleNode(state,id){
  return state.film.id==="snow-beyond-the-hill"&&id==="choice"&&state.team.data.nodes?.choice?.stage==="review";
}
function collectCrews(){
  const entries=new Map();
  function project(group,state,index){
    if(!entries.has(group.id))entries.set(group.id,{group:book.crewProfiles?.[group.id]||group,projects:new Map()});
    const entry=entries.get(group.id);
    if(!entry.projects.has(state))entry.projects.set(state,{state,index,nodes:new Map()});
    return entry.projects.get(state);
  }
  for(const list of editions.values())for(const state of list){
    const {team,draft,production,elections}=state;
    const mine=new Map();
    team.data.groups.forEach((group,index)=>{
      if(group.members.self?.length)mine.set(group.id,project(group,state,index));
    });
    for(const [id,node] of Object.entries(draft)){
      const receipt=crewReceipt(state,id);
      if(receipt)project(receipt.group,state).nodes.set(id,{id,receipt,versions:[]});
      const data=production[id];
      const proposal=elections[id]?.proposal;
      const participants=new Set([node.crewId,node.writerCrewId,proposal?.crewId,...Object.keys(data?.contributors??{})]);
      if(!node.writerCrewId&&node.writer==="self"&&state.film.id==="paper-moon")participants.add(team.data.groups[0].id);
      if(team.data.nodes?.[id]?.crewId)participants.add(team.data.nodes[id].crewId);
      if(earlyExampleNode(state,id))participants.add(team.data.groups[0].id);
      for(const [crewId,part] of mine){
        const versions=[];
        data?.versions.forEach((v,index)=>{
          if(crewForVersion(state,v)===crewId)versions.push({v,index});
        });
        if(!versions.length&&!participants.has(crewId))continue;
        part.nodes.set(id,{id,versions,receipt:part.nodes.get(id)?.receipt,proposal:proposal?.crewId===crewId?proposal:null});
      }
    }
  }
  return [...entries.values()].map(({group,projects})=>{
    const works=[...projects.values()];
    const nodes=works.flatMap(item=>[...item.nodes.values()]);
    return {group,works,nodes,created:group.createdBy==="self",stories:new Set(works.map(item=>item.state.film.id)).size};
  });
}

function crewTotals(nodes){
  const receipts=nodes.map(n=>n.receipt).filter(Boolean);
  const own=receipts.length?receipts.reduce((sum,row)=>sum+row.own,0):null;
  const total=receipts.length&&receipts.every(row=>row.total!=null)?receipts.reduce((sum,row)=>sum+row.total,0):null;
  return {own,total};
}
function crewAmount(value){return value==null?"待统计":money(value);}
function crewMembers(group){
  return Object.entries(group.members).filter(([,roles])=>roles.length).map(([id,roles])=>({
    id,name:group.names?.[id]||teamMembers[id]?.name||id,role:roleNames(roles),
    color:teamMembers[id]?.color||({alex:"#efc07c",david:"#74cacf",bob:"#80abed",lily:"#dca1ff"})[id]||"var(--secondary)"
  })).sort((a,b)=>Number(b.id==="self")-Number(a.id==="self"));
}
function memberAvatar(person){
  return `<span class="hub-avatar" aria-hidden="true" style="--avatar:${person.color}">${htmlText(person.name[0])}</span>`;
}
function crewArt(entry){
  const first=entry.works[0].state;
  return first.film.id===trainId&&first.edition?first.film.assets[first.saved.opening.asset].poster:first.film.cover;
}
function crewCard(entry){
  const {group,works,stories,nodes,created}=entry;
  const people=crewMembers(group);
  const {own,total}=crewTotals(nodes);
  return `<a class="hub-card" href="#studio/crews/${group.id}" data-route data-crew="${group.id}">
    <div class="hub-art"><img src="${htmlText(crewArt(entry))}" alt="">
      <div class="hub-chips"><span>${created?"我创建的":"我加入的"}</span>${icon("right")}</div>
      <h3>${htmlText(group.name)}</h3></div>
    <div class="hub-card-body">
      <div class="hub-line"><div class="hub-faces">${people.slice(0,5).map(memberAvatar).join("")}<span>${people.length} 人</span></div>
        <span>我的岗位 · ${htmlText(roleNames(group.members.self))}</span></div>
      <p>${stories} 个故事　·　${nodes.length} 个节点</p>
      <div class="hub-numbers"><div>作品总收益<b>${crewAmount(total)}</b></div><div>我的收益<b>${crewAmount(own)}</b></div></div>
    </div></a>`;
}

function createCrewDialog(){
  const states=[...editions.values()].flat().filter(({film})=>!isPresale(film)&&projectEditAccess(film).canEdit);
  if(!states.length)return openSheet("创建剧组",`<div class="sf-stack"><p>当前没有符合共创条件的已开盘项目。</p><a class="button primary" ${routeLink("studio-list")}>查看项目门槛</a></div>`);
  openSheet("创建剧组",`<div class="sf-stack"><label>参与制作的故事与版本<select class="sf-input" id="hub-project">
    ${states.map((s,i)=>`<option value="${i}">${htmlText(s.film.title)} · ${editionName(s)}</option>`).join("")}</select></label>
    <p>可从已达标的项目中选择。单人建组时，由你的账户兼任导演、编剧、制作和监制。</p>
    <div class="sf-actions"><button class="button outline" data-start="solo">单人建组</button><button class="button primary" data-start="multi">多人建组</button></div></div>`);
  sheet.querySelectorAll("[data-start]").forEach(b=>b.onclick=()=>{
    const state=states[+sheet.querySelector("#hub-project").value];
    showCrewRoles(state,{create:b.dataset.start,done:()=>navigate(resolveRoute("#studio/crews/"+currentCrew(state.team).id))});
  });
}

function renderCrewHub(root,id){
  root.innerHTML=`<div class="page catalog-page hub-page">${studioSectionTabs(true)}<section id="hub-body"></section></div>`;
  const host=root.querySelector("#hub-body");
  if(!walletIsConnected()){
    host.innerHTML=`<div class="hub-blank">${icon("people")}<h2>我的剧组</h2><p>连接钱包后查看你创建和加入的剧组、参与作品与收益。</p><button class="button primary" id="hub-login">连接钱包</button></div>`;
    host.querySelector("#hub-login").onclick=()=>showWalletConnect();
    return;
  }
  const entries=collectCrews();
  if(id){
    const entry=entries.find(item=>item.group.id===id);
    if(entry)return renderCrewDetail(host,entry);
    host.innerHTML=`${detailBar("crew-list","返回我的剧组","剧组详情")}<p class="sf-note">当前钱包没有这个剧组的记录。</p>`;
    return;
  }
  const filters=[["全部",entries],["我创建的",entries.filter(e=>e.created)],["我加入的",entries.filter(e=>!e.created)]];
  host.innerHTML=`<div class="hub-filters">
    <div role="group" aria-label="按剧组关系筛选">${filters.map(([title,list],i)=>`<button data-kind="${i}" aria-pressed="${i===0}">${title} <small>${list.length}</small></button>`).join("")}</div>
    <button class="button primary" id="hub-create">${icon("plus")}创建剧组</button>
    </div><div class="hub-grid" aria-live="polite"></div>`;
  const buttons=host.querySelectorAll("[data-kind]");
  function filter(i){
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.kind===i)));
    const list=filters[i][1];
    host.querySelector(".hub-grid").innerHTML=list.map(crewCard).join("")||'<p class="sf-note">暂无相关剧组</p>';
  }
  buttons.forEach(b=>b.onclick=()=>filter(+b.dataset.kind));
  host.querySelector("#hub-create").onclick=createCrewDialog;
  filter(0);
}

function crewNode(part,row,workIndex){
  const {state}=part,{id,receipt,proposal,versions}=row;
  const access=projectEditAccess(state.film).canEdit;
  const node=state.saved[id]||state.draft[id];
  const title=(access?state.draft[id]?.title:state.saved[id]?.title)||(access?"未命名节点":"未发布节点");
  const poster=state.film.assets[state.saved[id]?.asset]?.poster||state.film.cover;
  const status=receipt?"已结算":versions.length?branchVersionStatus(state.elections[id]||{},versions.at(-1).index).label:
    proposal?.phase==="voting"?"提案投票中":proposal?.outcome==="winner"?"提案已通过":"制作中";
  const mine=receipt?money(receipt.own):"待统计";
  return `<details class="hub-node" data-crew-node="${id}">
    <summary><img src="${htmlText(poster)}" alt=""><span><b>${htmlText(title)}</b><small>${status}${versions.length?" · "+versions.length+" 个版本":""}</small></span>
    <span class="hub-pay"><small>我的收益</small><b>${mine}</b></span>${icon("right")}</summary>
    <div class="hub-node-body">
      ${detailRows([["作品总收益",crewAmount(receipt?.total)],["我的已结算收益",mine],...(receipt?[["我的分配比例",receipt.percent+"%"]]:[])])}
      ${receipt?.rows?`<details><summary>查看本片分配表</summary>${splitDisplay(receipt.rows,receipt.total)}</details>`:""}
      ${versions.map(({v,index})=>{
        const status=branchVersionStatus(state.elections[id]||{},index);
        const personal=v.sheet?.rows.find(([name])=>name===accountName("self"));
        return `<div class="hub-version"><b>${branchVersionLabel(index)} · ${status.label}</b>
          ${personal?`<p>我的分配比例 ${personal[2]}% · 收益待统计</p>`:'<p>分配尚未确认</p>'}
          ${v.sheet?`<details><summary>${htmlText(v.sheet.name)} · 已确认分配表</summary>${splitDisplay(v.sheet.rows)}</details>`:""}</div>`;
      }).join("")}
      ${access?`<button class="text-button" data-work="${workIndex}" data-open-node="${id}">进入节点制作 ${icon("right")}</button>`:""}
    </div>
  </details>`;
}
function crewWork(part,i){
  const {state}=part,{film}=state,access=projectEditAccess(film);
  const nodes=[...part.nodes.values()],totals=crewTotals(nodes);
  return `<article class="hub-work">
    <div class="hub-story"><img src="${htmlText(film.cover)}" alt=""><div><h3>${htmlText(film.title)}</h3><p>${editionName(state)} · 第 1 集 · ${nodes.length} 个节点</p></div>
      <button class="text-button" data-work="${i}">${access.canEdit?"进入项目":"查看门槛"}${icon("right")}</button></div>
    <div class="hub-summary"><span>作品总收益 <b>${crewAmount(totals.total)}</b></span><span>我的收益 <b>${crewAmount(totals.own)}</b></span></div>
    ${nodes.map(row=>crewNode(part,row,i)).join("")||'<p class="sf-note">暂未参与节点制作</p>'}
  </article>`;
}
function renderCrewDetail(host,entry){
  const {group,works,nodes,stories,created}=entry;
  const members=crewMembers(group);
  const {own,total}=crewTotals(nodes);
  const me=members.find(m=>m.id==="self");
  host.innerHTML=`${detailBar("crew-list","返回我的剧组","剧组详情")}
    <section class="hub-hero"><img src="${htmlText(crewArt(entry))}" alt="">
      <div><span class="hub-label">${created?"我创建的":"我加入的"}</span><h2>${htmlText(group.name)}</h2>
      <p>我的岗位 · ${htmlText(me.role)}</p></div>
      <div class="hub-numbers"><div>作品总收益<b>${crewAmount(total)}</b></div><div>我的收益<b>${crewAmount(own)}</b></div></div>
    </section>
    <div class="hub-columns">
      <section class="hub-team"><h2>剧组成员 <small>${members.length}</small></h2>
        <ul>${members.map(m=>`<li>${memberAvatar(m)}<div><b>${htmlText(m.name)}${m.id==="self"&&m.name!=="我"?"（我）":""}</b>
          ${m.id===group.createdBy?'<span class="hub-label">创建人</span>':""}
          <p>${htmlText(m.role)}</p></div></li>`).join("")}</ul>
      </section>
      <section class="hub-stories"><h2>参与制作 <small>${stories} 个故事 · ${nodes.length} 个节点</small></h2>
        ${works.map(crewWork).join("")}
        <p class="sf-note">收益按已结算作品汇总。暂无整片结算数据的作品标为待统计。</p>
      </section>
    </div>`;
  host.querySelectorAll("[data-work]").forEach(b=>b.onclick=()=>{
    const {state,index}=works[+b.dataset.work];
    const {film,team}=state;
    const canEdit=projectEditAccess(film).canEdit;
    if(canEdit&&index!=null&&index!==team.data.active){
      if(!teamCommit(state,{active:index,grants:{...team.data.grants,self:group.members.self[0]}}))return;
    }
    selectEdition(film,state.edition);
    const node=b.dataset.openNode;
    navigate(resolveRoute(node&&canEdit?productionHash(film,node):routeHash("studio-detail",film)));
  });
}
