"use strict";

// A tree is edited only by adding children, so branch targets always belong to this episode.
function sceneGraph(part,cuts,selected,studio){
  const positions=[];
  let rows=0;
  function place(n,level,parent){
    const p={n,level,parent};
    positions.push(p);
    const children=part.nodes.filter(s=>s.parentId===n.id).map(s=>place(s,level+1,p));
    p.row=children.length?(children[0].row+children.at(-1).row)/2:rows++;
    p.x=18+level*240;p.y=20+p.row*166;
    return p;
  }
  place(part.nodes[0],0,null);
  const width=Math.max(...positions.map(p=>p.x))+210,height=rows*166+22;
  return `<div class="graph-scroll" tabindex="0"><div class="graph-bounds" style="width:${width}px;height:${height}px">
    <div class="scene-graph" style="width:${width}px;height:${height}px">
    <svg width="${width}" height="${height}" aria-hidden="true">${positions.filter(p=>p.parent).map(({x,y,parent:p,n})=>
      `<path class="${n.proposal?"pitch-line":""}" d="M${p.x+184} ${p.y+68} C${x-22} ${p.y+68} ${x-34} ${y+68} ${x} ${y+68}"/>`).join("")}</svg>
    ${positions.map(({x,y,n},i)=>{
      const cut=cuts.get(n.key),clip=cut?.v.clip;
      return `<button type="button" class="assembly-node${n.proposal?" chapter-pitch":n.contest?" clip-poll":""}" data-scene="${n.id}" aria-pressed="${selected===n.id}" style="left:${x}px;top:${y}px">
        <small>${htmlText(n.label||(!i?"开场":part.nodes.some(s=>s.parentId===n.id)?"剧情":"结尾"))}</small>
        ${n.contest?'<span class="clip-badge">投票中</span>':""}
        ${n.proposal?`<span class="pitch-copy">${htmlText(pitchText(studio,n.proposal))}</span>`:clip?`<img src="${htmlText(clip.poster)}" alt="">`:`<span>${icon("plus")}选择视频草稿</span>`}
        <b>${htmlText(n.title||cut?.name||clip?.title||"未命名节点")}</b>
        ${!studio&&sceneReady(cut)?`<i aria-label="分配已确认">${icon("check")}</i>`:""}</button>`;
    }).join("")}
    </div></div></div>`;
}
function zoomTools(){
  return `<div class="sf-actions zoom-tools"><button type="button" data-scale="-1" aria-label="缩小">−</button><button type="button" data-scale="0">100%</button><button type="button" data-scale="1" aria-label="放大">＋</button></div>`;
}
function initialGraphScale(){
  return Math.max(.6,Math.min(1,Math.floor((innerWidth-32)/468*100)/100));
}
function wireGraph(host,activate,scale=initialGraphScale(),onScale){
  const graph=host.querySelector(".scene-graph"),bounds=host.querySelector(".graph-bounds");
  function resize(value){
    scale=Math.min(2,Math.max(.5,value));
    onScale?.(scale);
    bounds.style.width=graph.offsetWidth*scale+"px";
    bounds.style.height=graph.offsetHeight*scale+"px";
    graph.style.transform="scale("+scale+")";
    host.querySelector('[data-scale="0"]').textContent=Math.round(scale*100)+"%";
  }
  host.querySelectorAll("[data-scale]").forEach(b=>b.onclick=()=>resize(+b.dataset.scale?scale+(+b.dataset.scale)*.1:1));
  host.querySelectorAll("[data-scene]").forEach(b=>b.onclick=()=>activate(b.dataset.scene,scale));
  resize(scale);
}
function renderChapterStudio(host,s){
  const nodes=[];
  function visit(id,parentId,label){
    const n=s.saved[id];nodes.push({id,key:id,title:n.title,parentId,label,contest:s.elections[id]?.round?.phase==="voting"});
    for(const o of n.options||[])visit(o.target,id,o.label);
  }
  visit("opening");
  const published=nodes.slice();
  for(const [id,{proposal:p}] of Object.entries(s.elections)){
    if(!p||!s.draft[id]||!published.some(n=>n.id===p.sourceNode)||s.saved[id])continue;
    nodes.push({id,title:p.title,parentId:p.sourceNode,proposal:p,label:p.crew+" · "+pitchStatus(p)});
  }
  const others=Object.keys(s.draft).filter(id=>!nodes.some(n=>n.id===id));
  const cuts=new Map(published.map(n=>[n.id,{v:{clip:s.film.assets[s.saved[n.id].asset]}}]));
  host.innerHTML=`<div class="page studio-page chapter-view">${detailBar("studio-list","返回叙事列表","叙事详情")}
    <div class="sf-head"><h1>${htmlText(s.film.title)}</h1><button id="chapter-preview" class="button primary">预览作品</button></div>
    <div class="crew-toolbar"><button class="button outline" id="active-crew">${icon("people")}选择参演剧组</button></div>
    <div class="sf-head"><h2>剧情分支</h2><div class="map-tools">${nodes.length>published.length?'<button class="text-button" id="locate-ideas">定位提案</button>':""}${zoomTools()}</div></div>
    ${sceneGraph({nodes},cuts,null,s)}
    <div class="sf-head"><button class="button outline" id="chapter-idea">提出新走向</button><select class="sf-input" id="idea-source" aria-label="承接节点">${published.map(n=>`<option value="${n.id}">接在「${htmlText(n.title)}」之后</option>`).join("")}</select></div>
    <div class="drama-grid">${others.map(id=>{
      const p=s.elections[id]?.proposal;
      return `<a class="draft-link" href="${productionHash(s.film,id)}" data-route><span>${htmlText(s.draft[id].title||"新节点")}<small>${p?htmlText([pitchSource(s,p),p.crew,pitchStatus(p)].join(" · ")):"草稿"}</small></span>${icon("right")}</a>`;
    }).join("")}</div></div>`;
  wireGraph(host,id=>navigate(resolveRoute(productionHash(s.film,id))));
  const scroller=host.querySelector(".graph-scroll");
  const start=scroller.querySelector(".assembly-node");
  const rect=start.getBoundingClientRect();
  scroller.scrollTop+=rect.top-scroller.getBoundingClientRect().top+(rect.height-scroller.clientHeight)/2;
  host.querySelector("#locate-ideas")?.addEventListener("click",()=>{
    const el=host.querySelector(".chapter-pitch");
    el.scrollIntoView({block:"center",inline:"center"});
    el.focus({preventScroll:true});
  });
  host.querySelector("#chapter-preview").onclick=()=>navigate(routes.get(routeHash("preview",s.film)));
  host.querySelector("#active-crew").onclick=()=>showCrewRoles(s);
  host.querySelector("#chapter-idea").onclick=()=>proposalDialog(s,null,host.querySelector("#idea-source").value);
}
function previewDrama(host,d,g,chapters,start,back){
  const film=filmStates.get(d.film)?.film||films[0];
  const r={entryId:"preview-"+d.id,title:d.title,synopsis:d.synopsis,group:g.name,cover:d.cover||chapters[0].scenes[0].clip.poster};
  const parts=chapters.map((ch,i)=>chapterState(film,0,i,ch,g,r,true));
  parts.forEach(p=>p.previewParts=parts);
  function view(state){
    viewCleanup?.();
    viewCleanup=mountPlayer(host,{state,film:state.film,story:state.saved,preview:true,draftPreview:true,
      progress:{watched:[],seen:[],preview:true},onVisit:()=>{},onSelect:view,onBack:()=>{viewCleanup();viewCleanup=null;back();}});
    window.scrollTo(0,0);
  }
  view(parts[start]||parts[0]);
}

