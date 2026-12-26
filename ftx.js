"use strict";

// 三部剧集共用一个叙事。案例只挂在制作草稿和投票上，未选中的素材不进入播放树。
const ftxId = "ftx-verdict";
const ftxCrews = [
  ["trace", "拾证剧组", ["程一", "季夏", "罗安", "谢乔"], "lead", [28,24,36,12]],
  ["live", "声场剧组", ["许沐", "左琳", "顾北", "蒋妍"], "video", [25,25,35,15]],
  ["ledger", "微距剧组", ["丁远", "邹蕾", "田乐", "许辰"], "review", [30,22,33,15]],
  ["cut", "倒带剧组", ["纪遥", "秦昭", "方圆", "路宁"], null, [25,15,35,15]],
  ["note","留白剧组",["于平","茅冬","钟颖","陆菲"],null,[24,22,32,12]],
  ["boom","拾音剧组",["苏南","孟瑶","赵骁","裴音"],null,[20,20,36,14]],
  ["clock","秒针剧组",["张岩","曲悠","柳维","季遥"],null,[26,16,38,10]],
  ["rain","雨幕剧组",["钱远","何晴","严朝","顾然"],null,[23,22,33,12]],
  ["carbon","复写剧组",["温倩","方玥","高和","于斌"],null,[22,18,35,15]],
  ["desk","长镜剧组",["程晏","莫雨","孟璇","陈俞"],null,[25,20,32,13]]
].map(([key,name,names,seat,split])=>{
  const id="ftx-"+key, members={};
  requiredJobs.forEach((role,i)=>{
    const member=ftxSession && seat===role?"self":key+"-"+role;
    if(member!=="self")teamMembers[member]={name:names[i],role,color:["#efbe7a","#8bbaff","#70c7b3","#d6a2ff"][i]};
    members[member]=[role];
  });
  return {id,name,members,split,createdBy:Object.keys(members)[0]};
});
const ftxCases = [
  {
    node:"opening", sourceNode:"a",
    premise:"周然找到了两人的入金记录。汇款人一栏，写的却只有朋友的名字。",
    pitches:[
      ["trace","第二个签名","周然发现回单背面还有一个签名。要不要请当年的合伙人加入这通电话？",1820],
      ["cut","我替你兜底","朋友放出两年前的语音。周然听见自己说「亏了算我的」。他得决定，这句话今天还算不算数。",1230],
      ["note","退回的那一半","周然查到一笔转给朋友的退款。朋友却说那是还房租。两人各自翻出一份旧账本，记的完全不同。",0]
    ],
    focus:"从工位、来电或两年前的约定开场，哪个版本更能让你理解周然的犹豫？", style:"工位来电", support:420000,
    counts:[4620,3480,2900],
    cuts:{
      cut:["未接来电",["那通没接的电话",9,"手机第三次亮起，周然才接。","「判了二十五年。咱俩存进去的钱呢？」","两年前，正是他劝朋友一起开了 FTX 账户。"]],
      note:["回忆开场",["两年前的约定",9,"「放一起，咱俩也好对账。」周然记得自己说过这话。","两年后，FTX 创始人被判二十五年。","电话里，朋友问他。「那笔钱，你还记得多少？」"]]
    },
    lineup:["cut","note"],
    note:"把两个人当年一起开户的约定留到电话接通后再揭开。"
  },
  {
    node:"train-choice", sourceNode:"train-choice",
    premise:"离直播只剩十秒。受访人担心父亲听出口音，知道他动了家里的养老钱。",
    pitches:[
      ["live","撤回的十秒钟","客户不愿播出原声，却递给叶青一张手写纸条。导播能否赶在切入直播前换成字幕？",970],
      ["boom","变声之后","叶青把处理过的录音放给他听。口音消失了，可父亲常说的那句口头禅还在。他按下了重录键。",2310],
      ["clock","把镜头转过来","叶青撤下采访，转身面对镜头。她准备公开更正自己上一次报道里说错的赔款日期。",1540],
      ["rain","先给爸打电话","他请叶青关掉麦克风，拨通了家里的电话。父亲只问了一句「你是不是在法院门口？」",0]
    ],
    focus:"叶青只剩十秒决定是否播出原声。哪一版最能让你感到受访人的顾虑？", style:"现场采访", support:350000,
    counts:[3920,4350,3640,3090],
    cuts:{
      cut:["客户叫停",["听得出是我",7,"回放里那句「那是我爸的养老钱」刚响起，他就抬起手。","「等一下。这口音，我爸一听就知道是我。」"]],
      boom:["耳机试听",["耳机里的声音",7,"「那是我爸的养老钱。」叶青把耳机递给受访人。","他只听了半句。「我说话这个调，他肯定听得出。」"]],
      clock:["导播倒计时",["导播在等",7,"「十七秒后切你。」导播催叶青确认那段采访。","「我爸会认出这口音。」受访人摘下耳机，离直播只剩十秒。"]],
      rain:["雨夜独白",["乡音",7,"雨声淹没了大半段采访。叶青刚松了口气。","「刚才那个尾音，我爸一听就知道是我。」"]]
    },
    lineup:["boom","clock","rain"],
    note:"原声只在耳机里试听。注意保留客户叫停的那一拍。"
  },
  {
    node:"choice", sourceNode:"choice",
    premise:"方宁手里的两张回单都是八千美元，日期差一天，流水号各缺一半。",
    pitches:[
      ["ledger","银行的第三封信","方宁发现一封被退回的对账邮件。让客户重发原件，还是先核对银行留底的副本？",0],
      ["carbon","复印店的底稿","小票右侧的切口一模一样。方宁赶到打烊的复印店，老板却说两份回单是两个人送来的。",1670],
      ["desk","签字之前","主管催方宁在汇总表上签字。她当着客户的面划掉总额，决定追查第八行是谁填的。",880]
    ],
    focus:"同一笔钱会不会记了两次？哪一版最能让你看清方宁发现的疑点？", style:"金额对照", support:230000,
    counts:[2750,2750,1900],
    cuts:{
      cut:["灯下查验",["隔了一天",7,"方宁把两张残缺的回单叠在灯下。日期错开一天。","编号都只剩一半。两张金额却分毫不差。"]],
      carbon:["回单叠印",["缺了半截的编号",7,"方宁把两张回单对着灯。撕掉的那一半，正好是流水号。","金额都是八千美元。可左边的日期比右边早一天。"]],
      desk:["夜班长镜头",["方宁停了笔",7,"方宁抄完第七行。八千美元。下一行，又是八千。","日期隔了一天。她移开笔尖，两个编号都只剩一半。"]]
    },
    lineup:["carbon","desk"],
    note:"两笔金额同时出现，下一镜再让观众注意到残缺的编号。"
  }
];

