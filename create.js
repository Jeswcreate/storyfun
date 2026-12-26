"use strict";

const localProjectsKey = "storyfun-project-drafts-v1";
const localProjectDrafts = readLocal(localProjectsKey, []);
const graduationThresholds = { ETH: "4.2 ETH", AMD: "16.665504 AMD", USDG: "10,000 USDG" };
const launchFee = "0.0005 ETH";
const walletAddressPattern = /^0x[0-9a-fA-F]{40}$/;

function localProjectFilm(project) {
  demoMarkets[project.id] = { symbol: project.token.symbol, balance: project.demoHolding ?? 1, editMinimum: project.minimum ?? 1 };
  return {
    id: project.id,
    title: project.title,
    genre: project.genre || "未分类",
    synopsis: project.synopsis,
    cover: project.cover || project.token.image || "assets/storyfun-logo.png",
    story: {}, assets: { sample: { ...trainAssets.opening, title: "示例片段 · 突发快讯" } }, comments: [], localProject: true
  };
}

async function readProjectImage(file) {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 800 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.8);
  } finally {
    image.close();
  }
}

function canSubmitSeries(film) {
  return !isPresale(film);
}

// A submitted series uses an approved render. Source files and canvas notes stay with the crew.
function readySeriesCuts(group) {
  if(!group?.members[crewActor]?.includes("lead"))return [];
  return crewBoards(group).flatMap(board=>board.versions.flatMap((v,index)=>
    v.stage==="accepted" && v.clip?.file && !v.reference && (!v.crewId||v.crewId===group.id)
      ? [{board,v,index,key:board.id+":"+index}] : []));
}

function publishSeries(state,group,cut,data,pending,cover) {
  const {board,v,key}=cut;
  const live=boardMember(group.id);
  const selected=readySeriesCuts(live).find(c=>c.key===key);
  if(!canSubmitSeries(state.film)||!crewCanEnter(state,live)||!covered(live.members)||
      !selected||selected.v.clip.file!==v.clip.file||!v.sheet||!v.rights) {
    notify("成片或权限已变化，请重新选择");
    return;
  }
  const entryId="series-"+crypto.randomUUID();
  const publication={...data,entryId,edition:true,author:crewActor,status:"已上架",
    cover:cover||v.clip.poster,clip:renderClip(v.clip),sheet:structuredClone(v.sheet),
    credits:v.split.map(({key,role})=>({member:key,role}))};
  const records=[publication,...book.requests.filter(r=>r!==pending)];
  v.stage="series";
  v.entryId=entryId;
  if(!storeBoard(group,board)||!writeLocal(modelKey,{...book,requests:records})){
    v.stage="accepted";
    delete v.entryId;
    delete v.sheet;
    storeBoard(group,board);
    notify("上架未保存，请检查浏览器存储空间");
    return;
  }
  book.requests=records;
  navigate(routes.get(routeHash("watch-detail",state.film)));
  locateSeries(entryId);
  notify("剧集已上架");
}

