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
  const name=saleFor(film)?.approved?(saleFor(film).sampleCrew||"首期剧组"):film.id==="snow-beyond-the-hill"?"雪线剧组":"星野剧组";
  team.data.groups=[{name,members}];
  team.data.active=0;
}
function crewDirectory(state){
  const group=currentCrew(state.team);
  return `<h3>${htmlText(group.name)}</h3><div class="sf-stack">${detailRows(Object.entries(group.members).map(([id,roles])=>[group.names?.[id]||accountName(id),roleNames(roles)||"待分配岗位"]))}</div>`;
}
function showMissingJobs(group){
  openSheet("提交前请补齐岗位",`<div class="sf-stack">
    <h3>${htmlText(group.name)}</h3><p>${rosterHint(group.members)}。可先保存草稿，继续参与制作。</p>
    <p>${crewOwner(group)?"你可以兼任四个岗位，也可以邀请其他成员分工。":"请联系剧组创建人安排分工。"}</p>
    <a class="button primary" href="#studio/crews/${group.id}" data-route>${crewOwner(group)?"管理剧组":"查看剧组"}</a></div>`);
}
function showCrewRoles(state,{reason="",allowed=[],done=()=>renderPage(activePage),applicant,node,preferred}={}){
  if(!projectEditAccess(state.film).canEdit)return;
  const early=isPresale(state.film);
  const groups=memberCrews().filter(g=>crewCanEnter(state,g));
  const current=preferred||applicant?.id||currentCrew(state.team).id;
  const permits=g=>!allowed.length||g.members[crewActor].some(job=>allowed.includes(job));
  const selected=groups.find(g=>g.id===current&&permits(g))||groups.find(permits);
  const target=node??(activePage.view==="branch-detail"&&filmStates.get(activePage.film.id)===state?activePage.node:undefined);
  openSheet("选择剧组",`<div class="sf-stack hub-join">
    <div><h3>${htmlText(state.film.title)} · ${applicant?"提交剧集":editionName(state)}</h3>
      <p>${early?"开盘前仅获批的首期剧组可以制作。":htmlText(reason)||"选择本次参与制作的剧组。可随时切换，原作品归属和分账不变。"}</p></div>
    <div class="hub-options">${groups.map(g=>`<label class="hub-identity">
      <input type="radio" name="crew" value="${g.id}" ${g===selected?"checked":""} ${permits(g)?"":"disabled"}>
      <div><b>${htmlText(g.name)}</b><small>${g.createdBy===crewActor?"我创建的":"我加入的"} · ${htmlText(roleNames(g.members[crewActor])||"待分配岗位")}</small>
      ${permits(g)?"":`<small>需要${allowed.map(job=>teamRoles[job].label).join("或")}岗位</small>`}</div>
      <a class="text-button" data-route href="#studio/crews/${g.id}">${crewOwner(g)?"管理":"详情"}</a></label>`).join("")||"<p>暂无可用剧组</p>"}</div>
    ${selected?"":'<p>暂无符合岗位要求的剧组。请联系创建人分配岗位，或管理自己的剧组。</p>'}
    <div class="sf-foot"><a class="text-button" ${routeLink("crew-list")}>我的剧组</a>
      ${early?"":'<button class="text-button" id="make-crew">创建剧组</button>'}
      <button class="button primary" id="use-crew" ${selected?"":"disabled"}>使用此剧组</button></div>
  </div>`);
  sheet.scrollTop=0;
  const make=sheet.querySelector("#make-crew");
  if(make)make.onclick=()=>createCrewDialog(group=>{
    showCrewRoles(state,{reason,allowed,done,applicant,node,preferred:group.id});
    notify("剧组已创建");
  });
  sheet.querySelector("#use-crew").onclick=()=>{
    const group=groups.find(g=>g.id===sheet.querySelector('[name="crew"]:checked')?.value);
    if(!group||!permits(group)||!crewCanEnter(state,group))return;
    if(!applicant&&!activateCrew(state,group,target))return;
    sheet.close();
    done(group);
  };
}
const exampleShares=[
  ["Alex","导演、制片人",30],["Alice","编剧 · 甲剧组",20],["David","制作",25],["Bob","制作",15],["Lily","监制",10]
];
function splitDisplay(rows,amount){
  return detailRows(rows.map(([name,role,pct])=>[name+" · "+role,pct+"%"+(amount?" · "+money(amount*pct/100):"")]));
}
function publishedSplits(state,work=false,nodeId){
  const train=state.film.id===trainId;
  const available=work?[]:seriesList(state.film).filter(item=>!item.film.preproduction).flatMap(chapterList);
  const versions=Object.entries(state.elections||{}).flatMap(([id,e])=>{
    const ver=state.production[id]?.versions[e.current?.version];
    if((state.compiled||ver?.ftxSample)&&ver?.sheet)return [`<details><summary>${htmlText(state.saved[id].title)} · ${htmlText(ver.sheet.name)}</summary>${splitDisplay(ver.sheet.rows)}</details>`];
    return ver?.sheet?[`<h3>${htmlText(state.saved[id].title)} · ${htmlText(ver.sheet.name)}</h3>${splitDisplay(ver.sheet.rows)}`]:[];
  });
  const film=state.film;
  openSheet(work?"作品与分账":"署名与分配",`<div class="sf-stack">
    ${available.length>1 ? `<div class="sf-tabs" aria-label="选择署名剧集">${available.map(item=>`<button data-credit-edition="${item.edition}" aria-pressed="${state.edition===item.edition}">${htmlText(seriesName(item))}${chapterList(item).length>1?" · "+episodeNo(item):""}</button>`).join("")}</div>` : ""}
    <h3>${htmlText(seriesName(state))} · 第 ${episodeNo(state)} 集</h3>
    ${versions.join("")}
    ${Object.keys(state.saved).filter(id=>state.saved[id].asset&&!(train&&state.edition===1&&id==="train-choice")&&!state.production[id]?.versions[state.elections[id]?.current?.version]?.sheet).map(id=>`<details><summary>${htmlText(state.saved[id].title)} · 创作名单</summary>${splitDisplay([["林一","导演",30],["许宁","编剧",20],["陈遇","制作",40],["周岚","监制",10]])}</details>`).join("")}
    ${train&&state.edition===1?`<details open><summary>${htmlText(editionName(state))} ·《${htmlText(state.saved["train-choice"].title)}》· 乙剧组</summary><p>分账示例 · 新片收入 $12,000，含跨组编剧 Alice。</p>${splitDisplay(exampleShares,12000)}</details>`:""}
    ${work?`<a class="button outline" href="#wallet/revenue" data-route>查看我的收入</a>`:""}
  </div>`);
  for (const button of sheet.querySelectorAll("[data-credit-edition]")) {
    button.onclick = () => {
      publishedSplits(available.find(item=>item.edition===Number(button.dataset.creditEdition)));
      sheet.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    };
  }
}
function submissionNote(early){
  return early?"首期制作免提交费、保证金和锁仓投票，完整剧集仍需平台审核。":"提交费永久销毁，保证金另行质押。由当前账户支付，金额待定，本次不扣币。同稿退修不重复收费，正常结束原额退还保证金，仅确认恶意才没收。";
}
function splitEditor(state,id,g,board,v,refresh,series){
  const {film}=state;
  const canSend=()=>boardMember(g.id)?.members[crewActor].includes("lead")&&covered(g.members)&&
    v.videoDraft&&v.stage==="accepted"&&board.versions.includes(v)&&(series?maySendDrama(series.draft,g)&&!v.reference:crewCanEnter(state,g)&&validTarget(state,id,board,v));
  if(!canSend())return;
  const save=()=>storeBoard(g,board);
  const members=Object.entries(g.members).filter(([,jobs])=>jobs.length);
  // Confirmations belong to the account, even if the roster changes mid-draft.
  const rows=v.split??=[];
  for(const [key,jobs] of members){
    if(rows.some(row=>row.key===key))continue;
    const pct=members.length===1&&rows.length===0?100:0;
    rows.push({key,name:g.names?.[key]||accountName(key),role:roleNames(jobs),pct,floor:0,ok:false});
  }
  function draw(){
    openSheet("确认作品分配",`<div class="sf-stack"><h3>${htmlText(g.name)} → ${series?htmlText(series.title):htmlText(editionName(state))+" · "+htmlText(state.draft[id].title)}</h3>
      ${series?"":sharedDraftNote(g,new Set([board.id+":"+board.versions.indexOf(v)]))}
      <p>由导演登记，逐个账户确认。兼岗只列一次，已确认的比例只能提高。其他成员可在本地代入演示。</p>
      ${rows.map((r,i)=>`<div class="sf-split"><div><b>${htmlText(r.name)}</b><p>${htmlText(r.role)}</p></div>
        <label><input type="number" class="sf-input" data-share="${i}" aria-label="${htmlText(r.name)}的比例" inputmode="decimal" min="${r.floor}" max="100" step="0.01" value="${r.pct}"> %</label>
        <button class="text-button" data-confirm="${i}" ${r.ok?"disabled":""}>${r.ok?"已确认":r.key===crewActor?"确认":"模拟确认"}</button></div>`).join("")}
      ${rows.some(r=>r.key==="alice")?"":'<button class="text-button" id="author">＋ 采用甲剧组剧本，加入原编剧 Alice</button>'}
      <label><input type="checkbox" id="rights" ${v.rights?"checked":""}> 已核实署名及素材许可</label>
      ${series?"":`<p>${submissionNote(isPresale(film))}</p>`}
      <div class="sf-foot"><p id="split-total" role="status"></p><button class="button primary" id="to-review">${series?"确认本片分配":"确认投稿 · 送平台审核"}</button></div></div>`);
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
      sheet.querySelector(`[data-confirm="${i}"]`).textContent=r.key===crewActor?"确认":"模拟确认";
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
      if(!sync()||send.disabled||!canSend())return;
      if(!series&&!activateCrew(state,g,id))return;
      v.sheet={name:g.name,crewId:g.id,rows:rows.map(r=>[r.name,r.role,r.pct])};
      if(series)return series.publish();
      v.target={filmId:film.id,edition:state.edition,node:id};
      v.cutId="cut-"+crypto.randomUUID();
      v.stage="platform";v.submittedName=v.videoDraft.name;
      if(!save()){
        v.stage="accepted";
        delete v.submittedName;delete v.target;delete v.sheet;
        return notify("未保存投稿，请检查浏览器存储空间");
      }
      sheet.close();
      refresh();
      notify("导演已投稿，等待平台独立审核");
    };
  }
  draw();
}