// 旧剪辑保留原署名，供历史结果、已有选票和跨节点引用使用。
const ftxByKey = new Map(ftxCrews.map(group=>[group.id,group]));
ftxCases.forEach(({node,style,cuts},i)=>{
  const episode=ftxEpisodes[i], key=episode.story[node].asset;
  episode.clips[key].editStyle=style;
  for(const [asset,[editStyle,script]] of Object.entries(cuts)){
    const clip=newsreel(episode.reel+"-"+asset,{[key]:script})[key];
    episode.clips[asset]={...clip,editStyle};
  }
});

function ftxVersion(film,asset,crew,original,prompt){
  const {versions,...settings}=defaultProduction(film,{asset});
  const credits=Object.entries(crew.members).map(([member,[role]])=>({member,role:roleNames([role])}));
  const rows=credits.map(({member,role},i)=>[accountName(member),role,crew.split[i]]);
  if(crew!==original){
    // Original writing receives ten points. Guest sample sheets already reserve those points.
    if(crew.split.reduce((a,b)=>a+b,0)===100)rows[1][2]-=10;
    const author=Object.keys(original.members)[1];
    credits.push({member:author,role:"原编剧"});
    rows.push([accountName(author),"原编剧",10]);
  }
  return {...settings,asset,ftxSample:true,crewId:crew.id,author:credits[2].member,credits,
    seconds:film.assets[asset].duration,prompt,sheet:{crewId:crew.id,name:crew.name,rows}};
}

