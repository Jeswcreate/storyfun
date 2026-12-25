"use strict";

// Recut storyboards. Drafts enter the public episode only after review and election.
const ftxDraftCuts=[
  [
    ["sample","a","回单上的名字","夕阳逆光，落在两人之间的回单上，等朋友先说话。","最后再揭开汇款人，别提前给到姓名。"],
    ["inbox","choice","附件打不开","从显示器缓慢移向桌边的 U 盘，保留邮件提示音。","让下一步的两条线索同时留在画面里。","accepted"],
    ["reply","cut","那句「快了」","电话铃停下后，留半秒空白，再切入周然的声音。","结尾停在这句反问，到账时间仍没有答案。","platform","b",
      ["「判了二十五年。那钱是不是快回来了？」","周然把那句「快了」咽了回去。","「我不知道。你还留着当年的回单吗？」"]],
    ["callback","b","挂断之前","窗边侧脸近景，先听朋友说完，再让周然开口。","删去解释，让两个人第一次把话说开。",null,null,
      ["朋友问的不是刑期，是他们当年的钱。","「当时是我叫你开户的，我记得。」","「把你那份记录发给我吧。我们一起找。」"]]
  ],
  [
    ["sample","c","直播间的停顿","交替听见倒计时和受访人的呼吸，静音后切回现场。","叫停后不要再用受访人的原声。"],
    ["retell","a","替他开口","话筒移出画面，让记者的视线先落在镜头外。","先有当事人的点头，再用记者自己的话转述。","accepted"],
    ["stop","cut","撤回录音","把现场声压低，让拒绝播出的那句话清晰落下。","结尾保留导播切回的指令，避免误解为音频故障。","platform","c",
      ["导播准备放录音。客户突然摘下耳机。","「还是别播了。」叶青立刻示意切回演播室。"]],
    ["correct","d","十分钟后","从忙音过渡到第二次连线，压低背景雨声。","更正时直接复述上次说错的那句话。"]
  ],
  [
    ["sample","a","账本特写","焦点从两张回单移到完整流水号，再让笔划掉第八行。","编号对齐时多留一秒，观众要看清是同一笔。"],
    ["stubs","d","留白的第八行","晨光下的空格特写，只保留笔尖轻触纸面的声音。","「待补凭证」不要写成第二笔已入账。","accepted"],
    ["midnight","cut","相差四分钟","台灯下交叠两张凭证，依次读出时间和单据类型。","先给时间，再交代汇出和入账，留出判断空间。","platform","train-choice",
      ["第一张是 23:58 的汇出通知。第二张是次日 00:02。","只差四分钟。后面那张，写的是「入账」。"]],
    ["extra","c","草表被退回","由计算器移向方宁的手，她在递出草表时突然停下。","让客户自己说出账户余额，别用旁白解释。"]
  ]
];

function ftxEdit(source,title,lines,reel){
  const clip=renderClip(source);
  clip.title=title;
  delete clip.editStyle;
  clip.file="assets/"+reel+".mp4";
  if(lines){
    const step=clip.duration/lines.length;
    clip.captions=lines.map((text,i)=>[i?i*step:0.25,(i+1)*step,text]);
  }
  return clip;
}

