"use strict";

// A canvas is a crew resource. Never use the active project or its selected crew as a fallback.
function memberCrews(){
  return walletIsConnected()?collectCrews().map(entry=>entry.group).filter(g=>Array.isArray(g.members.self)):[];
}
function boardMember(id){
  return memberCrews().find(g=>g.id===id);
}
function boardKey(group){
  return "storyfun-canvases-v1:"+demoWallet.address+":"+group.id;
}
function boardURL(group,board){
  return `#studio/crews/${group.id}/canvas/${board.id}`;
}
function boardMediaKey(group,board){
  return (ftxSession?ftxPrefix:"")+boardKey(group)+"/"+board.id;
}
function blankBoard(group,name,id=crypto.randomUUID()){
  return {id,name,crewId:group.id,script:"",prompt:"",image:"",video:"",ratio:"16:9",mode:"图生视频",seconds:6,versions:[],comments:[]};
}

// Only the playable render and its display metadata can leave the canvas.
function renderClip(clip){
  if(!clip?.file)return;
  const {file,poster,duration,title,editStyle,captions=[]}=clip;
  return {file,poster,duration,title,editStyle,captions:structuredClone(captions)};
}
function restoreSubmittedClips(film,production){
  for(const data of Object.values(production))for(const v of data.versions||[]){
    if(v.publishedCut&&v.asset.startsWith("cut-"))film.assets[v.asset]=renderClip(v.publishedCut);
  }
}

function seedBoards(group){
  const boards=[];
  const example=ftxCrews.slice(0,3).findIndex(g=>g.id===group.id);
  if(ftxSession&&example!==-1){
    const s=editions.get(ftxId)[example], sample=ftxCases[example];
    const board=blankBoard(group,["回单上的名字","直播间的停顿","账本特写"][example],"sample");
    const clip=renderClip(s.film.assets[s.film.story[sample.node].asset]);
    clip.title=board.name;
    board.script=sample.premise;
    const writer=Object.keys(group.members).find(k=>group.members[k].includes("script"));
    if(writer)board.comments.push({author:accountName(writer),role:"编剧",subject:"文字",text:sample.note||sample.premise,crewId:group.id});
    board.prompt=sample.note||"保留环境音，切入细节特写，停顿后再揭示线索。";
    const maker=Object.keys(group.members).find(k=>group.members[k].includes("video"));
    board.versions.push({clip,crewId:group.id,author:maker,ratio:"16:9",seconds:clip.duration,prompt:board.prompt});
    board.image="poster:own-0";
    board.video="clip:own-0";
    boards.push(board);
  }
  for(const states of editions.values())for(const s of states){
    // Legacy node drafts were shared. A recording of participation alone never proves ownership.
    const ownComments=(s.comments||[]).filter(c=>c.crewId===group.id);
    const ids=new Set([...Object.keys(s.production),...ownComments.map(c=>c.node)]);
    for(const id of ids){
      const old=s.production[id]||{};
      const comments=ownComments.filter(c=>c.node===id);
      const mine=(old.versions||[]).map((v,i)=>({v,i})).filter(({v})=>{
        if(v.ftxSample||v.publishedCut)return false;
        const owners=[v.crewId,v.sheet?.crewId,s.team.data.groups[v.owner]?.id].filter(Boolean);
        return owners.length&&owners.every(key=>key===group.id);
      });
      if(!mine.length&&!comments.length&&old.crewId!==group.id)continue;
      const b=blankBoard(group,"旧稿 · "+(s.draft[id]?.title||editionName(s)),`legacy-${s.film.id}-${s.edition}-${id}`);
      b.comments=structuredClone(comments);
      b.legacy={film:s.film.id,edition:s.edition,node:id};
      for(const {v,i} of mine){
        const clip=renderClip(s.film.assets[v.asset]);
        const entry=s.elections[id];
        const accepted=entry?.current?.version===i||[entry?.round,entry?.nextRound].some(r=>r?.candidates[i]?.status==="approved");
        const imported={...structuredClone(v),clip};
        if(accepted)Object.assign(imported,{stage:"published",target:{filmId:s.film.id,edition:s.edition,node:id}});
        b.versions.push(imported);
        if(v.reference){
          b.permissions??={};
          const grant=v.reference.permissionKey||v.reference.key;
          b.permissions[grant]=old.permissions?.[grant];
          b.versions.at(-1).reference.targetEdition=s.edition;
        }
      }
      const source=old.crewId===group.id?old:mine.at(-1)?.v;
      for(const key of ["script","prompt","mode","seconds","ratio","image","video"]){
        if(source?.[key]!=null)b[key]=source[key];
      }
      boards.push(b);
    }
  }
  return boards;
}

