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
function earlyExampleNode(state,id){
  return state.film.id==="snow-beyond-the-hill"&&id==="choice"&&state.team.data.nodes?.choice?.stage==="review";
}
function collectCrews(){
  const entries=new Map();
  for(const group of Object.values(book.crewProfiles||{}).reverse()){
    if(group.members[crewActor])entries.set(group.id,{group,projects:new Map()});
  }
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
      if(group.members[crewActor]&&state.publication?.crewId!==group.id)mine.set(group.id,project(group,state,index));
    });
    for(const [id,node] of Object.entries(draft)){
      const receipt=crewActor==="self"&&crewReceipt(state,id);
      if(receipt)project(receipt.group,state).nodes.set(id,{id,receipt,versions:[]});
      const data=production[id];
      const proposal=elections[id]?.proposal;
      const participants=new Set([node.crewId,node.writerCrewId,proposal?.crewId,...Object.keys(data?.contributors??{}),...(team.data.participation?.[id]||[])]);
      if(!node.writerCrewId&&node.writer===crewActor&&state.film.id==="paper-moon")participants.add(team.data.groups[0].id);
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
    const posted=book.requests.filter(r=>r.entryId&&r.status==="已上架"&&r.crewId===group.id);
    const stories=new Set([...works.map(item=>item.state.film.id),...posted.map(r=>r.film)]).size;
    return {group,works,nodes,posted,created:group.createdBy===crewActor,stories};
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
  if(entry.posted[0]?.cover)return `<img src="${htmlText(entry.posted[0].cover)}" alt="">`;
  if(!entry.works.length)return '<div class="hub-blank-art" aria-hidden="true">'+icon("film")+'</div>';
  const first=entry.works[0].state;
  const src=first.film.seriesCover||first.film.cover;
  return `<img src="${htmlText(src)}" alt="">`;
}
function crewCard(entry){
  const {group,works,stories,nodes,created}=entry;
  const people=crewMembers(group);
  const {own,total}=crewTotals(nodes);
  return `<a class="hub-card" href="#studio/crews/${group.id}" data-route data-crew="${group.id}">
    <div class="hub-art">${crewArt(entry)}
      <div class="hub-chips"><span>${created?"我创建的":"我加入的"}</span>${icon("right")}</div>
      <h3>${htmlText(group.name)}</h3></div>
    <div class="hub-card-body">
      <div class="hub-line"><div class="hub-faces">${people.slice(0,5).map(memberAvatar).join("")}<span>${people.length} 人</span></div>
        <span>我的岗位 · ${htmlText(roleNames(group.members[crewActor])||"待分配")}</span></div>
      <p>${stories?stories+" 个叙事":"尚未参与制作"}${covered(group.members)?"":'　<span class="accent">岗位待补齐</span>'}</p>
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
  openSheet("参与制作",`<div class="sf-stack hub-join">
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
    if(!crewCanEnter(state,group)){
      target.innerHTML=early?`<p>${phaseNames[saleFor(f).status]} · 仅获批的首期剧组可以在开盘前制作。</p>
        <a class="button outline" ${routeLink("watch-detail",f)}>查看叙事详情</a>`:
        `<p>当前账户还差 ${tokenNumber(editMinimum-balance)} $${symbol} 达到共创门槛。每位成员需单独达标。</p>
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

function crewNode(part,row,workIndex){
  const {state}=part,{id,receipt,proposal,versions}=row;
  const access=projectEditAccess(state.film).canEdit;
  const node=state.saved[id]||state.draft[id];
  const title=(access?state.draft[id]?.title:state.saved[id]?.title)||(access?"未命名节点":"未发布节点");
  const poster=state.film.assets[state.saved[id]?.asset]?.poster||state.film.seriesCover||state.film.cover;
  const paymentStatus=receipt?.pending?(receipt.own?"部分已结算":"待结算"):"已结算";
  const status=receipt?paymentStatus:versions.length?branchVersionStatus(state.elections[id]||{},versions.at(-1).index).label:
    proposal?"提案"+pitchStatus(proposal):"制作中";
  const mine=receipt?money(receipt.own||receipt.pending):"待统计";
  return `<details class="hub-node" data-crew-node="${id}">
    <summary><img src="${htmlText(poster)}" alt=""><span><b>${htmlText(title)}</b><small>${status}${versions.length?" · "+versions.length+" 个版本":""}</small></span>
    <span class="hub-pay"><small>${receipt?.pending&&!receipt.own?"我的待结算":"我的收益"}</small><b>${mine}</b></span>${icon("right")}</summary>
    <div class="hub-node-body">
      ${receipt?`${detailRows([["作品已结算",crewAmount(receipt.total)],["我的已结算",money(receipt.own)],["我的分配比例",receipt.percent+"%"]])}
        ${detailRows(receipt.lines.map(l=>[l.date+" · "+incomeSources[l.source]+" · "+incomeStates[l.status],money(l.amount)]))}
        ${receipt.rows?`<details><summary>查看本片分配表</summary>${splitDisplay(receipt.rows,receipt.total)}</details>`:""}`:
        detailRows([["作品总收益","待统计"],["我的收益","待统计"]])}
      ${versions.map(({v,index})=>{
        if(v===receipt?.version)return "";
        const status=branchVersionStatus(state.elections[id]||{},index);
        const personal=v.sheet?.rows.find(([name])=>name===accountName(crewActor));
        return `<div class="hub-version"><b>${branchVersionLabel(index)} · ${status.label}</b>
          ${personal?`<p>我的分配比例 ${personal[2]}% · 收益待统计</p>`:'<p>分配尚未确认</p>'}
          ${v.sheet?`<details><summary>${htmlText(v.sheet.name)} · 已确认分配表</summary>${splitDisplay(v.sheet.rows)}</details>`:""}</div>`;
      }).join("")}
      ${access?`<button class="text-button" data-work="${workIndex}" data-open-node="${id}">查看分支详情 ${icon("right")}</button>`:""}
    </div>
  </details>`;
}
function crewWork(part,i){
  const {state}=part,{film}=state,access=projectEditAccess(film);
  const nodes=[...part.nodes.values()],totals=crewTotals(nodes);
  return `<article class="hub-work">
    <div class="hub-story"><img src="${htmlText(film.cover)}" alt=""><div><h3>${htmlText(seriesName(state))}</h3><p>${htmlText(film.title)} · 第 ${episodeNo(state)} 集 · ${nodes.length} 个节点</p></div>
      <button class="text-button" data-work="${i}">${access.canEdit?"进入叙事":"查看门槛"}${icon("right")}</button></div>
    <div class="hub-summary"><span>作品总收益 <b>${crewAmount(totals.total)}</b></span><span>我的已结算 <b>${crewAmount(totals.own)}</b></span></div>
    ${nodes.map(row=>crewNode(part,row,i)).join("")||'<p class="sf-note">暂未参与节点制作</p>'}
  </article>`;
}
function renderCrewDetail(host,entry){
  const {group,works,nodes,posted,created}=entry;
  const members=crewMembers(group);
  const {own,total}=crewTotals(nodes);
  host.innerHTML=`${detailBar("crew-list","返回我的剧组","剧组详情")}
    <section class="hub-hero">${crewArt(entry)}
      <div><span class="hub-label">${created?"我创建的":"我加入的"}</span><h1>${htmlText(group.name)}</h1>
      <p>我的岗位 · ${htmlText(roleNames(group.members[crewActor])||"待分配")}</p></div>
      <div class="hub-numbers"><div>作品总收益<b>${crewAmount(total)}</b></div><div>我的已结算<b>${crewAmount(own)}</b></div></div>
    </section>
    <div class="hub-tools">
      ${crewOwner(group)?`<button class="button outline" id="invite-members">${icon("people")}邀请成员</button>
        <button class="button outline" id="assign-jobs">${icon("sliders")}分配岗位</button>`:""}
      <button class="button primary" id="join-work">${icon("plus")}参与制作</button>
    </div>
    ${!covered(group.members)?`<div class="hub-setup"><p>${rosterHint(group.members)}，可先参与制作。</p>
      ${crewOwner(group)?'<button class="text-button" id="fill-four">我兼任四岗</button>':""}</div>`:""}
    <section class="crew-dramas"></section>
    <section class="crew-boards" aria-label="剧组画布"></section>
    <div class="hub-columns">
      <section class="hub-team"><h2>剧组成员 <small>${members.length}</small></h2>
        <ul>${members.map(m=>`<li>${memberAvatar(m)}<div><b>${htmlText(m.name)}${m.id===crewActor&&m.name!=="我"?"（我）":""}</b>
          ${m.id===group.createdBy?'<span class="hub-label">创建人</span>':""}
          <p>${htmlText(m.role)}</p></div></li>`).join("")}</ul>
        ${pendingMembers(group)}
      </section>
      <section class="hub-stories"><h2>参与制作</h2>
        ${posted.map((r,i)=>`<article class="hub-work">
          <div class="hub-story"><img src="${htmlText(r.cover)}" alt=""><div><h3>${htmlText(r.title)}</h3><p>${htmlText(filmStates.get(r.film).film.title)}</p></div>
            <button class="text-button" data-posted="${i}">查看剧集${icon("right")}</button></div>
          <details><summary>署名与分配 · 收益待统计</summary>${r.chapters?r.chapters.map((ch,i)=>ch.scenes.map(s=>`<h4>第 ${i+1} 集 · ${htmlText(s.node.title)}</h4>${splitDisplay(s.sheet.rows)}`).join("")).join(""):splitDisplay(r.sheet.rows)}</details></article>`).join("")}
        ${works.length||posted.length?works.map(crewWork).join(""):
          `<div class="hub-blank hub-no-work">${icon("film")}<h3>尚未参与制作</h3><p>点击「参与制作」，选择剧集或具体节点。</p></div>`}
      </section>
    </div>`;
  mountCrewSeries(host.querySelector(".crew-dramas"),group);
  mountBoards(host.querySelector(".crew-boards"),group);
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
  host.querySelectorAll("[data-posted]").forEach(b=>b.onclick=()=>{
    const r=posted[b.dataset.posted];
    navigate(routes.get("#watch/"+r.film));
    locateSeries(r.entryId);
  });
  host.querySelectorAll("[data-work]").forEach(b=>b.onclick=()=>{
    enterCrewWork(group,works[+b.dataset.work].state,b.dataset.openNode);
  });
}