// Each guest's winning cut uses a separate released scene. Pending work stays off the public ballot.
const guestCanvases={
  cut:{edition:0,win:"b",votes:2760, drafts:[
    ["choice","打不开的邮件","邮件没有附件名，只有两年前的时间。","按接收时间倒叙，停在空白的附件栏。"],
    ["a","两个人的账","「再看一眼。这一笔真是我汇的吗？」","两人并肩看向回单，先别揭晓答案。"],
    ["opening","接通前一秒","「周然，你还记得我们开账户那天吗？」","用一句问话打断收拾工位的动作。"],
    ["note","当时的保证","「如果出了事，我替你兜底。」","回忆停在两人商量开户的傍晚。"]
  ]},
  note:{edition:0,win:"a",votes:3180,drafts:[
    ["b","迟到的道歉","「我先欠你一句对不起。」","窗外灯光变暗，保留最后一声叹气。"],
    ["choice","房租还是退款","周然盯着转账备注，只有两个字，房租。","从手表切向邮件日期，把两笔账放在一起。"],
    ["cut","第一声铃响","两年前的合伙人，今天第一次打来电话。","让铃声先响，再露出来电人的名字。"],
    ["opening","抽屉里的旧账","在最后一个纸箱里，周然翻出了旧账本。","工位全景慢慢推近，强调纸箱里的线索。"]
  ]},
  boom:{edition:1,win:"a",votes:2310,drafts:[
    ["c","第二次试听","「变过声，爸也听得出我的口头禅。」","把试听声收窄，切回话筒前的呼吸声。"],
    ["opening","门前的嘈杂声","人声里冒出一句「能采访我吗？」","让提问从远处的环境声中慢慢浮现。"],
    ["cut","麦克风关了吗","「刚才那句，能重录吗？我怕家里人听见。」","保留摘下耳机的动作，再停掉现场声。"],
    ["choice","只拍背影","「拍背影也不行，这件外套是我爸买的。」","压低雨伞边缘，避开受访人正脸。"]
  ]},
  clock:{edition:1,win:"b",votes:2980,drafts:[
    ["opening","还剩九十秒","直播车的时钟跳了一格，叶青才走到机位。","把导播的催促留在耳机里。"],
    ["d","更正倒计时","叶青只有十秒钟，把刚才说错的日期改回来。","倒计时结束后再给镜头正面。"],
    ["left","最后一次确认","「等一下，我爸能听出我说话的尾音。」","在倒数第三秒突然停住，给受访人说话的机会。"],
    ["right","赶不上提词器","导播问她，哪一句可以现在就播？","提词器文字失焦，停在叶青的反应上。"]
  ]},
  rain:{edition:1,win:"d",votes:2470,drafts:[
    ["choice","伞下的请求","「我想先给家里打个电话。」","雨打伞面的声音停一下，留给这句话。"],
    ["a","父亲在看","镜头外，他指了指手机。父亲也在看直播。","不出现屏幕号码，拍他放下手的动作。"],
    ["c","家乡的尾音","他刚听见回放就摇头。「这句话，爸肯定认得。」","让雨声退到背景，重复最后一个音节。"],
    ["opening","雨里等他","直播车外，叶青把伞往来人那边移了移。","镜头从台阶上的水光移向人群。"]
  ]},
  carbon:{edition:2,win:"a",votes:3360,drafts:[
    ["right","复印件的切口","两张纸的右边，都缺了同样大小的一角。","沿切口对齐单据，先不交代来源。"],
    ["b","第二份底稿","妹妹发来的文件，恰好补齐了缺掉的半行。","晨光渐亮，把画面停在方宁的眼镜反光上。"],
    ["cut","纸背的压痕","两张八千美元的回单，压痕为什么完全重合？","侧光贴近纸面，先看清金额，再看日期。"],
    ["left","午夜的两张纸","午夜前后各有一份通知，能直接相加吗？","让两个时间轮流出现，保留翻纸声。"]
  ]},
  desk:{edition:2,win:"d",votes:1940,drafts:[
    ["opening","签字的期限","客户把一箱单据放在方宁桌上。「明早能签吗？」","固定机位，等箱子里的资料铺满桌面。"],
    ["a","划掉一行","两笔的流水号相同，方宁划掉了第八行。","一镜到底，不要跳过核对编号的过程。"],
    ["c","笔尖下的八千","第八行也是八千。她停下笔，两张单据都缺了编号。","推到笔尖停住的位置，给观众时间比较两行。"],
    ["right","谁填的表","「这不是我的字。第八行是谁补上去的？」","保持桌边视角，等方宁自己说出疑问。"]
  ]}
};

// These three challenges run alongside the pre-existing 3/4/3 lineups, never in their place.
const ftxChallenges=[
  {key:"ledger",node:"a",source:"b",title:"电话那头的名字",style:"电话独白",counts:[2230,1940],
    focus:"一起核对，还是在电话里读出汇款人？哪种方式更能表现周然的释然？",
    prompt:"夕阳下保持侧脸特写，最后一句留给电话那头的朋友。",
    lines:["周然打开 U 盘。流水里，汇款人写的是朋友的名字。","「你没记错，是你转的。」","电话那边安静了一会儿。「那咱俩从第一笔开始对。」"]},
  {key:"trace",node:"office-choice",source:"b",title:"通报里没有那一天",style:"庭外旁白",counts:[1910,1650],
    focus:"直播前的疑问，交给记者的现场反应还是画外音？",
    prompt:"从法院外景切回导播台，用对话带出提词器上的错误。",
    lines:["提词器写着「客户即将收到赔款」。","法院外，叶青又翻了一遍通报。","「导播，这里面没写哪天到账。」"]},
  {key:"live",node:"office-choice",source:"b",title:"电话里的另一个账户",style:"声音先行",counts:[2140,1720],
    focus:"谁先意识到还差一份流水，方宁还是通话中的客户？",
    prompt:"晨光中的侧脸保持不动，音轨从键盘声过渡到客户的回答。",
    lines:["方宁在银行流水里只找到一笔扣款。","电话里的人突然问，「你查的是哪个账户？」","「我和妹妹，还有一个共同账户。」"]}
];

function ftxFirstResult(state,id,index,votes){
  const {film,production}=state, version=production[id].versions[index],asset=version.asset;
  const closedAt=Date.now()-12*86400000;
  return {"film-1":{number:1,kind:"节点正片",branch:film.story[id].title,outcome:"winner",winner:index,
    options:[{index,asset,title:film.assets[asset].title,crew:version.sheet.name,votes}],
    total:votes,votes:{},closedAt,executed:closedAt}};
}

function ftxGuestWinner(edition,id){
  return Object.entries(guestCanvases).find(([,g])=>g.edition===edition&&g.win===id);
}