function seedFtx(state){
  const {film,edition,team,draft,saved,production,elections,storage}=state;
  const example=ftxCases[edition];
  if(film.id!==ftxId||!example)return;
  const crew=ftxCrews[edition],{node,counts,note}=example;
  // 旧版会在首次访问全站时自动建轮。只扩充尚未操作的预设轮次，不重置快照和截止时间。
  const previous=elections[node],round=previous?.round;
  const untouched=previous?.ftxSample && !previous.lineup && round?.number===2 &&
    round.phase==="voting" && Date.now()<round.started+48*3600000 && !previous.nextRound &&
    !Object.keys(round.votes).length && !production[node]?.versions.length;
  const lineup=previous?.lineup??(previous&&!untouched?["cut"]:example.lineup);
  const guests=lineup.map(asset=>ftxByKey.get("ftx-"+asset));
  // Preserve indices and selected roles on existing projects.
  if(!readLocal(storage.team,null)){
    team.data.groups=[structuredClone(crew)];
    team.data.active=0;
  }
  for(const guest of guests){
    if(!team.data.groups.some(g=>g.id===guest.id))team.data.groups.push(structuredClone(guest));
  }
  if(!state.comments.length && !readLocal(storage.comments,null)){
    state.comments.push({node,author:accountName(Object.keys(crew.members)[1]),role:"编剧",text:note});
  }

  // 一条走向对应一份独立的表决记录。首条沿用旧键，保留原有选票和历史。
  const base="pitch-"+ftxEpisodes[edition].reel;
  const firstProposal=elections[base]?.proposal;
  const running=firstProposal?.phase==="voting" && Date.now()<firstProposal.started+48*3600000;
  const started=running?firstProposal.started:Date.now();
  const snapshot=running?firstProposal.snapshot:account(film).snapshot;
  example.pitches.forEach(([key,title,outline,votes],i)=>{
    const group=ftxByKey.get("ftx-"+key),id=i?base+"-"+key:base;
    if(!team.data.groups.some(g=>g.id===group.id))team.data.groups.push(structuredClone(group));
    draft[id]??={title,script:outline,asset:"",crewId:group.id,standalone:true};
    state.draftBase[id]??=structuredClone(draft[id]);
    const entry=elections[id]??={};
    if(!entry.proposal){
      const proposal={...newProposal(state,title),crew:group.name,crewId:group.id,outline,started,snapshot};
      proposal.candidates[0].initialVotes=votes;
      entry.proposal=proposal;
    }
    entry.proposal.sourceNode??=example.sourceNode;
  });

  for(const [id,original] of Object.entries(film.story)){
    const prior=elections[id];
    if(!saved[id]||!draft[id]||(!prior?.ftxSample && (prior||saved[id].asset!==original.asset)))continue;
    const data=production[id]??=defaultProduction(film,original);
    function include(asset,group,prompt){
      const index=data.versions.findIndex(v=>v.ftxSample&&v.asset===asset);
      return index>=0?index:data.versions.push(ftxVersion(film,asset,group,crew,prompt))-1;
    }
    const winner=ftxSession&&ftxGuestWinner(edition,id);
    const owner=winner&&(prior?.guestWinner||(!prior?.round&&!prior?.nextRound))?ftxByKey.get("ftx-"+winner[0]):crew;
    const first=include(original.asset,owner,id===node?note:"");
    const entry=elections[id]??={ftxSample:true,current:{version:first,clip:original.asset,credits:data.versions[first].credits}};
    if(id!==node){
      if(ftxSession)attachFtxBallot(state,id,first,entry,include,winner);
      continue;
    }
    const indices=[first,...lineup.map((asset,j)=>include(asset,guests[j],example.cuts[asset][0]))];
    entry.lineup=lineup;
    if(prior&&!untouched)continue;
    if(!prior){
      const started=Date.now(),votes=[3260,2940,3570][edition];
      entry.history=ftxFirstResult(state,id,first,votes);
      entry.round={number:2,phase:"voting",started,snapshot:account(film).snapshot,votes:{}};
    }
    entry.round.focus=example.focus;
    entry.round.candidates=Object.fromEntries(indices.map((index,j)=>[index,{
      status:"approved",incumbent:index===first,initialVotes:counts[j],author:data.versions[index].author
    }]));
  }
}

