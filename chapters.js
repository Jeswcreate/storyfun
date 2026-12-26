"use strict";

// Preserve original edition IDs, votes and receipts. Chapters have their own storage
// and production state, but share their series' public identity and audience counts.
function chapterList(item){
  return item.rehearsal ? item.previewParts :
    editions.get(item.film.id).filter(s=>seriesKey(s)===seriesKey(item));
}
function recentChapter(list) {
  return list.reduce((a,b)=>b.progress.started&&(!a.progress.started||b.progress.updatedAt>a.progress.updatedAt)?b:a);
}
function episodeNo(s){return (s.part||0)+1;}
function episodeTitle(s){return s.chapterTitle||s.saved.opening.title;}
function clipForLine(clip,title,lines){
  const cut=renderClip(clip);
  const step=cut.duration/lines.length;
  return {...cut,title,captions:lines.map((line,i)=>[i*step,(i+1)*step,line])};
}

// Follow-up stories use existing scenes with their own scripts. No unreviewed board is read here.
const continuations=[
  [0,"第二个签名","两个人合投的钱，为什么只有一人能签字？",[
    ["opening","转发之前","邮箱里弹出一份英文表格。|朋友说，今晚帮我签了吧。","周然该怎么回？",["先算清各自的份额","先打电话给朋友"]],
    ["a","分成两笔","银行回单只有一个汇款人。|周然把两人的转账按日期摊开。","怎么确认那笔现金？",["翻聊天记录","请朋友补充说明"]],
    ["b","电话那头","「我只是想让你帮我翻译。」|周然把光标移出了签名框。"],
    ["choice","三年前的截图","聊天记录里夹着一张现金收条。|两个人重新填了一份明细。"],
    ["opening","留白","朋友沉默了很久。|「缺的那张收据，我明天去找。」"]
  ]],
  [0,"名单上的陌生人","一封被转发多次的邮件，让周然重新审视自己的承诺。",[
    ["choice","多出的收件人","一封群发邮件里，出现了两人的账户尾号。|收件人名单里多了个陌生人。","先做哪件事？",["找最初的发件人","提醒同一批收件人"]],
    ["a","第一次转发","邮件是从朋友的旧电脑发出去的。|周然等着他解释。","周然接下来怎么做？",["一起核查转发记录","直接撤回邮件"]],
    ["b","群里的提醒","周然只把标题发进群里，提醒大家别转发附件。|一个人私信他，原来邮件里还有第二张表。"],
    ["opening","合租办公室","自动转发的地址还留在旧邮箱里。|两人联系上了接手工位的人。"],
    ["choice","撤不回的副本","周然点下撤回。|陌生人的回复先到了。「我已经删了附件。」"]
  ]],
  [1,"被剪掉的十秒","直播下线后，叶青收到一通要求撤回采访的电话。",[
    ["opening","深夜来电","「请别让我家人认出我。」|叶青看向已经排进早间栏目的采访。","叶青先做什么？",["联系导播下架片段","询问当事人的顾虑"]],
    ["left","最后一遍试听","导播替换了声音。|背景里还响着小区报站声。","只剩十秒，怎么剪？",["连背景声一起去掉","改用文字转述"]],
    ["b","说给谁听","「我只是想跟妈妈亲口说。」|叶青撤下了回放，约好第二天再聊。"],
    ["a","安静的早晨","屏幕上只剩字幕，背景一片安静。|播出前，对方听完了最后一遍。"],
    ["c","记者的笔记","叶青合上电脑，把录音换成一段话。|她把改写的每一个字读给对方听。"]
  ]],
  [2,"四分钟时差","两行几乎相同的金额，能否证明客户曾经转过两次钱？",[
    ["opening","午夜的流水","一笔钱在午夜前汇出，另一笔在午夜后入账。|金额相同，日期却差了一天。","方宁先核对哪一项？",["核对流水号","找经办人还原时间"]],
    ["choice","被遮住的尾号","两张图的尾号都被裁掉了。|客户催着要一份说明。","怎么处理这一栏？",["等银行回单","先出待核对清单"]],
    ["b","夜班柜员","柜员想起了那台慢了四分钟的钟。|方宁把两份记录并排放进档案。"],
    ["a","同一笔","两张回单的流水号完全一致。|方宁划掉重复的一行，把笔交给客户。"],
    ["d","暂存","「这一栏我不能替你确认。」|方宁留下一张附表，约好下次核对。"]
  ]]
];

function scriptedChapter(reels,rows){
  const names=["opening","a","b","c","d","e","f"];
  const scenes=rows.map(([asset,title,text,prompt,labels],i)=>{
    const clip=clipForLine(reels[asset],title,text.split("|"));
    delete clip.editStyle;
    const node={title,asset:names[i]};
    if(labels){
      node.prompt=prompt;
      node.options=labels.map((label,j)=>({label,target:names[2*i+1+j]}));
    }else node.summary=text.split("|").at(-1);
    return {id:names[i],node,clip};
  });
  return scenes;
}