// An approved first crew can submit the prebuilt complete edition, independently of open-market ballots.
function firstEditionReview(state){
  const film=state.film,sale=saleFor(film),g=currentCrew(state.team);
  if(!sale?.approved||!earlyPhase(film)||!crewCanEnter(state,g))return;
  const rows=Object.values(film.story).map(node=>[node.title,"成片齐备 · 已验收"]);
  const done=sampleApproved(film);
  openSheet("首期完整剧集 · 平台审核",`<div class="sf-stack">
    <h3>《${htmlText(editionName(state))}》· 首期样例</h3>
    <p>使用预设的完整送审样例，包含已确认的署名、分配表与授权。画布中的个人草稿不随样例提交。</p>
    ${detailRows(rows)}
    <details><summary>查看各片分配表</summary>${rows.map(([title])=>`<h4>${htmlText(title)}</h4>${splitDisplay([["林一","导演",30],["许宁","编剧",20],["陈遇","制作",40],["周岚","监制",10]])}`).join("")}</details>
    <p>${submissionNote(true)}</p>
    ${done?'<b>已通过平台审核并上架，等待开盘核验</b>':sale.sampleReview?
      '<b>整剧已提交，平台审核中</b><button class="button primary" id="approve-initial">模拟平台审核通过并上架</button>':
      '<button class="button primary" id="send-initial">提交完整剧集</button>'}
    <a class="text-button" ${storySectionLink(film,"trade")}>查看预售及开盘条件 ${icon("right")}</a>
  </div>`);
  if(done)return;
  const save=changes=>{
    const current=saleFor(film);
    if(!earlyPhase(film)||!crewCanEnter(state,g)||sampleApproved(film))return false;
    return saveBookFields({sales:{...book.sales,[film.id]:{...current,...changes}}});
  };
  if(sale.sampleReview){
    sheet.querySelector("#approve-initial").onclick=()=>{
      if(!saleFor(film).sampleReview||!save({sampleReview:false,sampleComplete:true,complete:true}))return;
      renderPage(activePage,false);
      notify("整剧已审核上架，等待开盘核验");
    };
    return;
  }
  sheet.querySelector("#send-initial").onclick=()=>{
    if(!g.members[crewActor]?.includes("lead")||!crewCanEnter(state,g))return notify("仅获批剧组的导演可以提交完整剧集");
    if(!covered(g.members))return showCrewRoles(state,{reason:"请在首期剧组中补齐必填岗位",done:()=>firstEditionReview(state)});
    if(saleFor(film).sampleReview||!save({sampleReview:true}))return;
    renderPage(activePage,false);
    firstEditionReview(state);
  };
}