// The optional rehearsal lives only in this tab. Never credit the normal demo wallet.
function ftxTry(film,view,hash=routeHash(view,film)){
  if(!hasChapterBallots(film)||ftxSession)return "";
  return `<a class="text-button ftx-try" href="?demo=${film.id===ftxId?"ftx":"crypto"}${hash}">体验${view==="vote-detail"?"投票":"剧组共创"} ${icon("right")}</a>`;
}
// Only the FTX rehearsal can select a roster member. The simulated wallet and its ballot stay the same.
const demoSeat=ftxSession&&new URLSearchParams(location.search).get("as");
const crewActor=demoSeat&&ftxCrews.some(g=>Object.hasOwn(g.members,demoSeat))?demoSeat:"self";
function switchFtxMember(){
  if(!ftxSession)return;
  if(!walletIsConnected())return showWalletConnect();
  const choices=ftxCrews.map(g=>book.crewProfiles?.[g.id]||g);
  const active=activePage.crewId||currentCrew(filmStates.get(ftxId).team).id;
  const initial=choices.find(g=>g.id===active&&g.members[crewActor])||choices.find(g=>g.members[crewActor])||choices[0];
  openSheet("切换演示身份",`<form class="sf-stack" id="ftx-person">
    <label class="field">演示剧组<select name="crew">${choices.map(g=>
      `<option value="${g.id}" ${initial===g?"selected":""}>${htmlText(g.name)}</option>`).join("")}</select></label>
    <div class="ftx-people" role="group" aria-label="选择剧组成员"></div>
    <p>按该成员的岗位进入画布。各成员共用本标签页的演示钱包和投票记录。</p>
    <button class="button primary">进入剧组</button></form>`);
  const form=sheet.querySelector("#ftx-person"), select=form.elements.crew;
  const roster=()=>choices.find(g=>g.id===select.value);
  function draw(){
    const g=roster();
    const preferred=g.members[crewActor]?crewActor:g.members.self?"self":g.createdBy;
    const people=crewMembers(g).filter(p=>ftxCrews.some(c=>Object.hasOwn(c.members,p.id)));
    form.querySelector(".ftx-people").innerHTML=people.map(p=>`<label>
      <input type="radio" name="actor" value="${htmlText(p.id)}" ${preferred===p.id?"checked":""} required>
      ${memberAvatar(p)}<b>${htmlText(p.id==="self"?"原演示账户":p.name)}</b><small>${htmlText(p.role)}</small></label>`).join("");
    const keep=activePage.boardId&&activePage.crewId===g.id;
    form.querySelector("button").textContent=keep?"返回当前画布":"进入剧组画布";
  }
  select.onchange=draw;
  draw();
  form.onsubmit=event=>{
    event.preventDefault();
    const g=roster(), actor=form.elements.actor.value;
    if(!g.members[actor])return;
    const url=new URL(location.href);
    if(actor==="self")url.searchParams.delete("as");else url.searchParams.set("as",actor);
    if(!activePage.boardId||activePage.crewId!==g.id)url.hash="studio/crews/"+g.id;
    sheet.close();
    if(actor===crewActor)navigate(resolveRoute(url.hash));else location.assign(url.href);
  };
}

