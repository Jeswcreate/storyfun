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
  // The wallet owns the directory. Project arrays retain their original order for legacy video owners.
  const crewProfiles={...book.crewProfiles,[group.id]:group};
  if(!writeLocal(modelKey,{...book,crewProfiles})){
    const status=sheet.open&&sheet.querySelector("[role=status]");
    if(status)status.textContent="保存失败，请检查浏览器存储空间";
    else notify("保存失败，请检查浏览器存储空间");
    return false;
  }
  book.crewProfiles=crewProfiles;
  for(const list of editions.values())for(const s of list){
    const groups=s.team.data.groups;
    const i=groups.findIndex(g=>g.id===group.id);
    if(i>=0)groups[i]=group;
  }
  return true;
}

const crewHistory={
  light:{id:"light",name:"光影剧组",createdBy:"self",members:{self:["video"],lead:["lead"],writer:["script"],producer:["video"],reviewer:["review"]}},
  ticket:{id:"ticket",name:"乙剧组",createdBy:"alex",members:{alex:["lead","manager"],self:["script"],david:["video"],bob:["video"],lily:["review"]},
    names:{alex:"Alex",self:"Alice",david:"David",bob:"Bob",lily:"Lily"}}
};
// Fixed sample allocations, not a platform payout schedule. Key by series head and
// episode, since inserting a user's own series can change the edition array index.
// Each row contains the allocation date, source, status and the clip's share in USD.
const clipAllocations={
  "fog-harbor":{
    "0/2/opening":[["12-22","creation","settled",1920],["12-26","fees","pending",452]],
    "0/2/b":[["12-20","fees","settled",728]],
    "0/3/a":[["12-25","creation","pending",1480]],
    "0/3/d":[["12-24","fees","settled",876]]
  },
  "sunday-lost-and-found":{
    "0/2/opening":[["12-26","creation","settled",2240]],
    "0/2/c":[["12-25","fees","pending",644]],
    "0/3/b":[["12-23","creation","pending",1680],["12-21","fees","settled",960]],
    "0/3/d":[["12-24","fees","pending",380]]
  },
  "ftx-verdict":{
    "0/2/opening":[["12-23","creation","settled",3200]],
    "0/3/a":[["12-26","fees","pending",1250]],
    "1/2/b":[["12-25","creation","pending",2100]],
    "1/2/d":[["12-22","fees","settled",840]],
    "2/2/opening":[["12-26","fees","pending",1350]],
    "2/2/c":[["12-24","fees","settled",900]]
  }
};
const incomeSources={creation:"预售创作费",fees:"交易手续费分成"};
const incomeStates={settled:"已结算",pending:"待结算"};
function receiptForClip(group,rows,role,percent,entries,version){
  const lines=entries.map(([date,source,status,total,personal])=>({
    date,source,status,total,amount:personal??roundTo(total*percent/100)
  }));
  const settled=lines.filter(l=>l.status==="settled");
  const sum=items=>roundTo(items.reduce((n,item)=>n+item.amount,0));
  return {group,rows,role,percent,version,lines,
    own:sum(settled),pending:sum(lines.filter(l=>l.status==="pending")),
    total:settled.length&&settled.every(l=>l.total!=null)?settled.reduce((n,l)=>n+l.total,0):null};
}
function crewReceipt(state,id){
  if(state.publication||isPresale(state.film))return null;
  if(state.film.id===trainId&&state.edition===1&&id==="train-choice"){
    return receiptForClip(crewHistory.ticket,exampleShares,"编剧 · Alice",20,[
      ["12-18","fees","settled",12000],["12-26","fees","pending",980]
    ]);
  }
  // Older examples only recorded a personal payment. Never backfill the gross amount.
  const old=!state.edition&&demoNodeIncome[state.film.id]?.[id];
  if(old)return receiptForClip(crewHistory.light,null,"镜头制作",25,[[old.date,old.source,"settled",null,old.amount]]);
  const head=state.head??state.edition;
  const entries=clipAllocations[state.film.id]?.[[head,episodeNo(state),id].join("/")];
  if(!entries)return null;
  // Use the credited original clip even after a later ballot or roster change.
  const group=sampleDirector(state.film,head);
  const version=state.production[id]?.versions?.find(v=>v.initialScene&&v.sheet?.crewId===group?.id);
  const share=version?.sheet.rows.find(([name])=>name===accountName("self"));
  if(!share||!group.members.self)return null;
  return receiptForClip(group,version.sheet.rows,share[1],share[2],entries,version);
}
function crewForVersion(state,v){
  return v.sheet?.crewId||v.crewId||state.team.data.groups[v.owner]?.id;
}
function collectCrews(){
  return memberCrews().map(group=>{
    ensureDraftExample(group);
    return crewLibrary(group);
  });
}
function crewTotals(nodes){
  const receipts=nodes.map(n=>n.receipt).filter(r=>r?.own);
  const own=receipts.length?receipts.reduce((sum,row)=>sum+row.own,0):null;
  const total=receipts.length&&receipts.every(row=>row.total!=null)?receipts.reduce((sum,row)=>sum+row.total,0):null;
  return {own,total};
}
function crewAmount(value){return value==null?"待统计":money(value);}
function crewMembers(group){
  return Object.entries(group.members).map(([id,roles])=>({
    id,name:group.names?.[id]||(id==="self"&&crewActor!=="self"?"原演示账户":teamMembers[id]?.name)||id,role:roleNames(roles)||"待分配岗位",
    color:teamMembers[id]?.color||({alex:"#efc07c",david:"#74cacf",bob:"#80abed",lily:"#dca1ff"})[id]||"var(--secondary)"
  })).sort((a,b)=>Number(b.id===crewActor)-Number(a.id===crewActor));
}
function memberAvatar(person){
  return `<span class="hub-avatar" aria-hidden="true" style="--avatar:${person.color}">${htmlText(person.name[0])}</span>`;
}
function crewArt(entry){
  const src=entry.series.find(r=>r.cover)?.cover||entry.boards[0]?.art||entry.boards[0]?.versions.at(-1)?.clip?.poster;
  return src?`<img src="${htmlText(src)}" alt="">`:'<div class="hub-blank-art" aria-hidden="true">'+icon("film")+'</div>';
}
function crewCard(entry){
  const {group,boards,series,records,created}=entry;
  const people=crewMembers(group);
  const {own,total}=crewTotals(records);
  return `<a class="hub-card" href="#studio/crews/${group.id}" data-route data-crew="${group.id}">
    <div class="hub-art">${crewArt(entry)}
      <div class="hub-chips"><span>${created?"我创建的":"我加入的"}</span>${icon("right")}</div>
      <h3>${htmlText(group.name)}</h3></div>
    <div class="hub-card-body">
      <div class="hub-line"><div class="hub-faces">${people.slice(0,5).map(memberAvatar).join("")}<span>${people.length} 人</span></div>
        <span>我的岗位 · ${htmlText(roleNames(group.members[crewActor])||"待分配")}</span></div>
      <p>${series.length?series.length+" 部剧集 · ":""}${boards.length} 张画布 · ${entry.videoCount?entry.videoCount+" 个视频草稿 · ":""}${records.length?records.length+" 条投稿":"未投稿"}${covered(group.members)?"":'　<span class="accent">岗位待补齐</span>'}</p>
      <div class="hub-numbers"><div>作品总收益<b>${crewAmount(total)}</b></div><div>我的已结算<b>${crewAmount(own)}</b></div></div>
    </div></a>`;
}

