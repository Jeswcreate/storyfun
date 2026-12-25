"use strict";
const requiredJobs=["lead","script","video","review"];
const roleNames=roles=>roles.map(key=>teamRoles[key].label).join("、");
const currentCrew=team=>team.data.groups[team.data.active];
const accountName=id=>id==="self"?"我 · 0x53F0…C4F1":teamMembers[id]?.name||id;
const covered=members=>requiredJobs.every(job=>Object.values(members).some(roles=>roles.includes(job)));
function initializeCrew(film,team){
  if(team.data.groups)return;
  const mine=team.data.grants.self;
  const members={lead:["lead"],producer:["video"],reviewer:["review"],writer:["script"],artist:["art"]};
  if(mine&&teamRoles[mine])members.self=[mine];
  if(saleFor(film)?.approved)members.self=requiredJobs.slice();
  const name=saleFor(film)?.approved?"首期剧组":film.id==="snow-beyond-the-hill"?"雪线剧组":"星野剧组";
  team.data.groups=[{name,members}];
  team.data.active=0;
}
function crewDirectory(state){
  const group=currentCrew(state.team);
  return `<h3>${htmlText(group.name)}</h3><div class="sf-stack">${detailRows(Object.entries(group.members).map(([id,roles])=>[group.names?.[id]||accountName(id),roleNames(roles)]))}</div>`;
}
function showCrewRoles(state,{reason="",allowed=[],create="",done=()=>renderPage(activePage)}={}){
  if(!projectEditAccess(state.film).canEdit)return;
  const {team}=state, groups=structuredClone(team.data.groups);
  let active=team.data.active;
  const reusable=isPresale(state.film)?[]:collectCrews()
    .filter(entry=>entry.created&&!groups.some(g=>g.id===entry.group.id))
    .map(entry=>entry.group);
  function addGroup(solo){
    active=groups.length;
    groups.push({
      id:crewKey(state,active),createdBy:"self",
      name:solo?"我的单人剧组":"新剧组 "+(active+1),
      members:solo?{self:[...requiredJobs]}:{self:["lead"],writer:["script"],producer:["video"],reviewer:["review"]}
    });
    draw();
  }
  function draw(){
    const group=groups[active],member=group.members.self;
    const early=isPresale(state.film);
    openSheet("我的剧组",`<div class="sf-stack">
      <div class="sf-tabs">${groups.map((g,i)=>`<button data-group="${i}" aria-pressed="${i===active}">${htmlText(g.name)}</button>`).join("")}</div>
      ${early?"<p>预售期间仅获批的首期剧组可以制作。</p>":`<div class="sf-actions"><button id="solo" class="button outline">单人建组</button><button id="multi" class="button outline">新建多人剧组</button></div>`}
      ${reusable.length?`<label>使用其他项目中的剧组<select class="sf-input" id="reuse-crew"><option value="">选择已有剧组</option>${reusable.map((g,i)=>`<option value="${i}">${htmlText(g.name)}</option>`).join("")}</select></label>`:""}
      <label>剧组名称<input class="sf-input" maxlength="16" id="group-name" value="${htmlText(group.name)}"></label>
      <p>${htmlText(reason)} 导演、编剧、制作、监制必须绑定账户，可兼岗或同岗多人。</p>
      <div class="sf-members">${[...new Set([...Object.keys(group.members),...baseCrewAccounts])].map(id=>`<div><strong>${htmlText(group.names?.[id]||accountName(id))}</strong><div class="sf-roles">${Object.entries(teamRoles).map(([job,r])=>`<label><input type="checkbox" data-member="${id}" value="${job}" ${group.members[id]?.includes(job)?"checked":""}>${r.label}</label>`).join("")}</div></div>`).join("")}</div>
      <div class="sf-foot"><p role="status" id="crew-message"></p><button class="button primary" id="save-group">${member?"使用此剧组":"加入并保存分工"}</button></div></div>`);
    const reuse=sheet.querySelector("#reuse-crew");
    if(reuse)reuse.onchange=()=>{
      if(reuse.value==="")return;
      const existing=reusable[+reuse.value];
      active=groups.findIndex(g=>g.id===existing.id);
      if(active<0)active=groups.push(structuredClone(existing))-1;
      draw();
    };
    sheet.querySelector("#group-name").oninput=e=>group.name=e.target.value;
    sheet.querySelectorAll("[data-member]").forEach(b=>b.onchange=()=>{
      const id=b.dataset.member;
      const values=Array.from(sheet.querySelectorAll(`[data-member="${id}"]:checked`),x=>x.value);
      if(values.length)group.members[id]=values;else delete group.members[id];
    });
    sheet.querySelectorAll("[data-group]").forEach(b=>b.onclick=()=>{active=+b.dataset.group;draw();});
    sheet.querySelectorAll(".sf-tabs button").forEach(b=>b.type="button");
    if(!early){
      sheet.querySelector("#solo").onclick=()=>addGroup(true);
      sheet.querySelector("#multi").onclick=()=>addGroup(false);
    }
    sheet.querySelector("#save-group").onclick=()=>{
      const roles=group.members.self||[];
      let err=!group.name.trim()?"请填写剧组名称":!roles.length?"请为自己的账户选择岗位":allowed.length&&!roles.some(r=>allowed.includes(r))?"此操作需要 "+roleNames(allowed):"";
      if(!err&&!covered(group.members))err="请补齐导演、编剧、制作和监制";
      if(err){sheet.querySelector("#crew-message").textContent=err;return;}
      const savedGroups=team.data.groups.slice();
      if(active>=savedGroups.length)active=savedGroups.length;
      if(!group.id||(active===savedGroups.length&&!reusable.some(item=>item.id===group.id)))group.id=crewKey(state,active);
      group.name=group.name.trim();
      savedGroups[active]=group;
      if(!teamCommit(state,{active,groups:savedGroups,grants:{...team.data.grants,self:roles[0]}}))return;
      rememberCrew(group);
      sheet.close();done();
    };
  }
  if(create&&!isPresale(state.film))addGroup(create==="solo");else draw();
}
const exampleShares=[
  ["Alex","导演、制片人",30],["Alice","编剧 · 甲剧组",20],["David","制作",25],["Bob","制作",15],["Lily","监制",10]
];
function splitDisplay(rows,amount){
  return detailRows(rows.map(([name,role,pct])=>[name+" · "+role,pct+"%"+(amount?" · "+money(amount*pct/100):"")]));
}
function publishedSplits(state,work=false,nodeId){
  const train=state.film.id===trainId;
  const versions=Object.entries(state.elections).flatMap(([id,e])=>{
    const ver=state.production[id]?.versions[e.current?.version];
    return ver?.sheet?[`<h3>${htmlText(state.saved[id].title)} · ${htmlText(ver.sheet.name)}</h3>${splitDisplay(ver.sheet.rows)}`]:[];
  });
  const film=state.film;
  openSheet(work?"作品与分账":"本集署名与分配表",`<div class="sf-stack">
    <h3>${htmlText(film.title)} · ${editionName(state)} · 第 1 集</h3>
    <p>每部节点片按公开比例单独结算。已提交的分配表不会随人员变动而改变。</p>
    ${versions.join("")}
    ${Object.keys(state.saved).filter(id=>state.saved[id].asset&&!(state.edition===1&&id==="train-choice")&&!state.production[id]?.versions[state.elections[id]?.current?.version]?.sheet).map(id=>`<details><summary>${htmlText(state.saved[id].title)} · 创作名单</summary>${splitDisplay([["林一","导演",30],["许宁","编剧",20],["陈遇","制作",40],["周岚","监制",10]])}</details>`).join("")}
    ${train&&state.edition===1?`<details open><summary>检票员版 ·《车窗倒影》· 乙剧组</summary><p>分账示例 · 新片收入 $12,000，含跨组编剧 Alice。</p>${splitDisplay(exampleShares,12000)}</details>`:""}
    ${work?`<a class="button outline" href="#wallet" data-route>查看我的收入</a>`:""}
  </div>`);
}
function submissionNote(early){
  return early?"首期制作免提交费、保证金和锁仓投票，完整版本仍需平台审核。":"提交费永久销毁，保证金另行质押。由当前账户支付，金额待定，本次不扣币。同稿退修不重复收费，正常结束原额退还保证金，仅确认恶意才没收。";
}
function splitEditor(state,id,index,done){
  const {team,film}=state, data=state.production[id], v=data?.versions[index], g=currentCrew(team);
  if(!v||!projectEditAccess(film).canEdit)return;
  if(!state.draft[id]?.title.trim())return notify("请先命名节点并保存");
  if(!covered(g.members))return showCrewRoles(state,{reason:"请补齐四个必填岗位。",done:()=>splitEditor(state,id,index,done)});
  if(!activeCrewRole(state))return showCrewRoles(state,{done:()=>splitEditor(state,id,index,done)});
  if(v.owner!=null&&v.owner!==team.data.active)return notify("请切回生成这部作品的剧组");
  v.owner=team.data.active;
  v.crewId=g.id;
  const rows=v.split??=Object.entries(g.members).map(([key,jobs])=>({key,name:accountName(key),role:roleNames(jobs),pct:Object.keys(g.members).length===1?100:0,floor:0,ok:false}));
  const save=()=>writeLocal(state.storage.production,state.production);
  function draw(){
    openSheet("确认作品分配",`<div class="sf-stack"><h3>${htmlText(g.name)} · ${htmlText(state.draft[id].title)}</h3>
      <p>${teamPermission(film,team,"lead")?"由导演登记":"模拟导演登记"}，逐个账户确认。兼岗只列一次，已确认的比例只能提高。其他成员可在本地代入演示。</p>
      ${rows.map((r,i)=>`<div class="sf-split"><div><b>${htmlText(r.name)}</b><p>${htmlText(r.role)}</p></div>
        <label><input type="number" class="sf-input" data-share="${i}" aria-label="${htmlText(r.name)}的比例" inputmode="decimal" min="${r.floor}" max="100" step="0.01" value="${r.pct}"> %</label>
        <button class="text-button" data-confirm="${i}" ${r.ok?"disabled":""}>${r.ok?"已确认":r.key==="self"?"确认":"模拟确认"}</button></div>`).join("")}
      ${rows.some(r=>r.key==="alice")?"":'<button class="text-button" id="author">＋ 采用甲剧组剧本，加入原编剧 Alice</button>'}
      <label><input type="checkbox" id="rights" ${v.rights?"checked":""}> 已核实署名及素材许可</label>
      <p>${submissionNote(isPresale(film))}</p>
      <div class="sf-foot"><p id="split-total" role="status"></p><button class="button primary" id="to-review">固定分配表并送监制验收</button></div></div>`);
    const inputs=[...sheet.querySelectorAll("[data-share]")],send=sheet.querySelector("#to-review");
    function sync(){
      const total=roundTo(rows.reduce((n,r)=>n+r.pct,0));
      const valid=inputs.every((input,i)=>input.validity.valid&&input.value!==""&&input.valueAsNumber>=rows[i].floor);
      sheet.querySelector("#split-total").textContent=valid?`已分配 ${total}% · ${total>100?"超过 100%":"剩余 "+roundTo(100-total)+"%"}`:"请检查比例，不能低于已确认份额";
      send.disabled=!valid||total!==100||!rows.every(r=>r.ok)||!v.rights;
      return valid&&total<=100;
    }
    inputs.forEach((input,i)=>input.oninput=()=>{
      const r=rows[i];r.ok=false;
      sheet.querySelector(`[data-confirm="${i}"]`).disabled=false;
      sheet.querySelector(`[data-confirm="${i}"]`).textContent="确认";
      if(input.validity.valid&&input.value!==""&&input.valueAsNumber>=r.floor)r.pct=input.valueAsNumber;
      sync();save();
    });
    sheet.querySelectorAll("[data-confirm]").forEach((b,i)=>b.onclick=()=>{
      if(!sync())return;
      rows[i].floor=rows[i].pct;rows[i].ok=true;inputs[i].min=rows[i].pct;b.disabled=true;b.textContent="已确认";sync();save();
    });
    const author=sheet.querySelector("#author");
    if(author)author.onclick=()=>{rows.push({name:"Alice",key:"alice",role:"原编剧 · 甲剧组",pct:0,floor:0,ok:false});save();draw();};
    sheet.querySelector("#rights").onchange=e=>{v.rights=e.target.checked;sync();save();};
    sync();
    send.onclick=()=>{
      if(!sync()||send.disabled||!referenceAllowed(film,id,data,v))return;
      v.sheet={name:g.name,crewId:g.id,rows:rows.map(r=>[r.name,r.role,r.pct])};
      saveDraft(state);save();
      if(nominateBranchVersion(state,id,index)){sheet.close();done();notify("分配表已固定，等待监制验收");}
    };
  }
  draw();
}