function ftxModeBar(){
  if(!ftxSession)return;
  const strip=document.createElement("div");
  const label=marketSession?"币圈":"FTX";
  const back=marketSession && marketDramas[activePage.film?.id] ? activePage.hash :
    marketSession ? (activePage.vote?"#vote":"#studio") : (activePage.vote?"#vote/ftx-verdict":"#studio/ftx-verdict");
  strip.className="ftx-mode";
  strip.innerHTML=`<span>${label}演示 · ${crewActor==="self"?"原账户":htmlText(teamMembers[crewActor].name)}</span>
    <button type="button" id="ftx-switch">切换身份</button><button type="button" id="ftx-reset">重置演示</button>
    <a href="${location.pathname}${htmlText(back)}">退出演示</a>`;
  strip.querySelector("#ftx-switch").onclick=switchFtxMember;
  strip.querySelector("#ftx-reset").onclick=()=>{
    openSheet("重置"+label+"演示",`<div class="sf-stack"><p>将清除这个标签页的演示记录，重新开启投票。原钱包与本地作品不受影响。</p><button class="button primary" id="reset-ftx">确认重置</button></div>`);
    sheet.querySelector("#reset-ftx").onclick=()=>{
      for(const key of Object.keys(sessionStorage))if(key.startsWith(ftxPrefix))sessionStorage.removeItem(key);
      history.replaceState(null,"",back);
      location.reload();
    };
  };
  document.querySelector(".ftx-mode")?.remove();
  main.before(strip);
}
function seriesVoteLink(state){
  if(!hasChapterBallots(state.film))return routeLink("vote-detail",state.film);
  return `href="#vote/${state.film.id}/${state.edition+1}" data-route`;
}
function ftxLineup(film){
  if(!hasChapterBallots(film))return "";
  return `<div class="ftx-lineup">${publicSeries(film).filter(s=>!s.publication).map(s=>
    `<a ${seriesVoteLink(s)}><img src="${s.film.seriesCover}" alt=""><span><strong>${htmlText(editionName(s))}</strong><small>${htmlText(seriesCrew(s))} · ${htmlText(s.film.perspective)}视角</small></span>${icon("right")}</a>`).join("")}</div>`;
}
function pitchSource(state,proposal){
  const id=proposal?.sourceNode;
  return state.saved[id]?.title||state.draft[id]?.title||"";
}
function pitchStatus(proposal){
  return proposal.phase==="voting"?"投票中":proposal.outcome==="winner"?"已通过":"暂缓";
}
function pitchText(state,proposal){
  // 旧案例将承接节点写在正文开头。
  const prefix="接在「"+pitchSource(state,proposal)+"」之后。";
  const text=proposal.outline||"";
  return text.startsWith(prefix)?text.slice(prefix.length):text;
}
function ftxWork(state){
  const sample=episodeCase(state);
  if(!sample)return "";
  const {edition,film,elections,draft}=state,crew=sampleDirector(film,state.head??edition);
  const {sourceNode="a"}=sample;
  const pitches=Object.entries(elections).filter(([id,e])=>draft[id]&&e.proposal?.sourceNode===sourceNode);
  function contest(node){
    const round=elections[node]?.round;
    if(!round||!draft[node])return "";
    const participants=branchEntries(round,true).map(([k])=>state.production[node]?.versions[k]).filter(v=>v?.sheet);
    return `<div class="contest-line"><span>成片投票</span>${workNodeButton(film,edition,node,draft[node].title)}<small>${round.phase==="voting"?"投票中":round.phase==="review"?"审核中":"已结束"}</small></div>
    ${participants.length?`<details class="ftx-guest"><summary>参选片分工 · ${participants.map(v=>htmlText(v.sheet.name)).join("、")}</summary>
      <div class="ftx-shares">${participants.map(v=>`<div>
        <b>${htmlText(v.sheet.name)}</b> · ${htmlText(film.assets[v.asset]?.title||"参选片")}
        ${splitDisplay(v.sheet.rows)}</div>`).join("")}</div>
    </details>`:""}`;
  }
  return `<section class="ftx-work">
    <div class="work-caption"><b>${htmlText(editionName(state))}</b><small>${crew.name} · 主创</small><a class="text-button" ${seriesVoteLink(state)}>本集投票 ${icon("right")}</a></div>
    <div class="pitch-branch"><span>「${htmlText(pitchSource(state,{sourceNode}))}」之后 · ${pitches.length} 条剧情提案</span><button class="text-button" id="add-pitch">${icon("plus")} 提出新走向</button></div>
    <section class="pitch-list">${pitches.map(([id,{proposal:p}])=>`<div>
      ${workNodeButton(film,edition,id,p.title)}
      <small>${htmlText(p.crew)} · ${pitchStatus(p)}</small>
    </div>`).join("")}</section>
    ${Object.keys(elections).filter(id=>elections[id].round).map(contest).join("")}
  </section>`;
}

function voteSeriesTabs(film,selected){
  if(!hasChapterBallots(film))return "";
  const current=editions.get(film.id)[selected];
  const all=publicSeries(film).filter(s=>!s.publication||activeRounds(film).some(a=>seriesKey(a.state)===seriesKey(s))||current&&seriesKey(current)===seriesKey(s));
  const parts=current?chapterList(current):[];
  return `<nav class="sf-tabs ftx-tabs" aria-label="按剧集查看投票">
    <a ${routeLink("vote-detail",film)} aria-current="${!current?"page":"false"}">全部</a>
    ${all.map(s=>`<a ${seriesVoteLink(s)} aria-current="${current&&seriesKey(current)===seriesKey(s)?"page":"false"}">${htmlText(seriesName(s))}</a>`).join("")}
  </nav>
  ${parts.length>1?`<nav class="sf-tabs ballot-parts" aria-label="按集数查看投票">${parts.map(p=>`<a ${seriesVoteLink(p)} aria-current="${p===current?"page":"false"}">第 ${episodeNo(p)} 集 <span>${htmlText(episodeTitle(p))}</span></a>`).join("")}</nav>`:""}`;
}