function createCrewDialog(onCreated){
  if(!walletIsConnected())return showWalletConnect(()=>createCrewDialog(onCreated));
  openSheet("创建剧组",`<form class="sf-stack" id="new-crew">
    <label>剧组名称<input class="sf-input" maxlength="16" id="group-name" placeholder="给你的剧组起个名字" required autocomplete="off" enterkeyhint="done"></label>
    <p role="status"></p>
    <button type="submit" id="save-group" class="button primary" disabled>创建剧组</button>
  </form>`);
  const form=sheet.querySelector("#new-crew");
  const input=form.querySelector("#group-name");
  const submit=form.querySelector("#save-group");
  input.oninput=()=>{submit.disabled=!input.value.trim();};
  input.focus({preventScroll:true});
  form.onsubmit=e=>{
    e.preventDefault();
    const name=input.value.trim();
    if(!name)return;
    const id="g-"+(globalThis.crypto?.randomUUID?.()??Date.now().toString(36));
    const group={id,name,createdBy:crewActor,members:{[crewActor]:[]}};
    if(!rememberCrew(group))return;
    if(typeof onCreated==="function")onCreated(group);
    else navigate(resolveRoute("#studio/crews/"+id));
  };
}

function crewOwner(group){
  return walletIsConnected()&&group.createdBy===crewActor;
}
function updateRoster(group,changes){
  if(!crewOwner(group))return false;
  return rememberCrew({...group,...changes});
}
function crewVacancies(members){
  return requiredJobs.filter(job=>!Object.values(members).some(jobs=>jobs.includes(job)));
}
function rosterHint(members){
  const vacant=crewVacancies(members);
  return vacant.length?"待补齐 · "+roleNames(vacant):"四个必填岗位已配齐";
}
function crewRosterDialog(group,done=()=>renderPage(activePage,false)){
  if(!crewOwner(group))return;
  const roles=[...requiredJobs,"art","manager"];
  openSheet("分配岗位",`<form class="sf-stack hub-roster" id="edit-roster">
    <label>剧组名称<input class="sf-input" id="group-name" maxlength="16" required value="${htmlText(group.name)}"></label>
    <div class="sf-head"><b>成员与岗位</b><button type="button" class="text-button" id="take-four">${icon("people")}我兼任四岗</button></div>
    <p>同一岗位可以安排多人。岗位未齐也能参与制作，正式提交时需配齐导演、编剧、制作和监制。</p>
    <div class="sf-members">${crewMembers(group).map(m=>`<div>
      <div class="hub-identity">${memberAvatar(m)}<div><b>${htmlText(m.name)}</b><small>${m.id===crewActor?"创建人 · "+accountName(crewActor):htmlText(crewHandle(m.id))}</small></div></div>
      <div class="sf-roles" role="group" aria-label="${htmlText(m.name)}的岗位">${roles.map(job=>`<label><input type="checkbox" data-member="${htmlText(m.id)}" value="${job}" ${group.members[m.id].includes(job)?"checked":""}>${teamRoles[job].label}</label>`).join("")}</div>
    </div>`).join("")}</div>
    <div class="sf-foot"><p role="status"></p><button class="button primary" id="save-roster">保存分工</button></div>
  </form>`);
  sheet.scrollTop=0;
  const form=sheet.querySelector("#edit-roster");
  const status=form.querySelector("[role=status]");
  function read(){
    const members=Object.fromEntries(Object.keys(group.members).map(id=>[id,[]]));
    for(const box of form.querySelectorAll("[data-member]:checked"))members[box.dataset.member].push(box.value);
    status.textContent=rosterHint(members);
    return members;
  }
  form.onchange=read;
  form.querySelector("#take-four").onclick=()=>{
    for(const box of form.querySelectorAll(`[data-member="${crewActor}"]`))if(requiredJobs.includes(box.value))box.checked=true;
    read();
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const name=form.querySelector("#group-name").value.trim();
    if(!name){status.textContent="请填写剧组名称";return;}
    if(!updateRoster(group,{name,members:read()}))return;
    sheet.close();done();
    notify("分工已更新，已确认的作品分账保持不变");
  };
  read();
}
function crewHandle(id){
  return walletAddressPattern.test(id)?id:"@"+id;
}
function inviteMembers(group){
  if(!crewOwner(group))return;
  const invites=[...(group.invites||[])];
  const chosen=new Set();
  openSheet("邀请成员",`<div class="sf-stack hub-roster">
    <label>邀请至 ${htmlText(group.name)}<input class="sf-input" type="search" id="find-member" placeholder="搜索昵称、账号或输入钱包地址" autocapitalize="off" autocomplete="off"></label>
    <p>邀请只在本地演示。成员接受后，即可在剧组详情分配岗位。</p>
    <div class="hub-contacts"></div>
    <div class="sf-foot"><p role="status">请选择成员</p><button class="button primary" id="send-invite" disabled>发送邀请</button></div>
  </div>`);
  sheet.scrollTop=0;
  const search=sheet.querySelector("#find-member"), list=sheet.querySelector(".hub-contacts");
  const send=sheet.querySelector("#send-invite"), status=sheet.querySelector("[role=status]");
  function draw(){
    const q=search.value.trim().toLowerCase().replace(/^@/,"");
    const ids=walletAddressPattern.test(q)?[q===demoWallet.address.toLowerCase()?"self":q]:
      Object.keys(teamMembers).filter(id=>id!=="self"&&(id.includes(q)||teamMembers[id].name.toLowerCase().includes(q)));
    list.innerHTML=ids.map(id=>{
      const person=teamMembers[id]||{name:id.slice(0,6)+"…"+id.slice(-4),color:"var(--accent)"};
      const locked=group.members[id]?"已加入":invites.includes(id)?"待接受":"";
      return `<label class="hub-identity">${memberAvatar(person)}<div><b>${htmlText(person.name)}</b><small>${htmlText(crewHandle(id))}</small></div>
        ${locked?`<small>${locked}</small>`:`<input type="checkbox" value="${id}" ${chosen.has(id)?"checked":""}>`}</label>`;
    }).join("")||"<p>没有匹配的账户，也可以输入完整的 0x 钱包地址。</p>";
  }
  search.oninput=draw;
  list.onchange=e=>{
    const item=e.target;
    if(item.checked)chosen.add(item.value);else chosen.delete(item.value);
    status.textContent=chosen.size?"已选择 "+chosen.size+" 人":"请选择成员";
    send.disabled=!chosen.size;
  };
  send.onclick=()=>{
    if(!chosen.size||!updateRoster(group,{invites:invites.concat([...chosen])}))return;
    history.replaceState({...history.state,library:{crew:group.id,section:"team"}},"");
    renderPage(activePage,false);
    main.querySelector(".hub-pending")?.scrollIntoView({block:"nearest"});
    notify("已创建本地邀请，可模拟成员接受");
  };
  draw();
}
function pendingMembers(group){
  if(!crewOwner(group)||!group.invites?.length)return "";
  return `<div class="hub-pending"><b>待接受邀请 · ${group.invites.length}</b>
    ${group.invites.map(id=>`<div class="sf-head"><div><b>${htmlText(teamMembers[id]?.name||"钱包账户")}</b><small>${htmlText(crewHandle(id))}</small></div>
      <div class="sf-actions"><button class="text-button" data-accept="${htmlText(id)}">模拟接受</button><button class="text-button" data-revoke="${htmlText(id)}">撤销</button></div></div>`).join("")}
  </div>`;
}