// An approved first crew can submit the prebuilt complete edition, independently of open-market ballots.
function firstEditionReview(state){
  const film=state.film,sale=saleFor(film),g=currentCrew(state.team);
  if(!sale?.approved||sale.status!=="presale"||!projectEditAccess(film).canEdit)return;
  const rows=Object.values(film.story).map(node=>[node.title,"成片齐备 · 已验收"]);
  const done=sale.complete;
  openSheet("首期完整版本 · 平台审核",`<div class="sf-stack">
    <h3>《${htmlText(film.title)}》· 首版样例</h3>
    <p>使用预设的完整送审样例，包含已确认的署名、分配表与授权。画布中的个人草稿不随样例提交。</p>
    ${detailRows(rows)}
    <details><summary>查看各片分配表</summary>${rows.map(([title])=>`<h4>${htmlText(title)}</h4>${splitDisplay([["林一","导演",30],["许宁","编剧",20],["陈遇","制作",40],["周岚","监制",10]])}`).join("")}</details>
    <p>${submissionNote(true)}</p>
    ${done?'<b>已通过平台审核并上架，等待开盘核验</b>':'<button class="button primary" id="send-initial">提交完整版本</button>'}
    <a class="text-button" ${storySectionLink(film,"trade")}>查看预售及开盘条件 ${icon("right")}</a>
  </div>`);
  if(done)return;
  const send=sheet.querySelector("#send-initial");
  send.onclick=()=>{
    if(!covered(g.members)||!activeCrewRole(state))return showCrewRoles(state,{reason:"请在首期剧组中补齐必填岗位",done:()=>firstEditionReview(state)});
    send.textContent="模拟平台独立审核通过并上架";
    send.onclick=()=>{
      book.sales[film.id]={...sale,complete:true};
      persistModel();renderPage(activePage,false);
      notify("完整版本已通过审核，开盘仍需票房达标");
    };
  };
}