function renderSeriesEditor(host,page){
  const g=boardMember(page.crewId);
  if(g)ensureDraftExample(g);
  const d=g&&structuredClone(draftList(g).find(item=>item.id===page.draftId));
  if(!d){
    host.innerHTML=`<div class="page drama-choice">${detailBar("crew-list","我的剧组","剧集编排")}<p>仅本剧组成员可查看剧集草稿。</p>
    ${walletIsConnected()?"":'<button class="button primary" id="login">连接钱包</button>'}</div>`;
    host.querySelector("#login")?.addEventListener("click",()=>showWalletConnect(()=>renderPage(page)));
    return;
  }
  const linked=d.parts[page.partIndex]?.nodes.find(n=>n.id===page.sceneId);
  let index=linked?page.partIndex:0,selected=linked?.id||"opening",scale=initialGraphScale();
  if(page.sceneId&&!linked)notify("原节点已移除，已打开剧集编排");
  const active=d.status==="draft",writing=active&&canWriteSeries(g),director=g.members[crewActor].includes("lead");
  const mayBind=active&&g.members[crewActor].some(k=>["lead","video"].includes(k));
  const record=book.requests.find(r=>r.entryId==="series-"+d.id);
  if(writing&&page.topicId&&!d.planId&&!d.film)d.film=page.topicId;
  const persist=()=>saveSeriesDraft(d);
  function draw(){
    const part=d.parts[index],n=part.nodes.find(node=>node.id===selected)||part.nodes[0];
    selected=n.id;
    const state=filmStates.get(d.film);
    const cuts=sceneCuts(d,g);
    const crewSources=new Map(record?crewBoards(g).map(b=>[b.id,b]):[]);
    record?.chapters?.forEach((ch,i)=>ch.scenes.forEach((s,j)=>cuts.set(d.parts[i].nodes[j].key,{v:{clip:s.clip},board:crewSources.get(d.parts[i].nodes[j].key?.split(":")[0])})));
    const children=part.nodes.filter(c=>c.parentId===selected);
    const cut=cuts.get(n.key),picked=mayBind&&cuts.get(page.pick?.key);
    const review=cut&&active&&reviewTakeLabel(g,cut.v);
    const missing=active&&n.key&&!cut;
    const writable=writing?"":"disabled";
    const open=films.filter(canSubmitSeries);
    const canSend=active&&director&&maySendDrama(d,g);
    const blocked=state&&!isPresale(state.film)&&!projectEditAccess(state.film).canEdit;
    const fork=d.type==="从已有剧集分叉";
    const progress=d.parts.flatMap(p=>p.nodes);
    host.innerHTML=`<div class="page assembly">
    <div class="detail-bar"><a href="#studio/crews/${g.id}${page.sceneId?"/videos":""}" data-route data-route-back class="text-button">${icon("left")}${page.sceneId?"返回视频草稿":htmlText(g.name)}</a>
      <span id="draft-status">${active?"自动保存":htmlText(record?.status||"")}</span></div>
    <div class="sf-head"><h1>剧集编排</h1><button id="preview-drama" class="button outline">${icon("play")}预览剧集</button></div>
    <div class="assembly-meta">
      <label>剧集名称<input class="sf-input" id="drama-name" maxlength="36" ${!writing||d.planId?"disabled":""} value="${htmlText(d.title)}" placeholder="输入剧名"></label>
      <label>剧集简介<textarea rows="2" id="drama-intro" ${writable} class="sf-input" maxlength="800" placeholder="介绍故事和主角">${htmlText(d.synopsis)}</textarea></label>
    </div>
    ${writing?`<details class="cover-edit"><summary>剧集封面</summary><input type="file" accept="image/*" id="upload-cover"><img id="drama-art" alt="封面" ${d.cover?'src="'+htmlText(d.cover)+'"':'hidden'}></details>`:""}
    <div class="part-bar"><div class="sf-tabs">${d.parts.map((p,i)=>`<button data-edit-part="${i}" aria-pressed="${i===index}">第 ${i+1} 集</button>`).join("")}
      ${writing?'<button class="text-button" id="add-part">＋ 添加分集</button>':""}</div>
      ${zoomTools()}</div>
    <div class="assembly-layout"><div class="assembly-map">
      <div class="assembly-title"><input class="sf-input" id="part-name" aria-label="本集标题" maxlength="32" placeholder="第 ${index+1} 集标题" value="${htmlText(part.title)}" ${writable}>
      ${writing&&d.parts.length>1?'<button class="text-button" id="drop-part">删除本集</button>':""}</div>
      ${sceneGraph(part,cuts,selected)}
    </div><aside class="scene-editor sf-stack">
    <div class="sf-head"><h3>节点设置</h3>${writing&&n.parentId?'<button class="text-button" id="drop-node">移除分支</button>':""}</div>
    <label>节点名称<input id="scene-title" class="sf-input" maxlength="36" value="${htmlText(n.title)}" placeholder="默认使用片名" ${writable}></label>
    ${active?`<div class="sf-head draft-select"><b>视频草稿</b>
      ${cut?`<span class="board-state" data-status="${cut.v.stage||"pending"}">${draftStatus(cut.v)}</span>`:""}</div>
      ${mayBind?`<button class="button outline pick-video" id="scene-cut">${icon("film")}<span>${cut?htmlText(cut.name):"选择视频草稿"}</span>${cut?"更换":icon("right")}</button>`:cut?`<p>${htmlText(cut.name)}</p>`:"<p>导演或制作可选用视频草稿。</p>"}
      ${missing?'<p class="sf-note">原草稿已退修或已投稿，请重新选片。</p>':""}`:""}
    ${picked&&picked!==cut?`<button class="button outline" id="use-picked">使用《${htmlText(picked.name)}》</button>`:""}
    ${cut?draftMovie(cut):""}
    ${review?`<button class="button outline" id="review-scene">${review}</button>`:""}
    ${cut?.board&&!active?`<a class="text-button" data-route href="${boardURL(g,cut.board)}">来源画布 · ${htmlText(cut.board.name)} ${icon("right")}</a>`:""}
    ${cut&&canSend&&cut.v.stage==="accepted"?`<button class="text-button" id="split-node">${sceneReady(cut)?"✓ 分配已确认":"确认本片分配与授权"} ${icon("right")}</button>`:""}
    ${children.length>1?`<label>选择问题<input id="scene-prompt" class="sf-input" value="${htmlText(n.prompt)}" maxlength="80" ${writable}></label>
      ${children.map((c,i)=>`<label>选项 ${optionLetter(i)}<input class="sf-input" data-answer="${c.id}" value="${htmlText(c.label)}" maxlength="42" ${writable}></label>`).join("")}`:!children.length?`<label>结尾文案<input id="scene-summary" class="sf-input" value="${htmlText(n.summary)}" maxlength="100" placeholder="选填" ${writable}></label>`:""}
    ${writing?`<div class="sf-actions">${children.length?"":'<button class="button outline" id="append-shot">接下一段</button>'}<button class="button outline" id="add-branch">＋ ${children.length?"添加选项":"添加分支"}</button></div>`:""}
    </aside></div>
    <section class="assembly-release sf-stack">
      <div class="sf-head"><h2>整剧提交</h2><span>${d.parts.length} 集 · ${progress.filter(n=>cuts.has(n.key)).length} / ${progress.length} 个节点已选片</span></div>
      <label>所属叙事<select id="drama-topic" class="sf-input" ${!active||!director||d.planId?"disabled":""}>
        <option value="">选择已开盘的叙事</option>${(d.planId?[state.film]:open).map(f=>`<option value="${f.id}" ${d.film===f.id?"selected":""}>${htmlText(f.title)}</option>`).join("")}</select></label>
      ${state?topicRules(state.film):""}
      ${state&&active&&director&&!d.planId?`<details ${fork?"open":""}><summary>分叉创作与授权</summary>
        <label><input type="checkbox" id="is-fork" ${fork?"checked":""}> 从已有剧集分叉</label>
        ${fork?`<div class="sf-stack"><label>来源剧集<select id="fork-source" class="sf-input">${publicSeries(state.film).map(p=>`<option ${d.source===seriesName(p)?"selected":""}>${htmlText(seriesName(p))}</option>`).join("")}</select></label>
        <label>从第几集结尾开始<input id="fork-episode" type="number" min="1" class="sf-input" value="${htmlText(String(d.episode||1))}"></label>
        <label>沿用原片、时长与授权依据<textarea id="fork-rights" class="sf-input">${htmlText(d.rights||"")}</textarea></label></div>`:""}</details>`:""}
      ${active?(!director?"<p>由本组导演确认分配并提交整剧。</p>":blocked?`<div class="sf-head">共创持仓未达标 ${buyTokenLink(state.film)}</div>`:
        `<div class="sf-foot"><span>${d.planId?"整剧需经平台审核":"上架后，新增剧情与选片由投票决定。"}</span><button id="send-drama" class="button primary" ${!state?"disabled":""}>${d.planId?"整剧送审":"提交剧集"}</button></div>`):
        d.status==="review"?'<button id="approve-drama" class="button primary">模拟平台整剧审核通过</button>':
        `<a class="text-button" href="#watch/${d.film}" data-route>查看叙事 ${icon("right")}</a>`}
      <p id="assembly-message" role="status"></p>
    </section></div>`;
    const get=id=>host.querySelector("#"+id);
    function error(msg){get("assembly-message").textContent=msg;notify(msg);}
    function change(){if(persist())draw();}
    function bind(id,fn){const el=get(id);if(el)el.onclick=fn;}
    function label(id,obj,key){
      const input=get(id);if(!input||input.disabled)return;
      input.oninput=()=>{
        obj[key]=input.value;
        if(id==="scene-title")host.querySelector('[data-scene="'+selected+'"] b').textContent=n.title||cut?.name||"未命名节点";
        get("draft-status").textContent=persist()?"已保存":"尚未保存";
      };
    }
    function focusScene(){
      const scroll=host.querySelector(".graph-scroll"),target=scroll.querySelector('[data-scene="'+selected+'"]');
      scroll.scrollLeft=(target.offsetLeft+92)*scale-scroll.clientWidth/2;
      scroll.scrollTop=(target.offsetTop+68)*scale-scroll.clientHeight/2;
    }
    function pickNode(id){
      selected=id;draw();
      if(matchMedia("(max-width:780px)").matches)host.querySelector(".scene-editor").scrollIntoView({block:"nearest"});
    }
    wireGraph(host,pickNode,scale,s=>{scale=s;});focusScene();
    const tab=host.querySelector('.part-bar [aria-pressed="true"]');
    tab.parentElement.scrollLeft=tab.offsetLeft-tab.parentElement.offsetLeft;
    label("drama-name",d,"title");label("drama-intro",d,"synopsis");label("part-name",part,"title");
    label("scene-title",n,"title");label("scene-summary",n,"summary");label("scene-prompt",n,"prompt");
    label("fork-source",d,"source");label("fork-rights",d,"rights");label("fork-episode",d,"episode");
    for(const input of host.querySelectorAll("[data-answer]"))input.oninput=()=>{
      const child=children.find(c=>c.id===input.dataset.answer);
      child.label=input.value;persist();
      host.querySelector('[data-scene="'+child.id+'"] small').textContent=input.value||"分支";
    };
    if(get("upload-cover"))get("upload-cover").onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      try{d.cover=await readProjectImage(file);if(persist()){get("drama-art").src=d.cover;get("drama-art").hidden=false;}}
      catch{error("无法读取封面");}
    };
    if(get("is-fork"))get("is-fork").onchange=e=>{
      d.type=e.target.checked?"从已有剧集分叉":"独立创作新剧集";
      d.source=e.target.checked?seriesName(publicSeries(state.film)[0]):"";d.rights="";d.episode=1;change();
    };
    get("drama-topic").onchange=e=>{d.film=e.target.value;d.type=d.source=d.rights="";change();};
    for(const b of host.querySelectorAll("[data-edit-part]"))b.onclick=()=>{index=+b.dataset.editPart;pickNode("opening");};
    bind("add-part",()=>{index=d.parts.push(freshPart())-1;selected="opening";change();});
    function confirmRemoval(text,action){
      openSheet(text,`<div class="sf-stack"><p>移除后，视频草稿和画布仍会保留。</p><button id="remove-now" class="button primary">确认移除</button></div>`);
      sheet.querySelector("#remove-now").onclick=()=>{sheet.close();action();change();};
    }
    bind("drop-part",()=>confirmRemoval("删除本集及全部分支？",()=>{d.parts.splice(index,1);index=Math.max(0,index-1);selected="opening";}));
    bind("drop-node",()=>confirmRemoval("移除此分支及后续节点？",()=>{
      const ids=new Set([selected]);
      for(const c of part.nodes)if(ids.has(c.parentId))ids.add(c.id);
      part.nodes=part.nodes.filter(c=>!ids.has(c.id));selected=n.parentId;
    }));
    function append(count){
      for(let i=0;i<count;i++)part.nodes.push({...freshPart().nodes[0],id:"n-"+crypto.randomUUID(),parentId:selected});
      change();
      host.querySelector(".graph-scroll").scrollLeft+=90;
      get("scene-prompt")?.focus({preventScroll:true});
    }
    bind("add-branch",()=>append(children.length?1:2));bind("append-shot",()=>append(1));
    if(cut)bindClipPlayers(host,[cut.v.clip]);
    function choose(c){
      if(!mayBind)return;
      if(sheet.open)sheet.close();
      page.pick=null;
      if(!n.title||n.autoTitle===n.title)n.title=n.autoTitle=c?.name||"";
      n.key=c?.key||"";
      change();
    }
    bind("scene-cut",()=>pickSceneDraft(g,cuts,n.key,choose));
    bind("use-picked",()=>choose(picked));
    bind("review-scene",()=>performCutAction("accept",g,cut.board,cut.v,draw));
    function editSheet(c,done){
      splitEditor(state,null,g,c.board,c.v,null,{title:c.name,draft:d,publish:()=>{
        if(!storeBoard(g,c.board))return;
        sheet.close();done();
      }});
    }
    bind("split-node",()=>editSheet(cut,draw));
    bind("preview-drama",()=>{
      try{
        const chapters=record?.chapters||assembleDrama(d,g,cuts,true);
        previewDrama(host,d,g,chapters,index,draw);
      }catch(e){error(e.message);}
    });
    bind("approve-drama",()=>approveDrama(d,g));
    function submit(){
      if(!covered(g.members))return showMissingJobs(g);
      if(!canSend)return error("请选择有权限提交的叙事");
      if(fork&&(!d.rights?.trim()||!(Number.isInteger(+d.episode)&&+d.episode>0)))return error("请填写分叉集数和授权依据");
      const fresh=sceneCuts(d,g);
      try{assembleDrama(d,g,fresh,true);}catch(e){return error(e.message);}
      for(const [i,part] of d.parts.entries()){
        const unreviewed=part.nodes.find(n=>fresh.get(n.key)?.v.stage!=="accepted");
        if(unreviewed){
          index=i;pickNode(unreviewed.id);
          const label=unreviewed.title||fresh.get(unreviewed.key).name;
          return error("第 "+(i+1)+" 集「"+label+"」需先通过监制验收");
        }
      }
      const pending=progress.find(n=>!sceneReady(fresh.get(n.key)));
      if(pending)return editSheet(fresh.get(pending.key),submit);
      openSheet(d.planId?"确认整剧送审":"确认上架",`<div class="sf-stack">
        <h3>${htmlText(d.title)} · ${htmlText(g.name)}</h3><p>${htmlText(state.film.title)}</p>
        ${d.parts.map((p,i)=>`<details><summary>第 ${i+1} 集 · ${htmlText(p.title||p.nodes[0].title)} · ${p.nodes.length} 个节点</summary>
          ${p.nodes.map(n=>`<h4>${htmlText(n.title||fresh.get(n.key).name)}</h4>${splitDisplay(fresh.get(n.key).v.split.map(x=>[x.name,x.role,x.pct]))}`).join("")}</details>`).join("")}
        <p>全部成片已验收，分配与授权已确认。</p>
        ${sharedDraftNote(g,new Set(progress.map(n=>n.key)),d.id)}
        <button class="button primary" id="publish-drama">${d.planId?"提交整剧审核":"整剧上架"}</button></div>`);
      sheet.querySelector("#publish-drama").onclick=()=>publishDrama(d,g);
    }
    bind("send-drama",submit);
  }
  draw();
}