function crewCanEnter(state,group){
  if(!group?.members[crewActor]||!projectEditAccess(state.film).canEdit)return false;
  return !isPresale(state.film)||group.id===state.team.data.groups[0].id;
}
// Selecting a crew for an edition records participation, never a payout or a change in authorship.
function activateCrew(state,group,node){
  if(!crewCanEnter(state,group)||node&&!Object.hasOwn(state.draft,node))return false;
  const data=state.team.data,groups=data.groups.slice();
  let active=groups.findIndex(g=>g.id===group.id);
  if(active<0)active=groups.length;
  groups[active]=group;
  const participation={...data.participation};
  if(node)participation[node]=[...new Set([...(participation[node]||[]),group.id])];
  return teamCommit(state,{groups,active,participation,grants:{...data.grants,[crewActor]:group.members[crewActor][0]||null}});
}
function enterCrewWork(group,state,node){
  if(crewCanEnter(state,group)){
    if(!activateCrew(state,group,node))return;
    selectEdition(state.film,state.edition);
    navigate(resolveRoute(node?productionHash(state.film,node):routeHash("studio-detail",state.film)));
  }else if(!projectEditAccess(state.film).canEdit){
    navigate(resolveRoute(routeHash("studio-detail",state.film)));
  }else notify("开盘前仅限已获批的首期剧组参与");
}
function participateDialog(group){
  if(!walletIsConnected()||!group.members[crewActor])return;
  const first=projectFilms.find(f=>crewCanEnter(filmStates.get(f.id),group))||projectFilms[0];
  openSheet("参与叙事",`<div class="sf-stack hub-join">
    <div><h3>${htmlText(group.name)}</h3><p>我的岗位 · ${htmlText(roleNames(group.members[crewActor])||"待分配")}</p></div>
    <label>选择叙事<select class="sf-input" id="hub-project">${projectFilms.map(f=>`<option value="${f.id}" ${f.id===first.id?"selected":""}>${htmlText(f.title)} · $${projectEditAccess(f).symbol}</option>`).join("")}</select></label>
    <div class="sf-stack" id="hub-target"></div>
  </div>`);
  sheet.scrollTop=0;
  const project=sheet.querySelector("#hub-project");
  const target=sheet.querySelector("#hub-target");
  function refresh(){
    const state=filmStates.get(project.value), f=state.film;
    const {early,editMinimum,balance,symbol}=projectEditAccess(f);
    if(early&&!crewCanEnter(state,group)){
      const apply=applicationsOpen(f)&&(group.members[crewActor].includes("lead")||crewOwner(group));
      const plans=(book.plans||[]).filter(p=>p.crewId===group.id&&p.film===f.id&&p.approved);
      target.innerHTML=`<p>${phaseNames[saleFor(f).status]} · ${apply?"申请通过后即可制作首期剧集。":earlyPhase(f)?"由获批剧组制作首期剧集。":"参与申请已结束。"}</p>
        ${plans.map(p=>`<a class="text-button" data-route href="${seriesPath(group.id,p.id)}">查看《${htmlText(p.title)}》 ${icon("right")}</a>`).join("")}
        ${apply?'<button class="button primary" id="crew-apply">申请参与</button>':""}
        <a class="button outline" ${routeLink("watch-detail",f)}>查看叙事详情</a>`;
      target.querySelector("#crew-apply")?.addEventListener("click",()=>{
        navigate(resolveRoute("#watch/"+f.id));
        applicationForm(f,group);
      });
      return;
    }
    if(!crewCanEnter(state,group)){
      target.innerHTML=`<p>当前账户还差 ${tokenNumber(editMinimum-balance)} $${symbol} 达到共创门槛。每位成员需单独达标。</p>
        <a class="button primary" ${storySectionLink(f,"trade/create")}>补齐共创持仓</a>`;
      return;
    }
    target.innerHTML=`${early?"<p>首期剧组已获批</p>":""}
      <label>选择剧集<select class="sf-input" id="hub-edition">${editions.get(f.id).map((s,i)=>`<option value="${i}" ${i===state.edition?"selected":""}>${htmlText(editionName(s))}</option>`).join("")}</select></label>
      <label>参与范围<select class="sf-input" id="hub-node"></select></label>
      ${group.members[crewActor].length?"":"<p>可先浏览画布，编辑前请由创建人分配岗位。</p>"}
      <button class="button primary" id="enter-work"></button>`;
    const edition=target.querySelector("#hub-edition"),node=target.querySelector("#hub-node"),go=target.querySelector("#enter-work");
    const current=()=>editions.get(f.id)[Number(edition.value)];
    node.onchange=()=>{go.textContent=node.value?"参与节点制作":"参与剧集制作";};
    edition.onchange=()=>{
      node.innerHTML='<option value="">整部剧集</option>'+Object.entries(current().draft).map(([id,item])=>
        `<option value="${htmlText(id)}">${storyNodeMeta(id).type} · ${htmlText(item.title||"未命名节点")}</option>`).join("");
      node.onchange();
    };
    go.onclick=()=>enterCrewWork(group,current(),node.value);
    edition.onchange();
  }
  project.onchange=refresh;
  refresh();
}

