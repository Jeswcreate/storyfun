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

function renderCreateProject(root,edition,topicId){
  const title=edition?"申请创作剧集":"提报命题";
  const frames=edition?films.filter(f=>!isPresale(f)):films;
  const records=book.requests.filter(r=>r.edition===edition);
  const pending=records.find(r=>r.status==="草稿"&&(!edition||frames.some(f=>f.id===r.film))&&(!topicId||topicId===r.film));
  let cover=pending?.cover||"";
  root.innerHTML=`<div class="page request-page">${detailBar("studio-list","返回故事中心",title)}
    <div class="sf-create"><form id="request-form" class="sf-stack">
    <h1>${title}</h1><p>${edition?"导演代表剧组申请，平台审核创意差异与授权。同题剧集共用剧币。":"提出一个可由不同剧组演绎的主题。平台审核通过后发布命题，公布预售价、票房下限和开盘时间。"}</p>
    ${edition?`<label>所属命题<select class="sf-input" name="film">${frames.map(f=>`<option value="${f.id}">${f.title} · $${demoMarkets[f.id].symbol}</option>`).join("")}</select></label>
      <div id="request-topic"></div>
      <div id="applicant" class="sf-head"></div>
      <label>创作方式<select name="type" class="sf-input"><option>独立创作新剧集</option><option>从已有剧集分叉</option></select></label>
      <div id="fork" class="sf-stack" hidden><p id="only-source" hidden></p><label>来源剧集<select class="sf-input" name="source"></select></label>
      <label>从第几集结尾开始<input class="sf-input" name="episode" type="number" min="1" value="1"></label>
      <label>沿用原片、时长与授权依据<textarea class="sf-input" name="rights" rows="3" placeholder="若只用剧本重拍，请将原编剧列入分配表"></textarea></label></div>`:""}
    <label>${edition?"剧集名称":"命题标题"}<input name="title" class="sf-input" maxlength="36" required placeholder="${edition?"例如，快讯发出前":"例如，币安热钱包被盗"}"></label>
    <label>${edition?"剧集简介":"命题说明与创作规则"}<textarea class="sf-input" rows="3" name="synopsis" required maxlength="800" placeholder="${edition?"写下你们对命题的演绎、主角和关键选择":"写明事件、时间和新闻出处，以及剧组可以从哪些角度创作"}"></textarea></label>
    <details class="request-more" ${pending?.difference||cover?"open":""}>
      <summary>${edition?"差异说明与":""}封面（选填）</summary>
      <div class="sf-stack">
    <label ${edition?"":"hidden"}>差异说明<textarea ${edition?"":"disabled"} class="sf-input" rows="2" name="difference" placeholder="这次创作有哪些不同？"></textarea></label>
    <label>封面<input type="file" class="sf-input" id="image" accept="image/*"></label>
    <img id="preview-cover" class="sf-cover" alt="封面预览" hidden>
      </div>
    </details>
    <p role="status" id="request-msg"></p><div class="sf-actions"><button class="button outline" type="button" id="keep">保存草稿</button>
    <button class="button primary">提交平台审核</button></div></form>
    <aside class="sf-stack">${records.length?"<h3>我的申请</h3>":""}${records.map(r=>`<details class="request-record"><summary>${htmlText(r.title||"未命名")} · ${r.status}</summary><p>${edition?`<p>${htmlText(frames.find(f=>f.id===r.film)?.title||"")} ${r.group?" · "+htmlText(r.group):""}</p>`:""}<p>${htmlText(r.synopsis)}</p>${r.status==="草稿"&&edition&&r!==pending?`<a href="#edition/${r.film}" data-route class="text-button">继续填写</a>`:""}</details>`).join("")}
    <a class="text-button" href="${edition?"#create":"#edition"}" data-route>${edition?"提报新命题":"从已有命题申请创作剧集"} ${icon("right")}</a></aside></div></div>`;
  const form=root.querySelector("form"),fields=form.elements;
  const applicants=new Map();
  if(edition&&pending?.crewId)applicants.set(pending.film,pending.crewId);
  function applicantFor(s){
    const id=applicants.get(s.film.id)||currentCrew(s.team).id;
    return collectCrews().find(({group})=>group.id===id&&crewCanEnter(s,group))?.group;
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
      form.querySelector("#request-topic").innerHTML=topicRules(f,{application:true});
      fields.source.innerHTML=editionNames(f).map(name=>`<option>${htmlText(name)}</option>`).join("");
      fields.source.closest("label").hidden=fields.source.length===1;
      form.querySelector("#only-source").textContent=fields.source.length===1?"来源剧集 · "+editionNames(f)[0]:"";
      form.querySelector("#only-source").hidden=fields.source.length!==1;
    }
    const group=applicantFor(s);
    const director=group?.members[crewActor]?.includes("lead");
    form.querySelector("#applicant").innerHTML=access.canEdit?`<span>${director?htmlText(group.name):"申请剧组"}</span>
      <button class="text-button" type="button" id="choose">${director?"切换剧组":"选择我担任导演的剧组"}${icon("right")}</button>`:
      walletIsConnected()?buyTokenLink(f):'<button type="button" class="text-button" id="login">连接钱包选择剧组</button>';
    const b=form.querySelector("#choose");if(b)b.onclick=()=>showCrewRoles(s,{allowed:["lead"],applicant:group||{},done:g=>{applicants.set(f.id,g.id);refresh();}});
    const l=form.querySelector("#login");if(l)l.onclick=()=>showWalletConnect(refresh);
  }
  if(edition){fields.film.onchange=refresh;fields.type.onchange=refresh;form.addEventListener("walletchange",refresh);}
  function preview(){const img=form.querySelector("#preview-cover");if(cover)img.src=cover;img.hidden=!cover;}
  if(edition&&topicId)fields.film.value=topicId;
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
    if(submit&&!walletIsConnected())return showWalletConnect(()=>save(true));
    if(edition){
      const s=filmStates.get(data.film);
      const group=applicantFor(s);
      if(submit&&!group?.members[crewActor]?.includes("lead")){msg.textContent="请确认本人持仓达标，并选择你担任导演的剧组。";return;}
      if(submit&&!covered(group.members))return showMissingJobs(group);
      if(group){data.group=group.name;data.crewId=group.id;}
    }
    if(pending)book.requests.splice(book.requests.indexOf(pending),1);
    if(edition&&topicId&&topicId!==data.film){
      activePage=resolveRoute("#edition/"+data.film);
      history.replaceState(history.state,"",activePage.hash);
    }
    book.requests.unshift({...data,edition,cover,status:submit?"待平台审核":"草稿"});
    persistModel();renderPage(activePage);notify(submit?"申请已提交，等待平台审核":"已保存本地草稿");
  }
  form.onsubmit=e=>{e.preventDefault();save(true);};
  form.querySelector("#keep").onclick=()=>save(false);
}