function attachFtxBallot(state,id,first,entry,include,winner){
  const {edition,film,production,team}=state, versions=production[id].versions;
  if(winner&&!entry.round&&!entry.nextRound&&!Object.keys(entry.history||{}).length&&
     entry.current?.version===first&&versions[first]?.crewId==="ftx-"+winner[0]){
    entry.guestWinner=true;
    entry.history=ftxFirstResult(state,id,first,winner[1].votes);
  }
  const c=ftxChallenges[edition];
  if(c.node!==id||!entry.demoContest&&(entry.round||entry.nextRound||entry.current?.version!==first))return;
  const guest=ftxByKey.get("ftx-"+c.key), asset="ftx-alt-"+c.key;
  if(!team.data.groups.some(g=>g.id===guest.id))team.data.groups.push(structuredClone(guest));
  film.assets[asset]={...ftxEdit(film.assets[c.source],c.title,c.lines,`ftx-${c.key}-entry`),editStyle:c.style};
  const index=include(asset,guest,"");
  if(entry.demoContest)return; // Rebuild assets on reload, never reopen a finished ballot.
  if(!Object.keys(entry.history||{}).length)entry.history=ftxFirstResult(state,id,first,[2540,2340,2780][edition]);
  entry.demoContest=true;
  entry.round={number:2,phase:"voting",started:Date.now(),snapshot:account(film).snapshot,
    votes:{},focus:c.focus,candidates:{
      [first]:{status:"approved",author:versions[first].author,incumbent:true,initialVotes:c.counts[0]},
      [index]:{status:"approved",author:versions[index].author,initialVotes:c.counts[1]}
    }};
}

function ftxCanvasSamples(group){
  if(!ftxSession)return [];
  const team=ftxByKey.get(group.id);
  if(!team)return [];
  const key=group.id.slice(4), guest=guestCanvases[key];
  const edition=guest?.edition??ftxCrews.indexOf(team);
  const [director,writer,maker]=Object.keys(team.members);
  const series=editions.get(ftxId), state=series[edition], sample=ftxCases[edition];
  const original=ftxCrews[edition];
  function boardFor(id,clip,prompt,comment){
    const b=blankBoard(group,clip.title,id);
    b.script=clip.captions.map(c=>c[2]).join("\n");
    b.prompt=prompt;
    b.image="poster:own-0";
    b.video="clip:own-0";
    b.comments.push({author:accountName(writer),role:"编剧",subject:"文字",text:comment,crewId:group.id},
      {author:accountName(director),role:"导演",subject:"镜头",text:prompt,crewId:group.id});
    b.versions.push({clip,crewId:group.id,author:maker,ratio:b.ratio,seconds:clip.duration,prompt});
    return b;
  }
  const rows=guest?guest.drafts.map(([asset,title,line,prompt],i)=>{
    const stage=[null,"accepted","platform",null][i];
    return [["sample","edit","review","draft"][i],asset,title,prompt,line,stage,sample.node,[line]];
  }):ftxDraftCuts[edition];
  const boards=rows.map(([id,asset,title,prompt,comment,stage,node,lines])=>{
    const b=boardFor(id,ftxEdit(state.film.assets[asset],title,lines,`${group.id}-${id}`),prompt,comment);
    const v=b.versions[0];
    if(stage)v.stage=stage;
    if(stage==="platform"){
      const {credits,sheet}=ftxVersion(state.film,asset,team,original,"");
      const split=sheet.rows.map(([name,role,pct],i)=>({key:credits[i].member,name,role,pct,floor:pct,ok:true}));
      Object.assign(v,{target:{filmId:ftxId,edition,node},cutId:`cut-${group.id}-${id}`,split,rights:true,sheet});
    }
    return b;
  });
  // Keep the original render and its signed split when a subsequent round changes the incumbent.
  function attach(id,s,node,asset,prompt,comment){
    const source=s.production[node]?.versions.find(v=>v.ftxSample&&v.crewId===group.id&&v.asset===asset);
    if(!source)return;
    const b=boardFor(id,renderClip(s.film.assets[asset]),prompt,comment);
    Object.assign(b.versions[0],{stage:"published",asset,author:source.author,sheet:structuredClone(source.sheet),
      target:{filmId:ftxId,edition:s.edition,node}});
    boards.push(b);
  }
  const extra=boards.pop();
  if(guest){
    const edit=state.film.assets[key];
    attach("entry",state,sample.node,key,`采用「${edit.editStyle}」的剪法，保留人物做决定前的一拍。`,sample.focus);
  }else{
    const target=ftxChallenges.findIndex(c=>c.key===key), challenge=ftxChallenges[target];
    attach("entry",series[target],challenge.node,"ftx-alt-"+key,challenge.prompt,challenge.focus);
  }
  const win=guest?.win||sample.node, node=state.film.story[win];
  attach("original",state,win,node.asset,guest?`收在「${node.title}」的最后一个动作，留一拍环境声。`:sample.note,
    node.summary||sample.focus);
  boards.push(extra);
  return boards;
}