function renderCrewHub(root,id){
  root.innerHTML=`<div class="page catalog-page hub-page"><section id="hub-body"></section></div>`;
  const host=root.querySelector("#hub-body");
  if(!walletIsConnected()){
    host.innerHTML=`<header class="hub-header"><h1>我的剧组</h1></header>
      <div class="hub-blank">${icon("people")}<p>连接钱包后查看你创建和加入的剧组、参与作品与收益。</p><button class="button primary" id="hub-login">连接钱包</button></div>`;
    host.querySelector("#hub-login").onclick=()=>showWalletConnect();
    return;
  }
  const entries=collectCrews();
  if(ftxSession){
    const order=new Map(ftxCrews.map((g,i)=>[g.id,i]));
    entries.sort((a,b)=>(order.get(a.group.id)??order.size)-(order.get(b.group.id)??order.size));
  }
  if(id){
    const entry=entries.find(item=>item.group.id===id);
    if(entry)return renderCrewDetail(host,entry);
    host.innerHTML=`${detailBar("crew-list","返回我的剧组","剧组详情")}<p class="sf-note">当前钱包没有这个剧组的记录。</p>`;
    return;
  }
  const filters=[["全部",entries],["我创建的",entries.filter(e=>e.created)],["我加入的",entries.filter(e=>!e.created)]];
  host.innerHTML=`<header class="hub-header"><h1>我的剧组</h1>
    <button class="button primary" id="hub-create">${icon("plus")}创建剧组</button>
    </header>
    <div class="catalog-tabs hub-filters" role="group" aria-label="按剧组关系筛选">
      ${filters.map(([title,list],i)=>`<button data-kind="${i}" aria-pressed="${i===0}">${title}<span>${list.length}</span></button>`).join("")}
    </div><div class="hub-grid" aria-live="polite"></div>`;
  const buttons=host.querySelectorAll("[data-kind]");
  function filter(i){
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.kind===i)));
    const list=filters[i][1];
    host.querySelector(".hub-grid").innerHTML=list.map(crewCard).join("")||'<p class="sf-note">暂无相关剧组</p>';
  }
  buttons.forEach(b=>b.onclick=()=>{
    const kind=+b.dataset.kind;
    history.replaceState({...history.state,crewFilter:kind},"");
    filter(kind);
  });
  host.querySelector("#hub-create").onclick=()=>createCrewDialog();
  filter(history.state?.crewFilter||0);
}

