"use strict";

// A shortlist points at an immutable board version. Never copy its media, approval
// or signed split. The same key was already used by the episode editor.
function attachDraftNames(group,boards,persisted){
  let migrated=false;
  const bound=new Set();
  for(const d of book.dramaDrafts||[])if(d.crewId===group.id)
    for(const part of d.parts)for(const n of part.nodes)if(n.key)bound.add(n.key);
  for(const r of book.requests)if(r.crewId===group.id&&r.edition&&r.status==="草稿"&&r.cutKey)bound.add(r.cutKey);
  for(const b of boards)b.versions.forEach((v,i)=>{
    if(v.videoDraft||!v.clip?.file||v.crewId&&v.crewId!==group.id)return;
    // Keep existing selections across the upgrade. Other accepted takes stay on the board.
    const linked=bound.has(b.id+":"+i);
    const demo=!i&&(group.id==="workshop-cut"&&b.id.startsWith("rough-")||
      ftxSession&&group.id.startsWith("ftx-")&&(b.id.startsWith("demo-reel-")||["inbox","callback","retell","stubs","edit","draft","reply","stop","midnight","review","entry","original"].includes(b.id)));
    if(linked||demo){
      v.videoDraft={name:b.name+(i?" · 版本 "+(i+1):""),savedAt:0};
      if(linked&&!demo&&persisted?.includes(b))migrated=true;
    }
  });
  // Once a legacy selection is unbound it should remain in the crew's shortlist.
  if(migrated&&!writeLocal(boardKey(group),persisted))notify("存储空间不足，旧选片仅在本次读取时恢复");
  return boards;
}
function draftClips(group,boards=savedBoards(group)){
  if(!boardMember(group.id))return [];
  return boards.flatMap(board=>board.versions.flatMap((v,index)=>
    board.crewId===group.id&&(!v.crewId||v.crewId===group.id)&&v.videoDraft?.name&&v.clip?.file?
      [{key:board.id+":"+index,name:v.videoDraft.name,board,index,v}]:[]
  )).sort((a,b)=>b.v.videoDraft.savedAt-a.v.videoDraft.savedAt);
}
function sharedDraftNote(group,keys,except){
  const titles=draftList(group).filter(d=>d.id!==except&&d.status==="draft"&&
    d.parts.some(p=>p.nodes.some(n=>n.key&&keys.has(n.key)))).map(d=>"《"+htmlText(d.title||"未命名剧集")+"》");
  return titles.length?`<p class="shared-take">提交后，${titles.join("、")}中使用同一视频的节点需要重新选片。</p>`:"";
}
function draftStatus(v){
  return v.stage==="accepted"?"已验收":cutProgress(v).label;
}
function editableTake(v){
  return !v.stage||v.stage==="accepted";
}
function draftNameDialog(group,board,v,refresh){
  const index=board.versions.indexOf(v);
  if(!boardMember(group.id)||board.crewId!==group.id||index<0||!v.clip?.file||
     v.crewId&&v.crewId!==group.id||!v.videoDraft&&!editableTake(v))return;
  const old=v.videoDraft;
  const name=old?.name||board.name+(index?" · 版本 "+(index+1):"");
  openSheet(old?"重命名视频草稿":"保存到视频草稿",`<form id="draft-save" class="sf-stack">
    <div class="draft-still"><img src="${htmlText(v.clip.poster)}" alt=""><span>${mediaTime(v.clip.duration)}</span></div>
    <p>${htmlText(group.name)} · ${htmlText(board.name)} · 版本 ${index+1}</p>
    <label class="field">草稿名称<input class="sf-input" name="name" required maxlength="48" value="${htmlText(name)}" autocomplete="off"></label>
    <p role="status">${old?"仅更改草稿名称，保留原视频和已编排的节点名称。":"本组成员可见。保存不会提交作品。"}</p>
    <button class="button primary">${old?"保存名称":"保存到草稿"}</button>
  </form>`);
  const form=sheet.querySelector("#draft-save"),input=form.elements.namedItem("name");
  input.focus();input.select();
  form.onsubmit=e=>{
    e.preventDefault();
    const value=input.value.trim(),note=form.querySelector("[role=status]");
    if(!value){note.textContent="请填写草稿名称";input.focus();return;}
    if(!boardMember(group.id)||board.versions[index]!==v)return;
    v.videoDraft={name:value,savedAt:old?.savedAt??Date.now()};
    if(!storeBoard(group,board)){
      if(old)v.videoDraft=old;else delete v.videoDraft;
      note.textContent="无法保存，请检查存储空间";return;
    }
    sheet.close();refresh();notify(old?"已更新草稿名称":"已保存到本组视频草稿");
  };
}
function draftMovie(c){
  return `<video class="asset-video" controls playsinline preload="metadata" poster="${htmlText(c.v.clip.poster)}" src="${htmlText(c.v.clip.file)}"></video>`;
}
// Usage is derived from exact selections, never from a clip title or a file shared by several takes.
function locateDraftUses(group,items){
  const byKey=new Map(items.map(c=>[c.key,c]));
  for(const c of items)c.uses=[];
  for(const d of draftList(group))d.parts.forEach((part,i)=>{
    for(const n of part.nodes){
      const c=byKey.get(n.key);
      if(!c)continue;
      // A submission elsewhere leaves an invalid selection on unfinished drafts until replaced.
      if(d.status==="draft"&&(!editableTake(c.v)||c.v.reference))continue;
      c.uses.push({
        series:d.title?.trim()||"未命名剧集",episode:i+1,node:n.title?.trim()||c.name,
        url:`#studio/crews/${group.id}/series/${d.id}/episode/${i+1}/node/${n.id}`
      });
    }
  });
  for(const c of items){
    if(c.v.stage!=="published")continue;
    const match=publishedTake(c.v);
    if(!match)continue;
    const {state,id,e,index,won}=match;
    if(e.current?.version!==index&&!won)continue;
    const node=state.saved[id]||state.draft[id];
    if(node)c.uses.push({
      series:seriesName(state),episode:episodeNo(state),node:node.title||"未命名节点",
      url:`#studio/${state.film.id}/episode/${state.edition+1}/node/${id}`
    });
  }
}
function draftDestinations(c){
  return c.uses.map(u=>`<a class="draft-destination" data-route href="${htmlText(u.url)}">
    <span><b>${htmlText(u.series)}</b> <small>第 ${u.episode} 集</small><span>${htmlText(u.node)}</span></span>${icon("right")}
  </a>`).join("");
}
function draftPreview(g,c,refresh){
  const {v,board,index,name}=c;
  openSheet(name,`<div class="sf-stack">
    ${draftMovie(c)}
    <div class="sf-head"><a class="text-button" href="${boardURL(g,board)}" data-route>来源画布 · ${htmlText(board.name)} · 版本 ${index+1} ${icon("right")}</a>
    <button class="text-button" id="draft-rename">重命名</button></div>
    ${c.uses.length?`<div class="draft-uses">${draftDestinations(c)}</div>`:""}
    ${cutControls(g,v,true,!!c.uses.length)}
  </div>`);
  bindClipPlayers(sheet,[v.clip]);
  sheet.querySelector("#draft-rename").onclick=()=>draftNameDialog(g,board,v,refresh);
  sheet.querySelector(".cut-actions").onclick=e=>{
    const action=e.target.closest("[data-cut]")?.dataset.cut;
    if(action)performCutAction(action,g,board,v,refresh);
  };
}
function renderDraftShelf(host,group){
  const items=draftClips(group);
  locateDraftUses(group,items);
  const used=items.filter(c=>c.uses.length).length;
  const filters=[["all","全部",items.length],["used","已使用",used],["unused","未使用",items.length-used]];
  host.innerHTML=`<div class="sf-head"><h2>视频草稿</h2><a class="text-button" data-route href="#studio/crews/${group.id}/boards">剧组画布 ${icon("right")}</a></div>
    ${items.length?`<div class="sf-tabs crew-kind draft-filter" role="group" aria-label="按使用情况筛选">
      ${filters.map(([key,title,count])=>`<button type="button" data-usage="${key}">${title} <small>${count}</small></button>`).join("")}
    </div>
    <div class="draft-grid">${items.map((c,i)=>`<article data-use="${c.uses.length?"used":"unused"}">
      <button class="draft-open" data-draft-open="${i}">
        <span class="draft-still"><strong class="draft-flag">${c.uses.length?"已使用":"未使用"}</strong><img alt="" loading="lazy" src="${htmlText(c.v.clip.poster)}">${icon("play")}<span>${mediaTime(c.v.clip.duration)}</span></span>
        <b>${htmlText(c.name)}</b>
      </button>
      <div class="draft-meta"><span class="board-state" data-status="${c.v.stage||"pending"}">${draftStatus(c.v)}</span>
        <button class="text-button" data-rename="${i}" aria-label="重命名 ${htmlText(c.name)}">重命名</button></div>
      ${draftDestinations(c)}
      </article>`).join("")}</div><p hidden class="sf-note draft-empty"></p>`:'<p class="sf-note">还没有视频草稿。在剧组画布中打开生成的视频，选择「保存到草稿」。</p>'}`;
  if(!items.length)return;
  const buttons=host.querySelectorAll("[data-usage]");
  function filter(key){
    for(const b of buttons)b.setAttribute("aria-pressed",b.dataset.usage===key);
    for(const card of host.querySelectorAll("[data-use]"))card.hidden=key!=="all"&&card.dataset.use!==key;
    const blank=host.querySelector(".draft-empty");
    blank.hidden=!!host.querySelector("[data-use]:not([hidden])");
    if(!blank.hidden)blank.textContent=key==="used"?"暂无已使用的视频草稿":"暂无未使用的视频草稿";
  }
  for(const b of buttons)b.onclick=()=>{
    filter(b.dataset.usage);
    history.replaceState({...history.state,draftFilter:b.dataset.usage},"");
  };
  filter(history.state?.draftFilter||"all");
  const refresh=()=>renderPage(activePage,false);
  for(const b of host.querySelectorAll("[data-draft-open]"))b.onclick=()=>draftPreview(group,items[b.dataset.draftOpen],refresh);
  for(const b of host.querySelectorAll("[data-rename]"))b.onclick=()=>{
    const c=items[b.dataset.rename];draftNameDialog(group,c.board,c.v,refresh);
  };
}