function crewBoards(group){
  if(!boardMember(group.id))return [];
  const list=readLocal(boardKey(group),null);
  if(list)return list.filter(b=>b.crewId===group.id);
  const initial=seedBoards(group);
  if(initial.length)writeLocal(boardKey(group),initial);
  return initial;
}
function storeBoard(group,board){
  if(!boardMember(group.id)||board.crewId!==group.id)return false;
  const others=crewBoards(group).filter(b=>b.id!==board.id);
  return writeLocal(boardKey(group),[board,...others]);
}
function newBoardDialog(group){
  if(!boardMember(group.id))return;
  openSheet("新建画布",`<form class="sf-stack" id="new-board"><p>${htmlText(group.name)} · 仅本组成员可见</p>
    <label class="field">画布名称<input name="title" maxlength="32" required placeholder="例如，雨夜里的第二通电话" autocomplete="off"></label>
    <p role="status">可以先创作，导演投稿时再选命题和剧集。</p><button class="button primary">创建并打开</button></form>`);
  const form=sheet.querySelector("#new-board");
  form.onsubmit=e=>{
    e.preventDefault();
    const name=form.elements.title.value.trim();
    if(!name)return form.querySelector("[role=status]").textContent="请填写画布名称";
    const b=blankBoard(group,name);
    if(!storeBoard(group,b))return form.querySelector("[role=status]").textContent="无法保存画布，请检查成员权限和存储空间。";
    navigate(resolveRoute(boardURL(group,b)));
  };
}
function boardCards(group,boards,choosing=false){
  return boards.map(b=>{
    const cut=b.versions.at(-1);
    const info=`<span class="board-cover">${cut?.clip?.poster?`<img src="${htmlText(cut.clip.poster)}" alt="">`:icon("spark")}</span>
      <span><b>${htmlText(b.name)}</b><small>${b.versions.length?`${b.versions.length} 部成片 · ${cutStatus(cut)}`:"创作中"}</small></span>${icon("right")}`;
    return choosing?`<button class="board-tile" data-pick-board="${b.id}">${info}</button>`:
      `<a class="board-tile" href="${boardURL(group,b)}" data-route>${info}</a>`;
  }).join("");
}
function mountBoards(host,group){
  const boards=crewBoards(group);
  host.innerHTML=`<div class="sf-head"><h2>剧组画布 <small>仅本组可见</small></h2><button class="button outline" id="create-board">${icon("plus")}新建画布</button></div>
    ${boards.length?`<div class="board-grid">${boardCards(group,boards)}</div>`:`<p class="sf-note">还没有画布。可以先创作，再选择投稿的剧集和节点。</p>`}`;
  host.querySelector("#create-board").onclick=()=>newBoardDialog(group);
}
function chooseBoard(state,borrowNode){
  const available=memberCrews().filter(g=>!borrowNode||g.members.self.includes("video")&&crewCanEnter(state,g));
  if(!available.length){
    openSheet("我的剧组",`<div class="sf-stack"><p>${borrowNode?"引用落选片需要本组的制作岗位和该命题的共创资格。":"创建或加入剧组后，即可使用剧组画布。"}</p><a class="button primary" href="#studio/crews" data-route>我的剧组</a></div>`);
    return;
  }
  const active=currentCrew(state.team).id;
  openSheet(borrowNode?"引用至剧组画布":"我的剧组画布",`<div class="sf-stack"><label class="field">剧组<select id="board-group">${available.map(g=>
    `<option value="${g.id}" ${active===g.id?"selected":""}>${htmlText(g.name)}</option>`).join("")}</select></label><div id="board-list"></div></div>`);
  const select=sheet.querySelector("#board-group"),host=sheet.querySelector("#board-list");
  function draw(){
    const g=available.find(group=>group.id===select.value);
    const list=crewBoards(g);
    host.innerHTML=`<div class="sf-stack">${boardCards(g,list,!!borrowNode)}
      <button class="button outline" id="create-board">${icon("plus")}新建画布</button></div>`;
    host.querySelector("#create-board").onclick=()=>newBoardDialog(g);
    host.querySelectorAll("[data-pick-board]").forEach(b=>b.onclick=()=>{
      const board=list.find(item=>item.id===b.dataset.pickBoard);
      showVideoLibrary(state,borrowNode,board,g,()=>navigate(resolveRoute(boardURL(g,board))));
    });
  }
  select.onchange=draw;
  draw();
}
function boardComments(group,board,subject){
  if(!boardMember(group.id))return;
  const roles=group.members.self;
  openSheet("画布批注",`<div class="sf-stack"><p>${htmlText(group.name)} · ${htmlText(board.name)}</p>
    <div class="comments" aria-live="polite">${board.comments.slice().reverse().map(c=>`<article><div><strong>${htmlText(c.author)}</strong>
    <span>${htmlText(c.role)} · ${htmlText(c.subject||"画布")}</span></div><p>${htmlText(c.text)}</p></article>`).join("")||"暂无批注"}</div>
    ${roles.length?`<form class="comment-form" id="board-comment"><label class="field">批注到 ${htmlText(subject)}
      <textarea name="comment" maxlength="160" required rows="3" placeholder="写下你的修改意见"></textarea></label>
      <button class="button primary">添加批注</button></form>`:"<p>分配岗位后可添加批注。</p>"}</div>`);
  const form=sheet.querySelector("#board-comment");
  if(form)form.onsubmit=e=>{
    e.preventDefault();
    const value=form.elements.comment.value.trim();
    if(!value||!boardMember(group.id)?.members.self.length)return;
    board.comments.push({author:"我",role:roleNames(roles),text:value,subject,crewId:group.id});
    if(!storeBoard(group,board)){board.comments.pop();return notify("批注未保存");}
    boardComments(group,board,subject);
  };
}
function openCrewCanvas(host,page){
  const group=boardMember(page.crewId);
  const board=group&&crewBoards(group).find(b=>b.id===page.boardId);
  if(!board){
    host.innerHTML=`<div class="page production-page">${detailBar("crew-list","返回我的剧组","剧组画布")}<section class="hub-blank">
      ${icon("people")}<h2>${walletIsConnected()?"画布不存在或无权访问":"请先连接钱包"}</h2><p>只有所属剧组的成员可以打开画布。</p>
      ${walletIsConnected()?"":'<button class="button primary" id="board-login">连接钱包</button>'}</section></div>`;
    const connect=host.querySelector("#board-login");
    if(connect)connect.onclick=()=>showWalletConnect();
    return;
  }
  return renderProduction(host,group,board);
}