function seriesTiles(entry){
  return entry.series.map((row,i)=>{
    const {film,cover,draft,state,lead,plan}=row;
    const parts=draft?.parts.length||(state?chapterList(state).length:null);
    const desc=[film?.title,parts&&parts+" 集"].filter(Boolean).join(" · ");
    const action= draft?`<a class="text-button" data-route href="${seriesPath(entry.group.id,draft.id)}">${draft.status==="draft"&&canWriteSeries(entry.group)?"继续编排":"查看剧集"} ${icon("right")}</a>`:
      !lead?"":plan&&!plan.approved?`<a class="text-button" data-route href="#watch/${film.id}">查看申请 ${icon("right")}</a>`:
      state?`<button type="button" class="text-button" data-studio="${i}">${projectEditAccess(film).canEdit?plan?"首期制作":"剧情分支":"查看门槛"} ${icon("right")}</button>`:
      film?`<a class="text-button" data-route href="#watch/${film.id}">查看剧集 ${icon("right")}</a>`:"";
    return `<article class="crew-series-tile" data-role="${lead?"lead":"guest"}">
      <div class="crew-series-cover">${cover?`<img loading="lazy" alt="" src="${htmlText(cover)}">`:icon("film")}
        <span class="hub-label">${lead?"主创":"参与"}</span></div>
      <div class="crew-series-info"><h3>${htmlText(row.title)}</h3>
        <p>${htmlText(desc||"未关联叙事")}</p>
        <div class="hub-line"><span class="hub-stage">${lead?htmlText(row.status):[...new Set(row.records.map(r=>r.kind))].join(" · ")}</span>${action}</div>
      </div>
      <div class="crew-related">
        <button data-show-boards="${i}">画布 <b>${row.boards.size}</b></button>
        <button data-show-posts="${i}" ${row.records.length?"":"disabled"}>${row.records.length?"投稿 <b>"+row.records.length+"</b>":"未投稿"}</button>
      </div></article>`;
  }).join("");
}
function crewLog(entry,rec,i){
  const {row,kind,status,s,id,receipt,proposal,request,board,v}=rec;
  const access=s&&projectEditAccess(s.film).canEdit;
  const title=proposal?.title||v?.submittedName||v?.videoDraft?.name||v?.clip?.title||board?.name||"";
  const shot=proposal?proposal.sourceTitle||pitchSource(s,proposal):s?.saved[id]?.title;
  const topic=[row.film?.title,s&&"第 "+episodeNo(s)+" 集",shot&&(proposal?"接在「"+shot+"」之后":shot)].filter(Boolean).join(" · ");
  const label=receipt?.pending?(receipt.own?"部分已结算":"待结算"):"已结算";
  const scene=request?.chapters?.map((ch,j)=>ch.scenes.map(n=>`<h4>第 ${j+1} 集 · ${htmlText(n.node.title)}</h4>${splitDisplay(n.sheet.rows)}`).join("")).join("");
  const rows=receipt?.rows||v?.sheet?.rows||request?.sheet?.rows;
  return `<details class="hub-work crew-record">
    <summary><span class="record-main"><small>${kind}</small><b>${htmlText(row.title)}${s&&title!==row.title&&title!==shot?" · "+htmlText(title):""}</b>
      <small>${htmlText(topic)}</small></span>
      <span class="record-status">${htmlText(status)}${receipt?`<small>${label} ${money(receipt.own||receipt.pending)}</small>`:""}</span>${icon("right")}</summary>
    <div class="hub-node-body">
      ${rec.description?`<p>${htmlText(rec.description)}</p>`:""}
      ${receipt?detailRows([["作品已结算",crewAmount(receipt.total)],["我的分配比例",receipt.percent+"%"],
        ...receipt.lines.map(l=>[l.date+" · "+incomeSources[l.source]+" · "+incomeStates[l.status],money(l.amount)])]):""}
      ${scene||rows?`<details><summary>署名与分配</summary>${scene||splitDisplay(rows,receipt?.total)}</details>`:""}
      <div class="sf-actions">
      ${request&&row.boards.size>1?`<button class="text-button" data-sources="${entry.series.indexOf(row)}">来源画布 ${row.boards.size} ${icon("right")}</button>`:board?`<a class="text-button" data-route href="${boardURL(entry.group,board)}">来源画布 ${icon("right")}</a>`:""}
      ${kind==="参与申请"?`<a class="text-button" data-route href="#watch/${row.film.id}">查看申请 ${icon("right")}</a>`:""}
      ${row.draft?`<a class="text-button" data-route href="${seriesPath(entry.group.id,row.draft.id)}">查看剧集 ${icon("right")}</a>`:""}
      ${row.plan?.initial?`<button class="text-button" data-studio="${entry.series.indexOf(row)}">首期制作 ${icon("right")}</button>`:""}
      ${s&&access&&s.draft[id]?`<button class="text-button" data-branch="${i}">查看分支详情 ${icon("right")}</button>`:""}
      </div>
    </div></details>`;
}