// Both selectors work with the same crew-private collection. The caller narrows
// eligibility for a branch ballot, which also requires an accepted render.
function draftPicker(host,items,current,empty,select,group){
  if(!items.length){host.innerHTML=empty;return;}
  // Only the episode editor groups eligible drafts. Branch submissions keep their own eligibility rules.
  if(group)locateDraftUses(group,items);
  const used=items.filter(c=>c.uses?.length).length;
  let category=group?"unused":"";
  host.innerHTML=`<div class="sf-stack">
    ${group?`<div class="sf-tabs draft-filter" role="group" aria-label="按使用情况选片">
      <button data-usage="unused">未使用 <small>${items.length-used}</small></button>
      <button data-usage="used">已使用 <small>${used}</small></button>
    </div>`:""}
    ${items.length>5?'<input type="search" class="sf-input" placeholder="搜索草稿名称" aria-label="搜索草稿名称">':""}
    <div class="draft-view" hidden></div>
    <div class="draft-options">${items.map((c,i)=>`<div class="draft-option" data-index="${i}">
      <button class="draft-thumb" aria-label="预览 ${htmlText(c.name)}"><img alt="" src="${htmlText(c.v.clip.poster)}">${icon("play")}</button>
      <button class="draft-pick" aria-pressed="${c.key===current}"><span><b>${htmlText(c.name)}</b>
      <small>${draftStatus(c.v)} · ${mediaTime(c.v.clip.duration)} · 版本 ${c.index+1}</small></span>${c.key===current?icon("check"):c.uses?.length?'<em>选用</em>':icon("right")}</button>
      ${c.uses?.length?`<div class="pick-uses">${c.uses.map(u=>`<a data-route href="${htmlText(u.url)}">
        <span>${htmlText(u.series)} · 第 ${u.episode} 集 · ${htmlText(u.node)}</span>${icon("right")}
      </a>`).join("")}</div>`:""}
    </div>`).join("")}</div><p class="sf-note" hidden>没有匹配的草稿</p></div>`;
  const preview=host.querySelector(".draft-view"),rows=Array.from(host.querySelectorAll("[data-index]"));
  function clear(){preview.innerHTML="";preview.hidden=true;}
  rows.forEach((row,i)=>{
    const c=items[i];
    row.querySelector(".draft-pick").onclick=()=>select(c);
    row.querySelector(".draft-thumb").onclick=()=>{
      preview.hidden=false;
      preview.innerHTML=draftMovie(c)+`<div class="sf-head"><button class="text-button">收起预览</button><button class="button primary">选择此片</button></div>`;
      bindClipPlayers(preview,[c.v.clip]);preview.querySelector("video").play().catch(()=>{});
      preview.querySelector(".text-button").onclick=clear;preview.querySelector(".primary").onclick=()=>select(c);
      preview.scrollIntoView({block:"nearest"});
    };
  });
  const search=host.querySelector("input"),buttons=host.querySelectorAll("[data-usage]");
  function filter(){
    clear();
    const query=search?.value.trim().toLowerCase()||"";
    for(const b of buttons)b.setAttribute("aria-pressed",b.dataset.usage===category);
    rows.forEach((row,i)=>{
      const c=items[i];
      const different=category && (c.uses.length?"used":"unused")!==category;
      row.hidden=different||!c.name.toLowerCase().includes(query);
    });
    const note=host.querySelector(".sf-note");
    note.hidden=rows.some(row=>!row.hidden);
    host.querySelector(".draft-options").hidden=!note.hidden;
    if(!note.hidden)note.textContent=query?"没有匹配的草稿":category==="used"?"暂无已使用的草稿":"暂无未使用的草稿，可从「已使用」中选片";
  }
  for(const b of buttons)b.onclick=()=>{
    if(category===b.dataset.usage)return;
    category=b.dataset.usage;
    filter();
  };
  if(search)search.oninput=filter;
  filter();
}
function pickSceneDraft(group,cuts,current,select){
  openSheet("选择视频草稿",`<div class="sf-stack scene-picker">
    ${current?`<div class="pick-current"><span>当前选用 · <b>${htmlText(cuts.get(current)?.name||"原视频已不可用")}</b></span>
      <button id="unbind-draft" class="text-button">取消选用</button></div>`:""}
    <div id="scene-options"></div>
    <p>${htmlText(group.name)} · 提交整剧前需通过监制验收</p></div>`);
  draftPicker(sheet.querySelector("#scene-options"),[...cuts.values()],current,
    `<p class="sf-note">暂无可选草稿。先从剧组画布保存视频。</p>
    <a class="button outline" data-route href="#studio/crews/${group.id}/boards">前往剧组画布</a>`,select,group);
  sheet.querySelector("#unbind-draft")?.addEventListener("click",()=>select(null));
}
function branchDraftPicker(state,id,groups){
  const active=currentCrew(state.team);
  openSheet("从视频草稿投稿",`<div class="sf-stack">
    <h3>${htmlText(editionName(state))} · ${htmlText(state.draft[id].title)}</h3>
    <label class="field">投稿剧组<select class="sf-input" id="posting-crew">${groups.map(g=>
      `<option value="${g.id}" ${g.id===active.id?"selected":""}>${htmlText(g.name)}</option>`).join("")}</select></label>
    <div id="posting-options"></div></div>`);
  const selector=sheet.querySelector("#posting-crew");
  selector.onchange=()=>{
    const group=groups.find(g=>g.id===selector.value);
    const options=draftClips(group).filter(c=>c.v.stage==="accepted"&&validTarget(state,id,c.board,c.v));
    draftPicker(sheet.querySelector("#posting-options"),options,null,
      `<p class="sf-note">暂无可投此节点的已验收草稿。</p><a class="button outline" data-route href="#studio/crews/${group.id}/videos">查看视频草稿</a>`,
      c=>!covered(group.members)?showMissingJobs(group):splitEditor(state,id,group,c.board,c.v,()=>navigate(resolveRoute("#studio/crews/"+group.id+"/videos"))));
  };
  selector.onchange();
}