function chapterState(film,head,part,chapter,crew,publication=null,rehearsal=false){
  const list=editions.get(film.id);
  const edition=rehearsal?part:list.length;
  const key=(publication?.entryId||film.id+"-"+head)+"-episode-"+part;
  const storage=Object.fromEntries(Object.keys(keys).map(k=>[k,"storyfun-chapter:"+key+":"+k]));
  storage.route=storage.discovered+":route";
  storage.public=storage.story+":released";
  const get=(k,def)=>rehearsal?def:readLocal(storage[k],def);
  const initial={},assets={},initialProduction={},initialVotes={};
  for(const {id,node,clip,sheet,credits} of chapter.scenes){
    initial[id]=structuredClone(node);
    assets[node.asset]=renderClip(clip);
    const roleSheet=sheet||{crewId:crew.id,name:crew.name,rows:Object.keys(crew.members).map((m,i)=>
      [crew.names?.[m]||accountName(m),roleNames(crew.members[m]),crew.split?.[i]??0])};
    const roles=credits||Object.keys(crew.members).map(m=>({member:m,role:roleNames(crew.members[m])}));
    initialProduction[id]={versions:[{asset:node.asset,sheet:roleSheet,credits:roles,crewId:crew.id,author:roles[0]?.member,seconds:clip.duration,initialScene:true}]};
    initialVotes[id]={current:{version:0,clip:node.asset,credits:roles}};
  }
  const saved=get("public",initial),production=get("production",initialProduction),elections=get("election",initialVotes);
  const f={...film,preproduction:false,assets,story:initial,seriesTitle:publication?.title||film.seriesTitle,
    perspective:publication?"":film.perspective,seriesCover:publication?.cover||film.seriesCover,teaser:publication?.synopsis||film.teaser,comments:[],suggestions:[]};
  restoreSubmittedClips(f,production);
  for(const [id,e] of Object.entries(elections))if(saved[id]&&assets[e.current?.clip])saved[id].asset=e.current.clip;
  const progress=get("route",{watched:[],seen:[],current:"opening",seconds:0,started:false});
  const team=get("team",{nodes:{},grants:{},groups:[structuredClone(book.crewProfiles?.[crew.id]||crew)],active:0});
  return {film:f,edition,head,part,chapterTitle:chapter.title,chapterIntro:chapter.intro,
    entryId:publication?.entryId,publication,compiled:true,rehearsal,storage,saved,progress,watched:progress.watched,
    team:{memberId:crewActor,data:team},production,elections,comments:get("comments",[]),plays:get("plays",{}),
    draft:get("story",structuredClone(saved)),draftBase:structuredClone(saved),zoom:100};
}

function loadSeriesPublication(r){
  const list=editions.get(r.film);
  if(!list||list.some(s=>s.entryId===r.entryId))return;
  const group=r.roster||{name:r.group,id:r.crewId,members:{},createdBy:r.author};
  const chapters=r.chapters||[{title:r.title,scenes:[{id:"opening",node:{title:r.title,asset:"opening",summary:r.synopsis},clip:r.clip,sheet:r.sheet,credits:r.credits}]}];
  const start=list.length;
  chapters.forEach((part,i)=>list.push(chapterState(list[0].film,start,i,part,group,r)));
}
function loadChapters(){
  const list=editions.get(ftxId);
  for(const [head,title,intro,rows] of continuations){
    const root=list[head],part=chapterList(root).length;
    const s=chapterState(root.film,head,part,{title,intro,scenes:scriptedChapter(root.film.assets,rows)},ftxCrews[head]);
    seedChapterVotes(s,root.film.assets);
    list.push(s);
  }
  const published=[...book.requests].reverse().filter(r=>r.status==="已上架"&&r.entryId);
  // Existing local series must retain both their episode numbers and support slots.
  const prior=readLocal("storyfun-before-market-series",null)??published.filter(r=>marketDramas[r.film]).map(r=>r.entryId);
  writeLocal("storyfun-before-market-series",prior);
  for(const r of published)if(prior.includes(r.entryId))loadSeriesPublication(r);
  loadMarketChapters();
  for(const r of published)if(!prior.includes(r.entryId))loadSeriesPublication(r);
}