function mountCrewLibrary(host,entry){
  const {group,boards,series,records,links}=entry;
  const tabs=host.querySelectorAll("[data-section]");
  const panes=host.querySelectorAll("[data-crew-pane]");
  const bar=host.querySelector(".crew-tabs");
  const filter=host.querySelector(".crew-scope");
  const refresh=(section,index)=>{
    const row=series[index];
    filter.hidden=!row;
    filter.innerHTML=row?`<span>${htmlText(row.title)}</span><button class="text-button">查看全部</button>`:"";
    if(row)filter.querySelector("button").onclick=()=>refresh(section);
    tabs.forEach(b=>b.setAttribute("aria-pressed",b.dataset.section===section));
    panes.forEach(el=>el.hidden=el.dataset.crewPane!==section);
    if(section==="videos")renderDraftShelf(host.querySelector("[data-crew-pane=videos]"),group);
    if(section==="boards"){
      const list=row?boards.filter(b=>row.boards.has(b.id)):boards;
      host.querySelector(".crew-board-items").innerHTML=list.length?`<div class="board-grid">${boardCards(group,list,false,links)}</div>`:
        '<p class="sf-note">还没有画布。新建画布即可开始创作。</p>';
    }
    if(section==="posts"){
      const list=row?row.records:records;
      const root=host.querySelector(".crew-post-items");
      const kinds=[...new Set(list.map(r=>r.kind))];
      const show=kind=>{
        root.querySelector(".crew-log-list").innerHTML=list.filter(r=>!kind||r.kind===kind)
          .map(r=>crewLog(entry,r,records.indexOf(r))).join("")||'<p class="sf-note">暂无投稿。提交参与申请、剧情提案、成片或整剧后会显示在这里。</p>';
        for(const b of root.querySelectorAll("[data-branch]"))b.onclick=()=>{
          const {s,id}=records[b.dataset.branch];enterCrewWork(group,s,id);
        };
        for(const b of root.querySelectorAll("[data-sources]"))b.onclick=()=>openRelated("boards",b.dataset.sources);
        bindStudio(root);
      };
      root.innerHTML=(kinds.length>1?`<div class="sf-tabs crew-kind">${["",...kinds].map(k=>`<button data-kind="${k}" aria-pressed="${!k}">${k||"全部"}</button>`).join("")}</div>`:"")+'<div class="crew-log-list"></div>';
      const buttons=root.querySelectorAll("[data-kind]");
      for(const b of buttons)b.onclick=()=>{
        buttons.forEach(t=>t.setAttribute("aria-pressed",b===t));
        show(b.dataset.kind);
      };
      show("");
    }
    const path="#studio/crews/"+group.id+(["boards","videos"].includes(section)?"/"+section:"");
    history.replaceState({...history.state,library:{crew:group.id,section,key:row?.key}},"",path);
    activePage.hash=path;activePage.crewTab=section;
  };
  function bindStudio(root){
    for(const b of root.querySelectorAll("[data-studio]"))b.onclick=()=>enterCrewWork(group,series[b.dataset.studio].state);
  }
  function openRelated(section,index){
    refresh(section,index);
    if(bar.getBoundingClientRect().top<0)bar.scrollIntoView({block:"start"});
  }
  bindStudio(host);
  for(const b of tabs)b.onclick=()=>refresh(b.dataset.section);
  for(const b of host.querySelectorAll("[data-show-boards],[data-show-posts]"))b.onclick=()=>{
    openRelated(b.hasAttribute("data-show-boards")?"boards":"posts",b.dataset.showBoards??b.dataset.showPosts);
  };
  host.querySelector("#create-board").onclick=()=>newBoardDialog(group);
  host.querySelector("#new-drama")?.addEventListener("click",()=>makeDraft(group));
  const prev=history.state?.library;
  if(prev?.crew===group.id)refresh(prev.section,series.findIndex(r=>r.key===prev.key));
  else refresh(activePage.crewTab||(!series.length&&boards.length?"boards":"series"));
}