function publicCuts(state,id){
  const e=branchElection(state,id), versions=state.production[id]?.versions||[];
  const items=[];
  const current=state.film.assets[e.current?.clip||state.saved[id]?.asset];
  if(current)items.push({clip:current,v:versions[e.current?.version],label:"当前分支视频",current:true});
  for(const r of [e.round,e.nextRound]){
    if(!r||!["voting","review"].includes(r.phase))continue;
    for(const [k,c] of branchEntries(r,true)){
      if(c.incumbent||+k===e.current?.version)continue;
      const v=versions[k], clip=state.film.assets[v?.asset];
      if(clip)items.push({clip,v,label:r.phase==="voting"?"参选片 · 投票中":"参选片 · 等待开票",index:k});
    }
  }
  return items;
}

function renderBranch(host,state,id){
  const {film}=state, node=state.draft[id], e=branchElection(state,id);
  const cuts=publicCuts(state,id), p=e.proposal;
  const early=isPresale(film);
  const voting=!early&&(e.round?.phase==="voting"||p?.phase==="voting");
  const ready=!early&&!voting&&[e.round,e.nextRound].some(r=>r?.phase==="review"&&branchEntries(r,true).length);
  const records=Object.keys(e.archive||{}).filter(k=>{
    const v=state.production[id]?.versions[k];
    return v&&!v.reference&&v.author==="self"&&+k!==e.current?.version;
  });
  host.innerHTML=`<div class="production-page page branch-page">
    <div class="detail-bar"><nav class="production-path">
      <a ${routeLink("studio-detail",film,true)}>${icon("left")}返回剧情分支</a><span>${htmlText(editionName(state))}</span>
    </nav><button class="text-button" id="branch-settings">${icon("sliders")}剧情设置</button></div>
    <div class="branch-head">
      <div><span class="hub-label">${p?"剧情提案 · "+pitchStatus(p):"分支详情"}</span><h1>${htmlText(node.title||"未命名节点")}</h1></div>
      <button id="open-boards" class="button outline">${icon("people")}剧组画布</button>
    </div>
    ${p?`<section class="branch-pitch"><b>${htmlText(p.crew||"提案剧组")}</b>
      <p>${pitchSource(state,p)?"接在「"+htmlText(pitchSource(state,p))+"」之后。":""}${htmlText(pitchText(state,p))}</p></section>`:""}
    <div class="branch-head">
      <h2>分支视频${e.round?.phase==="voting"?` <small>第 ${e.round.number} 轮 · 截止后揭票</small>`:""}</h2>
      ${voting?`<a id="branch-vote" class="button primary" ${seriesVoteLink(state)}>${p?.phase==="voting"?"提案投票":"前往投票"}${icon("right")}</a>`:
        ready?'<button class="button primary" id="open-round">演示进入下轮投票</button>':
        e.history?`<a class="text-button" ${historyLink(film)}>历史投票 ${icon("right")}</a>`:""}
    </div>
    <div class="branch-cuts">${cuts.map(({v,clip,label,current,index})=>`<article class="branch-cut${current?" incumbent":""}">
      <div><video controls playsinline preload="metadata" src="${htmlText(clip.file)}" poster="${htmlText(clip.poster)}" aria-label="${htmlText(clip.title)}"></video>
      <span>${current?icon("check"):""}${label}</span></div>
      <div><h3>${htmlText(clip.title)}</h3><p>${htmlText(v?.sheet?.name|| (current?"正片": ["光影剧组","星野剧组","拾帧剧组"][index%3]))} · ${mediaTime(clip.duration)}</p>
        ${originLine(v)}${v?.sheet?`<details><summary>署名与分配</summary>${splitDisplay(v.sheet.rows)}</details>`:""}</div>
    </article>`).join("")||`<div class="hub-blank"><h3>暂无分支视频</h3><p>${early?"预售期由获批剧组统一提交首版。":p&&p.outcome!=="winner"?"提案通过后，导演可以向这个节点投稿。":"剧组内部验收后，由导演在画布中投稿。"}</p></div>`}</div>
    <div class="branch-tools">
      ${!early&&eligibleToProduce(state,id)&&node.title.trim()&&memberCrews().some(g=>g.members.self.includes("video")&&crewCanEnter(state,g))?`<button id="borrow-video" class="text-button">${icon("branch")}引用落选视频</button>`:""}
      ${records.map(k=>`<button class="text-button" data-credit="${[film.id,state.edition,id,k].join("/")}">${branchVersionLabel(k)} · 领取 AI 额度（不能提现）</button>`).join("")}
    </div>
    </div>`;
  bindClipPlayers(host,cuts.map(item=>item.clip));
  host.querySelector("#open-boards").onclick=()=>chooseBoard(state);
  host.querySelector("#branch-settings").onclick=()=>navigate(routes.get(routeHash("studio-detail",film)),false,id);
  const start=host.querySelector("#open-round");
  if(start)start.onclick=()=>{startRound(state,id);renderBranch(host,state,id);};
  const vote=host.querySelector("#branch-vote");
  if(vote)vote.onclick=event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey)return;
    event.preventDefault();
    event.stopPropagation();
    navigate(resolveRoute(vote.hash));
    const n=activeRounds(film).filter(x=>activePage.voteEdition==null||x.state.edition===activePage.voteEdition)
      .findIndex(x=>x.id===id&&x.state.edition===state.edition&&x.idea===(p?.phase==="voting"));
    host.querySelector(`[data-ballot="${n}"]`)?.scrollIntoView({block:"start"});
  };
  const borrow=host.querySelector("#borrow-video");
  if(borrow)borrow.onclick=()=>chooseBoard(state,id);
  for(const b of host.querySelectorAll("[data-credit]")){
    const key=b.dataset.credit;
    b.onclick=()=>{
      if(!book.credits.includes(key)){book.credits.push(key);persistModel();}
      b.disabled=true;
      b.textContent="AI 额度已领";
    };
    if(book.credits.includes(key))b.onclick();
  }
}
function bindClipPlayers(host,clips){
  host.querySelectorAll("video").forEach((video,i)=>{
    const clip=clips[i];
    video.onplay=()=>{
      for(const other of host.querySelectorAll("video"))if(other!==video)other.pause();
      if(video.textTracks.length||!window.VTTCue||!clip?.captions)return;
      const track=video.addTextTrack("subtitles","中文","zh");
      track.mode="showing";
      for(const [a,b,line] of clip.captions)track.addCue(new VTTCue(a,b,line));
    };
  });
}