function renderCreateProject(root,edition,topicId,pick){
  const title=edition?"提交剧集":"提报叙事";
  const frames=edition?films.filter(canSubmitSeries):films;
  const records=book.requests.filter(r=>r.edition===edition&&(!edition||(r.author||"self")===crewActor));
  const pending=!pick && records.find(r=>r.status==="草稿"&&(!edition||frames.some(f=>f.id===r.film))&&(!topicId||topicId===r.film));
  let cover=pending?.cover||"";
  root.innerHTML=`<div class="page request-page">${detailBar("studio-list","返回故事中心",title)}
    <div class="sf-create"><form id="request-form" class="sf-stack">
    <h1>${title}</h1><p>${edition?"导演选择监制已验收的成片，确认分配后直接上架。":"审核通过后，平台将发布叙事，公布预售价、最低预售票房和开盘时间。"}</p>
    ${edition?`<label>所属叙事<select class="sf-input" name="film">${frames.map(f=>`<option value="${f.id}">${f.title} · $${demoMarkets[f.id].symbol}</option>`).join("")}</select></label>
      <div id="request-topic"></div>
      <div id="applicant" class="sf-head"></div>
      <div id="ready-cuts"></div>
      <div id="clip-preview"></div>
      <label>创作方式<select name="type" class="sf-input"><option>独立创作新剧集</option><option>从已有剧集分叉</option></select></label>
      <div id="fork" class="sf-stack" hidden><p id="only-source" hidden></p><label>来源剧集<select class="sf-input" name="source"></select></label>
      <label>从第几集结尾开始<input class="sf-input" name="episode" type="number" min="1" value="1"></label>
      <label>沿用原片、时长与授权依据<textarea class="sf-input" name="rights" rows="3" placeholder="若只用剧本重拍，请将原编剧列入分配表"></textarea></label></div>`:""}
    <label>${edition?"剧集名称":"叙事标题"}<input name="title" class="sf-input" maxlength="36" required placeholder="${edition?"例如，快讯发出前":"例如，币安热钱包被盗"}"></label>
    <label>${edition?"剧集简介":"叙事说明与创作规则"}<textarea class="sf-input" rows="3" name="synopsis" required maxlength="800" placeholder="${edition?"介绍主角、故事和关键选择":"简述背景、时间、来源和创作要求"}"></textarea></label>
    <details class="request-more" ${pending?.difference||cover?"open":""}>
      <summary>封面（选填）</summary>
      <div class="sf-stack">
    <label>封面<input type="file" class="sf-input" id="image" accept="image/*"></label>
    <img id="preview-cover" class="sf-cover" alt="封面预览" hidden>
      </div>
    </details>
    <p role="status" id="request-msg"></p><div class="sf-actions"><button class="button outline" type="button" id="keep">保存草稿</button>
    <button class="button primary" id="request-submit">${edition?"确认分配":"提交平台审核"}</button></div></form>
    <aside class="sf-stack">${records.length?`<h3>${edition?"我的剧集":"我的提报"}</h3>`:""}
    ${records.map(r=>`<details class="request-record"><summary>${htmlText(r.title||"未命名")} · ${htmlText(r.status)}</summary>
      ${edition?`<p>${htmlText(frames.find(f=>f.id===r.film)?.title||"")} ${r.group?" · "+htmlText(r.group):""}</p>`:""}
      <p>${htmlText(r.synopsis)}</p>
      ${r.entryId?`<a class="text-button" href="#watch/${r.film}" data-route>查看剧集 ${icon("right")}</a>`:""}
      ${r.status==="草稿"&&edition&&r!==pending?`<a href="#edition/${r.film}" data-route class="text-button">继续填写</a>`:""}</details>`).join("")}
    <a class="text-button" href="${edition?"#create":"#edition"}" data-route>${edition?"提报叙事":"提交剧集"} ${icon("right")}</a></aside></div></div>`;
  const form=root.querySelector("form"),fields=form.elements;
  const applicants=new Map();
  if(edition&&pending?.crewId)applicants.set(pending.film,pending.crewId);
  let selectedCut=pick?.key||pending?.cutKey;
  let choices=[];
  function applicantFor(s){
    const id=applicants.get(s.film.id)||pick?.crewId||currentCrew(s.team).id;
    const groups=memberCrews().filter(g=>crewCanEnter(s,g)&&g.members[crewActor].includes("lead"));
    return groups.find(g=>g.id===id)||groups.find(g=>readySeriesCuts(g).length)||groups[0];
  }
  function updateClip(){
    const select=form.querySelector("#ready-clip");
    selectedCut=select?.value;
    const cut=choices.find(c=>c.key===selectedCut);
    const preview=form.querySelector("#clip-preview");
    preview.innerHTML=cut?`<video class="asset-video" preload="metadata" controls playsinline src="${htmlText(cut.v.clip.file)}" poster="${htmlText(cut.v.clip.poster)}"></video>`:"";
    if(cut)bindClipPlayers(preview,[cut.v.clip]);
    form.querySelector("#request-submit").disabled=!cut;
  }
  function showCuts(group,access,f){
    const host=form.querySelector("#applicant");
    const area=form.querySelector("#ready-cuts");
    choices=readySeriesCuts(group);
    host.innerHTML=access.canEdit?`<span>${group?htmlText(group.name):"需要导演身份"}</span>
      <button class="text-button" type="button" id="choose">${group?"切换剧组":"选择剧组"}${icon("right")}</button>`:
      walletIsConnected()?`<span>持仓未达标，还差 ${tokenNumber(access.editMinimum-access.balance)} $${access.symbol}</span>${buyTokenLink(f)}`:
      '<button type="button" class="text-button" id="login">连接钱包选择剧组</button>';
    area.innerHTML=choices.length?`<label>已验收成片<select class="sf-input" id="ready-clip">
      ${choices.map(c=>`<option value="${htmlText(c.key)}">${htmlText(c.board.name)} · 版本 ${c.index+1}</option>`).join("")}</select></label>`
      :group?`<p>暂无可提交的成片。<a class="text-button" data-route href="#studio/crews/${group.id}">前往剧组画布 ${icon("right")}</a></p>`:"";
    const sel=area.querySelector("select");
    if(sel){
      if(choices.some(c=>c.key===selectedCut))sel.value=selectedCut;
      sel.onchange=updateClip;
    }
    updateClip();
  }
  function refresh(){
    if(!edition)return;
    const s=filmStates.get(fields.film.value), f=s.film;
    const access=projectEditAccess(f);
    const fork=fields.type.selectedIndex===1;
    form.querySelector("#fork").hidden=!fork;
    fields.rights.required=fork;fields.episode.disabled=!fork;
    fields.source.disabled=fields.rights.disabled=!fork;
    if(fields.source.dataset.film!==f.id){
      fields.source.dataset.film=f.id;
      form.querySelector("#request-topic").innerHTML=topicRules(f);
      fields.source.innerHTML=editionNames(f).map(name=>`<option>${htmlText(name)}</option>`).join("");
      fields.source.closest("label").hidden=fields.source.length===1;
      form.querySelector("#only-source").textContent=fields.source.length===1?"来源剧集 · "+editionNames(f)[0]:"";
      form.querySelector("#only-source").hidden=fields.source.length!==1;
    }
    const group=applicantFor(s);
    showCuts(group,access,f);
    const b=form.querySelector("#choose");if(b)b.onclick=()=>showCrewRoles(s,{allowed:["lead"],applicant:group||{},done:g=>{applicants.set(f.id,g.id);refresh();}});
    const l=form.querySelector("#login");if(l)l.onclick=()=>showWalletConnect(refresh);
  }
  if(edition){fields.film.onchange=refresh;fields.type.onchange=refresh;form.addEventListener("walletchange",refresh);}
  function preview(){const img=form.querySelector("#preview-cover");if(cover)img.src=cover;img.hidden=!cover;}
  if(edition&&topicId)fields.film.value=topicId;
  if(edition&&!topicId&&!pending){
    const initial=frames.find(f=>f.id===pick?.filmId)||frames.find(f=>ftxSession&&f.id===ftxId)||frames.find(f=>projectEditAccess(f).canEdit);
    if(initial)fields.film.value=initial.id;
  }
  if(pending)for(const [k,v] of Object.entries(pending))if(fields.namedItem(k)){
    fields.namedItem(k).value=k==="type"&&v==="独立创作新版本"?"独立创作新剧集":v;
  }
  refresh();preview();
  if(edition&&pending?.source)fields.source.value=seriesRecordName(pending.film,pending.source);
  const msg=form.querySelector("#request-msg");
  form.querySelector("#image").onchange=async e=>{
    try{cover=await readProjectImage(e.target.files[0]);preview();}catch{msg.textContent="封面读取失败，请重新选择图片";}
  };
  function save(submit){
    const data=Object.fromEntries(new FormData(form));
    data.title=data.title.trim();data.synopsis=data.synopsis.trim();
    if(submit&&!walletIsConnected())return showWalletConnect(()=>save(true));
    if(edition){
      const s=filmStates.get(data.film);
      const group=applicantFor(s);
      const cut=choices.find(c=>c.key===selectedCut);
      if(group){data.group=group.name;data.crewId=group.id;data.cutKey=selectedCut;}
      if(submit){
        if(!canSubmitSeries(s.film)||!group||!crewCanEnter(s,group)||!cut||cut.board.crewId!==group.id){
          msg.textContent="请用达标的导演账户选择本组成片。";return;
        }
        if(!covered(group.members))return showMissingJobs(group);
        if(!data.title||!data.synopsis){msg.textContent="请填写剧集名称和简介。";return;}
        if(publicSeries(s.film).some(item=>seriesName(item)===data.title)){
          msg.textContent="该叙事下已有同名剧集，请修改名称。";return;
        }
        return splitEditor(s,null,group,cut.board,cut.v,null,{
          title:data.title, publish:()=>publishSeries(s,group,cut,data,pending,cover)
        });
      }
    }
    if(pending)book.requests.splice(book.requests.indexOf(pending),1);
    if(edition&&topicId&&topicId!==data.film){
      activePage=resolveRoute("#edition/"+data.film);
      history.replaceState(history.state,"",activePage.hash);
    }
    book.requests.unshift({...data,edition,author:crewActor,cover,status:submit?"待平台审核":"草稿"});
    persistModel();renderPage(activePage);notify(submit?"叙事已提交，等待平台审核":"已保存本地草稿");
  }
  form.onsubmit=e=>{e.preventDefault();save(true);};
  form.querySelector("#keep").onclick=()=>save(false);
}
