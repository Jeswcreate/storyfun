"use strict";

// Keys are the stable FTX series and part indices, independent of display order.
// Only published footage is used for alternate cuts. No private canvas is read.
const followupBallots={
  "0/1":{
    sourceNode:"a",
    premise:"周然把两人的转账摊在桌上。差的那一笔，朋友说当年给的是现金。",
    pitches:[
      ["trace","收条上的日期","周然翻出一张照片，收条比转账早了一周。两人决定找当天替他们关店的同事，把那晚重过一遍。",1740],
      ["note","一笔没寄出的红包","朋友发来一张过期红包的截图。他一直以为周然已经收下了钱，直到两个人同时点开退款明细。",1280],
      ["cut","不签的那一页","镜头跟着朋友去打印店。他把表格的最后一页单独抽出来，想让周然先听一段当年的语音。",0]
    ],
    contests:[
      ["opening","朋友请周然帮忙签字。你更想先看到英文表格，还是听见两人之间的迟疑？",[3520,2700,2040],
        ["cut","choice","光标停在签名栏","屏幕特写","英文表格的最后一栏已经填好了周然的名字。|朋友发来一句话。「替我签一下，行吗？」"],
        ["live","b","三秒空白","电话独白","「你英文好，能不能替我签一下？」|周然没接话。电话那边又喊了一次他的名字。"]],
      ["a","同一笔现金，怎样拍出两个人记忆里的差别？",[3150,3150,1270],
        ["note","choice","空白的一行","对账视角","每笔转账都有日期，唯独现金那一行是空的。|周然问他。「那天，咱们在哪儿碰的面？」"],
        ["carbon","opening","我记得是周五","回忆旁白","「周五发工资，我给了你一叠现金。」|周然只记得那天他们一起去过银行。"]]
    ]
  },
  "0/2":{
    sourceNode:"a",
    premise:"一封附有账户尾号的信被转给陌生人，转发地址指向两年前的合租办公室。",
    pitches:[
      ["clock","五点整","每天下午五点，陌生地址都会收到一封相同标题的信。周然和朋友守在旧电脑旁，等下一封信发出。",2160],
      ["desk","接手工位的人","新租客说自己也在等一份对账单。周然约他在楼下见面，两人把各自收到的信放在一起。",0],
      ["trace","撤回之前","朋友想立刻撤回。周然发现邮件里还夹着一位前同事的地址，决定先打电话问清楚这封信从哪里来。",1430]
    ],
    contests:[
      ["opening","陌生地址第一次出现时，哪个版本更让你想追查下去？",[3840,3010,1520],
        ["desk","a","抄送的第三人","文件特写","回单还在，收件人一栏却多出一个地址。|周然用手指点着屏幕。「这个人你认识吗？」"],
        ["clock","opening","回复全部","倒叙","周然正要按下「回复全部」，忽然停住了。|他们明明只有两个人，为什么会有三个收件人？"]],
      ["b","群里的提醒刚刚发出，陌生人私信了周然。哪种收尾更合适？",[2860,2570,1300],
        ["rain","choice","第二张表","私信视角","周然在群里提醒大家别转发。|一条私信弹出来。「你看过附件里的第二张表吗？」"],
        ["cut","a","被折住的地方","悬念收尾","「还有一张。」陌生人发来两页纸的照片。|周然翻开自己的回单，纸背透着另一行字。"]]
    ]
  },
  "1/1":{
    sourceNode:"a",
    premise:"导播处理了说话声，耳机里却还有一声清晰的公交报站。受访者的家就在那一站。",
    pitches:[
      ["boom","再录一遍街声","收音师返回法院门口，打算补一段环境声。一个路人却认出受访者，追问什么时候能看到采访。",1630],
      ["rain","先给他听","叶青把两个剪辑版本都寄给当事人。他回了一段新的录音，希望让父亲先听完整的故事。",2210],
      ["live","导播的备份","播出带已经改好，凌晨的备份还保留着原声。叶青必须赶在早班同事取走硬盘前找到那一份。",0]
    ],
    contests:[
      ["opening","受访者半夜要求撤回采访。哪一版更能表现他改变主意的原因？",[2880,2530,2460],
        ["boom","right","还没睡的人","耳机独白","叶青戴上耳机。「我爸每天都听早间节目。」|那人压低声音。「能不能把那段撤下来？」"],
        ["rain","c","未播出的请求","回放切入","「请别让家里人认出我。」|这句话叶青在剪辑时听过三遍。凌晨，他又打了过来。"]],
      ["a","试听的最后一秒，如何让观众察觉那声报站？",[3400,1960,2170],
        ["clock","choice","十秒静音","导播视角","导播拉低人声，街边的报站声却更清楚了。|「还剩十秒，得再剪一刀。」"],
        ["note","b","家门口那一站","记者视角","叶青突然抬头。「刚才说的站名，你爸熟吗？」|电话那头说。「他每天从那儿上车。」"]]
    ]
  },
  "2/1":{
    sourceNode:"a",
    premise:"两张回单的金额相同，尾号都被裁掉。离客户约定的交表时间只剩几分钟。",
    pitches:[
      ["ledger","柜台留底","方宁在复印件上发现了装订孔。她请客户去银行调出当晚的留底，核对究竟打印过多少份。",1790],
      ["carbon","借来的手机","客户承认第二张图是妹妹代拍的。方宁决定先去找那部旧手机，看看照片的原始边界。",1220],
      ["desk","空着第七行","方宁把第七行留白，附上两种不同的总额。客户的女儿赶来签收，却对这笔钱有第三种记法。",0]
    ],
    contests:[
      ["opening","跨过午夜的两条记录，怎样让观众一眼发现四分钟的差距？",[3270,2510,2650],
        ["carbon","choice","隔天的两分钟","数字对照","一张写着 23:58，另一张是次日 00:02。|方宁把日期折起来。两行记录只隔四分钟。"],
        ["desk","right","零点那一笔","夜班长镜头","客户一直说自己转了两次钱。|方宁指着午夜前后的记录。「我们先把这四分钟对完。」"]],
      ["a","两张残缺的回单摆在面前，你更能感受到哪一种催促？",[3050,3050,1620],
        ["trace","a","差最后四位","纸面推理","两张图最右侧都缺了一块。|门外有人在催。方宁说，「我还差流水号的最后四位。」"],
        ["live","b","电话里的催单","声音先行","「能不能先把报告发过来？」|方宁放大两张回单，尾号都在画面外面。"]]
    ]
  }
};

