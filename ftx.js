"use strict";

// 同一命题下的三部虚构作品。案例只挂在制作草稿和投票上，未选中的素材不进入播放树。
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
    node:"opening", pitch:"第二个签名",
    outline:"接在「原始凭证」之后。周然发现回单背面还有一个签名。要不要请当年的合伙人加入这通电话？",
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
    node:"train-choice", pitch:"撤回的十秒钟",
    outline:"接在「一句方言」之后。客户不愿播出原声，却递给叶青一张手写纸条。导播能否赶在切入直播前换成字幕？",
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
    node:"choice", pitch:"银行的第三封信",
    outline:"接在「两张回单」之后。方宁发现一封被退回的对账邮件。让客户重发原件，还是先核对银行留底的副本？",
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
  const crew=ftxCrews[edition],{node,pitch,outline,counts,note}=example;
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

  const key="pitch-"+ftxEpisodes[edition].reel;
  draft[key]??={title:pitch,script:outline,asset:"",crewId:crew.id,standalone:true};
  state.draftBase[key]??=structuredClone(draft[key]);
  if(!elections[key]){
    const proposal={...newProposal(state,pitch),crew:crew.name,crewId:crew.id,outline};
    proposal.candidates[0].initialVotes=[1820,970,0][edition];
    elections[key]={proposal};
  }

  for(const [id,original] of Object.entries(film.story)){
    const prior=elections[id];
    if(!saved[id]||!draft[id]||(!prior?.ftxSample && (prior||saved[id].asset!==original.asset)))continue;
    const data=production[id]??=defaultProduction(film,original);
    function include(asset,group,prompt){
      const index=data.versions.findIndex(v=>v.ftxSample&&v.asset===asset);
      return index>=0?index:data.versions.push(ftxVersion(film,asset,group,crew,prompt))-1;
    }
    const first=include(original.asset,crew,id===node?note:"");
    const entry=elections[id]??={ftxSample:true,current:{version:first,clip:original.asset,credits:data.versions[first].credits}};
    if(id!==node)continue;
    const indices=[first,...lineup.map((asset,j)=>include(asset,guests[j],example.cuts[asset][0]))];
    entry.lineup=lineup;
    if(prior&&!untouched)continue;
    if(!prior){
      const started=Date.now(),votes=[3260,2940,3570][edition];
      entry.history={"film-1":{number:1,kind:"节点正片",branch:original.title,outcome:"winner",winner:first,
        options:[{index:first,asset:original.asset,title:film.assets[original.asset].title,crew:crew.name,votes}],
        total:votes,votes:{},closedAt:started-12*86400000,executed:started-12*86400000}};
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
  if(film.id!==ftxId||ftxSession)return "";
  return `<a class="text-button ftx-try" href="?demo=ftx${hash}">体验${view==="vote-detail"?"投票":"剧组共创"} ${icon("right")}</a>`;
}
function ftxModeBar(){
  if(!ftxSession)return;
  const strip=document.createElement("div");
  strip.className="ftx-mode";
  strip.innerHTML=`<span>FTX 演示 · 独立记录</span><button type="button">重置演示</button>
    <a href="${location.pathname}${activePage.vote?"#vote/ftx-verdict":"#studio/ftx-verdict"}">退出演示</a>`;
  strip.querySelector("button").onclick=()=>{
    openSheet("重置 FTX 演示",`<div class="sf-stack"><p>将清除这个标签页的演示记录，重新开启投票。原钱包与本地作品不受影响。</p><button class="button primary" id="reset-ftx">确认重置</button></div>`);
    sheet.querySelector("#reset-ftx").onclick=()=>{
      for(const key of Object.keys(sessionStorage))if(key.startsWith(ftxPrefix))sessionStorage.removeItem(key);
      history.replaceState(null,"",activePage.vote?"#vote/ftx-verdict":"#studio/ftx-verdict");
      location.reload();
    };
  };
  document.querySelector(".ftx-mode")?.remove();
  main.before(strip);
}
function seriesVoteLink(state){
  if(state.film.id!==ftxId)return routeLink("vote-detail",state.film);
  return `href="#vote/${ftxId}/${state.edition+1}" data-route`;
}
function ftxLineup(film){
  if(film.id!==ftxId)return "";
  return `<div class="ftx-lineup">${editions.get(film.id).slice(0,ftxCases.length).map((s,i)=>
    `<a ${seriesVoteLink(s)}><img src="${s.film.seriesCover}" alt=""><span><strong>${editionName(s)}</strong><small>${ftxCrews[i].name} · ${s.film.perspective}视角</small></span>${icon("right")}</a>`).join("")}</div>`;
}
function ftxWork(state){
  if(state.film.id!==ftxId||!ftxCases[state.edition])return "";
  const {edition,film,elections,draft}=state,crew=ftxCrews[edition];
  const {node}=ftxCases[edition],key="pitch-"+ftxEpisodes[edition].reel;
  const proposal=elections[key].proposal,round=elections[node]?.round;
  const participants=branchEntries(round,true).map(([k])=>state.production[node]?.versions[k]).filter(v=>v?.sheet);
  return `<section class="ftx-work">
    <div><b>${crew.name} · 主创</b><a class="text-button" ${seriesVoteLink(state)}>查看本剧投票 ${icon("right")}</a></div>
    <div><span>剧情提案</span>${workNodeButton(film,edition,key,proposal.title)}<small>${proposal.phase==="voting"?"投票中":proposal.outcome==="winner"?"已通过":"暂缓"}</small></div>
    ${round&&draft[node]?`<div><span>成片投票</span>${workNodeButton(film,edition,node,draft[node].title)}<small>${round.phase==="voting"?"投票中":round.phase==="review"?"审核中":"已结束"}</small></div>`:""}
    ${participants.length?`<details class="ftx-guest"><summary>参选片分工 · ${participants.map(v=>htmlText(v.sheet.name)).join("、")}</summary>
      <div class="ftx-shares">${participants.map(v=>`<div>
        <b>${htmlText(v.sheet.name)}</b> · ${htmlText(film.assets[v.asset]?.title||"参选片")}
        ${splitDisplay(v.sheet.rows)}</div>`).join("")}</div>
    </details>`:""}
  </section>`;
}

function voteSeriesTabs(film,selected){
  if(film.id!==ftxId)return "";
  return `<nav class="sf-tabs ftx-tabs" aria-label="按剧集查看投票">
    <a ${routeLink("vote-detail",film)} aria-current="${selected==null?"page":"false"}">全部</a>
    ${editions.get(film.id).map(s=>`<a ${seriesVoteLink(s)} aria-current="${selected===s.edition?"page":"false"}">${editionName(s)}</a>`).join("")}
  </nav>`;
}
