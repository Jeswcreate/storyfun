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
    story: {}, assets: { sample: { ...trainAssets.opening, title: "示例片段 · 零点来电" } }, comments: [], localProject: true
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

function renderCreateProject(root,edition){
  const title=edition?"申请新版本":"提报叙事";
  const frames=edition?films.filter(f=>!isPresale(f)):films;
  const records=book.requests.filter(r=>r.edition===edition);
  const pending=records.find(r=>r.status==="草稿");
  let cover=pending?.cover||"";
  root.innerHTML=`<div class="page">${detailBar("studio-list","返回故事中心",title)}
    <div class="sf-create"><form id="request-form" class="sf-stack">
    <h1>${title}</h1><p>${edition?"平台核验版本差异和授权，沿用原剧币。版本发起人为本版导演。":"平台审核选题、去重并定档，统一公示预售价、票房下限和开盘时间。"}</p>
    ${edition?`<label>所属叙事<select class="sf-input" name="film">${frames.map(f=>`<option value="${f.id}">${f.title} · $${demoMarkets[f.id].symbol}</option>`).join("")}</select></label>
      <div class="sf-box sf-stack" id="applicant"></div>
      <label>创作方式<select name="type" class="sf-input"><option>独立创作新版本</option><option>从已有剧集分叉</option></select></label>
      <div id="fork" class="sf-stack" hidden><label>原版本<select class="sf-input" name="source"></select></label>
      <label>从第几集结尾开始<input class="sf-input" name="episode" type="number" min="1" value="1"></label>
      <label>沿用原片、时长与授权依据<textarea class="sf-input" name="rights" rows="3" placeholder="若只用剧本重拍，请将原编剧列入分配表"></textarea></label></div>`:""}
    <label>${edition?"版本":"故事"}名称<input name="title" class="sf-input" maxlength="36" required placeholder="${edition?"例如，检票员版":"给这个故事取个名字"}"></label>
    <label>内容简介<textarea class="sf-input" rows="4" name="synopsis" required maxlength="800" placeholder="人物、背景与关键选择"></textarea></label>
    <label>差异说明<textarea class="sf-input" rows="2" name="difference" placeholder="这次创作有哪些不同？"></textarea></label>
    <label>封面（选填）<input type="file" class="sf-input" id="image" accept="image/*"></label>
    <img id="preview-cover" class="sf-cover" alt="封面预览" hidden>
    <p role="status" id="request-msg"></p><div class="sf-actions"><button class="button outline" type="button" id="keep">保存草稿</button>
    <button class="button primary">提交平台审核</button></div></form>
    <aside class="sf-stack"><h3>我的申请</h3>${records.map(r=>`<div class="sf-box sf-stack"><span class="sf-mark">${r.status}</span><strong>${htmlText(r.title||"未命名")}</strong><p>${htmlText(r.synopsis)}</p></div>`).join("")||"<p>暂无申请</p>"}
    <a class="text-button" href="${edition?"#create":"#edition"}" data-route>${edition?"提报新叙事":"为已有叙事申请新版本"} ${icon("right")}</a></aside></div></div>`;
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
    fields.source.innerHTML=editionNames(f).map(name=>`<option>${name}</option>`).join("");
    const group=applicantFor(s);
    form.querySelector("#applicant").innerHTML=access.canEdit?`<p>申请剧组 · ${group?htmlText(group.name):"尚未选择"}</p>
      <button class="text-button" type="button" id="choose">选择我担任导演的剧组</button>`:
      walletIsConnected()?buyTokenLink(f):'<button type="button" class="text-button" id="login">连接钱包</button>';
    const b=form.querySelector("#choose");if(b)b.onclick=()=>showCrewRoles(s,{allowed:["lead"],applicant:group||{},done:g=>{applicants.set(f.id,g.id);refresh();}});
    const l=form.querySelector("#login");if(l)l.onclick=()=>showWalletConnect(refresh);
  }
  if(edition){fields.film.onchange=refresh;fields.type.onchange=refresh;}
  function preview(){const img=form.querySelector("#preview-cover");if(cover)img.src=cover;img.hidden=!cover;}
  if(pending)for(const [k,v] of Object.entries(pending))if(fields.namedItem(k))fields.namedItem(k).value=v;
  refresh();preview();
  if(edition&&pending?.source)fields.source.value=pending.source;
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
      if(submit&&!group?.members.self.includes("lead")){msg.textContent="请确认本人持仓达标，并选择你担任导演的剧组。";return;}
      if(submit&&!covered(group.members))return showMissingJobs(group);
      if(group){data.group=group.name;data.crewId=group.id;}
    }
    if(pending)book.requests.splice(book.requests.indexOf(pending),1);
    book.requests.unshift({...data,edition,cover,status:submit?"待平台审核":"草稿"});
    persistModel();renderPage(activePage);notify(submit?"申请已提交，等待平台审核":"已保存本地草稿");
  }
  form.onsubmit=e=>{e.preventDefault();save(true);};
  form.querySelector("#keep").onclick=()=>save(false);
}