function episodeCase(s){
  if(s.publication)return null;
  if(marketDramas[s.film.id])return marketDramas[s.film.id][s.head].episodes[s.part];
  if(s.film.id!==ftxId)return null;
  return s.part?followupBallots[s.head+"/"+s.part]:ftxCases[s.edition];
}

function seedChapterVotes(s,reels){
  const sample=episodeCase(s);
  if(!sample)return;
  const {film,team,production,draft,elections,storage}=s;
  const owner=sampleDirector(film,s.head),started=Date.now(),snapshot=account(film).snapshot;
  function guest(key){
    const group=ftxByKey.get("ftx-"+key);
    if(!team.data.groups.some(g=>g.id===group.id))team.data.groups.push(structuredClone(group));
    return group;
  }
  for(const [key,title,outline,votes] of sample.pitches){
    const group=guest(key),id="idea-"+s.head+"-"+s.part+"-"+key;
    const entry=elections[id]??={};
    if(!entry.proposal){
      const p={...newProposal(s,title),sourceNode:sample.sourceNode||"a",crewId:group.id,crew:group.name,outline,started,snapshot};
      p.candidates[0].initialVotes=votes;
      entry.proposal=p;
    }
    draft[id]??={title,script:outline,asset:"",crewId:group.id,standalone:true};
    s.draftBase[id]??=structuredClone(draft[id]);
  }
  for(const [id,focus,counts,...cuts] of sample.contests){
    const entry=elections[id],data=production[id];
    if(!entry||!data)continue;
    // Recreate the referenced assets on refresh. Never replace an existing real round or snapshot.
    const seed=!entry.round&&!entry.nextRound&&!entry.history&&entry.current?.version===0&&data.versions[0]?.initialScene;
    if(!seed&&!entry.chapterSample)continue;
    const indices=[0];
    for(const [key,source,title,editStyle,script] of cuts){
      const group=guest(key),asset="take-"+id+"-"+key;
      film.assets[asset]={...clipForLine(reels[source],title,script.split("|")),editStyle};
      let i=data.versions.findIndex(v=>v.ftxSample&&v.asset===asset);
      if(i<0)i=data.versions.push(ftxVersion(film,asset,group,owner,script))-1;
      indices.push(i);
    }
    if(entry.current&&film.assets[entry.current.clip])s.saved[id].asset=entry.current.clip;
    if(!seed)continue;
    entry.chapterSample=true;
    entry.history=ftxFirstResult(s,id,0,counts[0]);
    entry.round={number:2,started,phase:"voting",snapshot,votes:{},focus,
      candidates:Object.fromEntries(indices.map((k,j)=>[k,{author:data.versions[k].author,
        status:"approved",incumbent:j===0,initialVotes:counts[j]}]))};
  }
  hydrateBallots(s);
}