const dramaIntros={
  "after-last-train":[
    "离截稿只剩一分钟。编辑许遥的两块屏幕，一块是平台公告，一块是读者发来的转账截图。先核对哪个数字，先相信哪一个人，都将改变数万人醒来看到的第一条消息。",
    "周恺刚向同事报出第一笔冻结金额，第二份通知又到了。两笔钱加起来正好够交差，可他总觉得那串编号在哪里见过。",
    "平台失窃的消息传来，陈远接到一通自称来自客服的电话。他等了很久的赔付终于有了下文，条件却是先转两千元。"],
  "ftx-verdict":[
    "宣判当天，周然接到一个两年没联系的朋友打来的电话。当初他们共用一个账户入金，如今只剩一封打不开的邮件。两个人翻找旧回单，也不得不重新谈起当初那句「出了事算我的」。",
    "法庭外，直播倒计时开始了。一名客户愿意讲出自己的经历，却不希望家人从电视上认出他的声音。你将和驻庭记者叶青一起，在每一次切回直播间前决定哪些话可以播出。",
    "客户带来两张回单，要求法务会计方宁把两笔钱都写进报告。第七行的数字关系到一家人接下来的生活。要确认这笔钱，她得先把凭证上的每一分钟都对上。"],
  "fog-harbor":["10 月 11 日凌晨，海岸电台收到一段断断续续的呼叫。弟弟在船上开了比特币合约，价格还在跌。唐澜听见他说「拿柜子里的钱」，那把钥匙却是船长交给她保管的。"],
  "sunday-lost-and-found":["UST 跌破一美元后，沈禾和母亲在电话里吵了一架。母亲让他回车站找一位老朋友。等着他的是一盒录音带和一个薄信封，里面分别藏着一句承诺和一笔没来得及花出去的钱。"]
};

function seriesBylines(state){
  const result=new Map();
  const add=(id,name,rows,work)=>{
    if(!rows?.length)return;
    if(!result.has(id))result.set(id,{name,people:new Map(),work:new Set()});
    const c=result.get(id);
    for(const [name,job] of rows)c.people.set(name+" · "+job,[name,job]);
    c.work.add(work);
  };
  const head=state.head??state.edition;
  const primary=!state.publication&&sampleDirector(state.film,head);
  const fallback=[["林一","导演"],["许宁","编剧"],["陈遇","制作"],["周岚","监制"]];
  for(const part of chapterList(state)){
    for(const [id,node] of Object.entries(part.saved)){
      if(!node.asset)continue;
      const entry=part.elections[id]?.current;
      const sheet=part.production[id]?.versions[entry?.version]?.sheet;
      if(sheet)add(sheet.crewId||sheet.name,sheet.name,sheet.rows,"第 "+episodeNo(part)+" 集 · "+node.title);
      else if(primary)add(primary.id,primary.name,Object.keys(primary.members).map(m=>[accountName(m),roleNames(primary.members[m])]),"第 "+episodeNo(part)+" 集");
      else{
        const group=seriesCrew(state)||state.team.data.groups[0]?.name||"星野剧组";
        const shares=state.film.id===trainId&&head===1&&id==="train-choice"?exampleShares:fallback;
        add(group,group,shares,"第 "+episodeNo(part)+" 集 · "+node.title);
      }
    }
  }
  return [...result.values()];
}

function episodePoster(p){
  const opening=p.film.assets[p.saved.opening.asset].poster;
  return hasChapterBallots(p.film)&&!p.publication&&!p.part?p.film.seriesCover:opening;
}

function mountDramaInfo(host,state,pause,select){
  const parts=chapterList(state),teams=seriesBylines(state);
  const description=state.publication?.synopsis||marketDramas[state.film.id]?.[state.head]?.intro||dramaIntros[state.film.id]?.[state.head??state.edition]||state.film.teaser;
  host.innerHTML=`<div class="drama-intro">
    <h2>剧集介绍</h2><p>${htmlText(description)}</p>
    <div class="story-notes">${illustratedNotes(state)}</div>
    </div><aside class="drama-tools">
    ${parts.length>1?`<div class="chapter-heading"><h2>选集</h2><span>第 ${episodeNo(state)} 集 / 共 ${parts.length} 集</span></div>
      <div class="chapter-strip">${parts.map((p,i)=>`<button type="button" data-part="${i}" aria-pressed="${p===state}">
        <img src="${htmlText(episodePoster(p))}" alt="">
        <span><small>第 ${i+1} 集</small><b>${htmlText(episodeTitle(p))}</b>
        <small>${p===state?"正在观看":p.progress.started?htmlText(playbackLabel(p)):"未观看"}</small></span></button>`).join("")}</div>`:""}
    <div class="drama-cast"><h2>参与剧组</h2>
    ${teams.map((c,i)=>`<button data-team-info="${i}" type="button"><span class="crew-faces">${[...new Set([...c.people.values()].map(person=>person[0]))].slice(0,3).map(crewPortrait).join("")}</span><b>${htmlText(c.name)}</b>${icon("right")}</button>`).join("")}</div>
    </aside>`;
  for(const button of host.querySelectorAll("[data-part]"))button.onclick=()=>select(parts[button.dataset.part]);
  for(const button of host.querySelectorAll("[data-team-info]"))button.onclick=()=>{
    pause();
    const c=teams[button.dataset.teamInfo];
    openSheet(c.name,`<div class="sf-stack"><h3>剧组分工</h3>
      ${castGrid(c)}
      <details><summary>参与制作</summary><p>${[...c.work].map(htmlText).join("、")}</p></details></div>`);
  };
}
