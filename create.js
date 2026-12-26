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

function renderCreateProject(root){
  const records=book.requests.filter(r=>!r.edition);
  const pending=records.find(r=>r.status==="草稿");
  let cover=pending?.cover||"";
  root.innerHTML=`<div class="page request-page">${detailBar("studio-list","返回故事中心","提报叙事")}
    <div class="sf-create"><form id="request-form" class="sf-stack">
    <h1>提报叙事</h1><p>审核通过后，平台将发布叙事，公布预售价、最低预售票房和开盘时间。</p>
    <label>叙事标题<input name="title" class="sf-input" maxlength="36" required placeholder="例如，币安热钱包被盗"></label>
    <label>叙事说明与创作规则<textarea class="sf-input" rows="3" name="synopsis" required maxlength="800" placeholder="简述背景、时间、来源和创作要求"></textarea></label>
    <details class="request-more" ${cover?"open":""}><summary>封面（选填）</summary>
      <input type="file" class="sf-input" id="image" accept="image/*"><img id="preview-cover" class="sf-cover" alt="封面预览" hidden></details>
    <p role="status" id="request-msg"></p><div class="sf-actions"><button class="button outline" type="button" id="keep">保存草稿</button>
    <button class="button primary" id="request-submit">提交平台审核</button></div></form>
    <aside class="sf-stack">${records.length?"<h3>我的提报</h3>":""}
    ${records.map(r=>`<details class="request-record"><summary>${htmlText(r.title||"未命名")} · ${htmlText(r.status)}</summary><p>${htmlText(r.synopsis)}</p></details>`).join("")}
    <a class="text-button" href="#edition" data-route>剧集编排 ${icon("right")}</a></aside></div></div>`;
  const form=root.querySelector("form"),fields=form.elements;
  if(pending)for(const key of ["title","synopsis"])fields[key].value=pending[key]||"";
  function preview(){const img=form.querySelector("#preview-cover");if(cover)img.src=cover;img.hidden=!cover;}
  preview();
  const msg=form.querySelector("#request-msg");
  form.querySelector("#image").onchange=async e=>{
    try{cover=await readProjectImage(e.target.files[0]);preview();}catch{msg.textContent="封面读取失败，请重新选择图片";}
  };
  function save(submit){
    const data=Object.fromEntries(new FormData(form));
    data.title=data.title.trim();data.synopsis=data.synopsis.trim();
    if(submit&&!walletIsConnected())return showWalletConnect(()=>save(true));
    if(submit&&(!data.title||!data.synopsis))return notify("请填写标题和创作规则");
    const record={...data,edition:false,author:crewActor,cover,status:submit?"待平台审核":"草稿"};
    if(!saveBookFields({requests:[record,...book.requests.filter(r=>r!==pending)]}))return;
    renderPage(activePage);notify(submit?"叙事已提交，等待平台审核":"已保存本地草稿");
  }
  form.onsubmit=e=>{e.preventDefault();save(true);};
  form.querySelector("#keep").onclick=()=>save(false);
}