function renderCrewDetail(host,entry){
  const {group,boards,series,records,created}=entry;
  const members=crewMembers(group);
  const {own,total}=crewTotals(records);
  host.innerHTML=`${detailBar("crew-list","返回我的剧组","剧组详情")}
    <section class="hub-hero">${crewArt(entry)}
      <div><span class="hub-label">${created?"我创建的":"我加入的"}</span><h1>${htmlText(group.name)}</h1>
      <p>我的岗位 · ${htmlText(roleNames(group.members[crewActor])||"待分配")}</p></div>
      <div class="hub-numbers"><div>作品总收益<b>${crewAmount(total)}</b></div><div>我的已结算<b>${crewAmount(own)}</b></div></div>
    </section>
    <div class="hub-tools">
      ${crewOwner(group)?`<button class="button outline" id="invite-members">${icon("people")}邀请成员</button>
        <button class="button outline" id="assign-jobs">${icon("sliders")}分配岗位</button>`:""}
      <button class="button primary" id="join-work">${icon("plus")}参与叙事</button>
    </div>
    ${!covered(group.members)?`<div class="hub-setup"><p>${rosterHint(group.members)}，可先参与制作。</p>
      ${crewOwner(group)?'<button class="text-button" id="fill-four">我兼任四岗</button>':""}</div>`:""}
    <div class="crew-tabs" role="group" aria-label="剧组工作区">
      ${[["series","我的剧集",series.length],["boards","剧组画布",boards.length],["videos","视频草稿",entry.videoCount],["posts","投稿记录",records.length],["team","剧组成员",members.length]].map(([key,title,count])=>
        `<button data-section="${key}">${title}<small>${count}</small></button>`).join("")}
    </div>
    <div class="crew-scope" hidden></div>
    <section class="crew-dramas" data-crew-pane="series">
      <div class="sf-head"><h2>我的剧集</h2>${canWriteSeries(group)?`<button class="button outline" id="new-drama">${icon("plus")}创建剧集</button>`:""}</div>
      ${series.length?`<div class="crew-library-grid">${seriesTiles(entry)}</div>`:'<p class="sf-note">暂无剧集。可先在剧组画布创作。</p>'}
    </section>
    <section class="crew-boards" data-crew-pane="boards" hidden>
      <div class="sf-head"><h2>剧组画布 <small>仅本组可见</small></h2><button class="button outline" id="create-board">${icon("plus")}新建画布</button></div>
      <div class="crew-board-items"></div>
    </section>
    <section data-crew-pane="videos" class="crew-videos" hidden></section>
    <section data-crew-pane="posts" hidden><div class="crew-post-items"></div></section>
    <section class="hub-team" data-crew-pane="team" hidden>
        <ul>${members.map(m=>`<li>${memberAvatar(m)}<div><b>${htmlText(m.name)}${m.id===crewActor&&m.name!=="我"?"（我）":""}</b>
          ${m.id===group.createdBy?'<span class="hub-label">创建人</span>':""}
          <p>${htmlText(m.role)}</p></div></li>`).join("")}</ul>
        ${pendingMembers(group)}
    </section>`;
  mountCrewLibrary(host,entry);
  host.querySelector("#join-work").onclick=()=>participateDialog(group);
  if(crewOwner(group)){
    host.querySelector("#invite-members").onclick=()=>inviteMembers(group);
    host.querySelector("#assign-jobs").onclick=()=>crewRosterDialog(group);
    const take=host.querySelector("#fill-four");
    if(take)take.onclick=()=>{
      const self=[...new Set([...group.members[crewActor],...requiredJobs])];
      if(updateRoster(group,{members:{...group.members,[crewActor]:self}}))renderPage(activePage,false);
    };
    host.querySelectorAll("[data-accept],[data-revoke]").forEach(button=>button.onclick=()=>{
      const id=button.dataset.accept||button.dataset.revoke;
      if(!group.invites?.includes(id))return;
      const changes={invites:group.invites.filter(value=>value!==id)};
      if(button.dataset.accept)changes.members={...group.members,[id]:[]};
      if(updateRoster(group,changes)){
        renderPage(activePage,false);
        main.querySelector(".hub-pending")?.scrollIntoView({block:"nearest"});
        notify(button.dataset.accept?"成员已加入，可分配岗位":"已撤销邀请");
      }
    });
  }
}
