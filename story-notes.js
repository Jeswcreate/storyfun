"use strict";

// Editorial introductions use stills from the series itself, not proposal or audition footage.
const storyNotes={
  "after-last-train":[
    [
      ["doors","截稿前的一分钟","同事已经把标题打好，光标停在发送键上。许遥把手机贴到耳边，读者一遍又一遍地问，自己的钱什么时候能回来。她让对方把截图往上拖一点，想看看那笔扣款发生在什么时候。"],
      ["carriage","公告里相邻的两个数字","一行写着失窃的金额，下一行是平台准备承担损失的资金。主编要她把两行压成一句。你替许遥决定先核哪一条，下一通电话里，她就要为这句话找到能署名的来源。"]
    ],[
      ["light","最后一列始终空着","周恺的报告只剩一栏没填。两家机构都发来冻结通知，财务又送来金额相同的入账回单。门外的人在等一个数字，周恺却把三张纸依次铺在桌上。"],
      ["carriage","隔着一位数的两笔钱","回单上的交易编号只差一位。同事说是录入时手滑了，值班员却记得那晚处理过另一笔结算。离交报告只剩几分钟，你会先找谁拿到原件？"]
    ],[
      ["call","挂断之前","陈远守着手机等了一夜。电话那头的人叫得出他的姓名，还知道他刚刚提交过工单。对方语速很慢，连陈远应该点屏幕上的哪一行都说得清清楚楚。"],
      ["reflection","十秒钟的名额","一条收款信息到了。对方解释，两千元保证金会随赔付一起原路退回，倒计时结束就要重新排队。陈远把通话调成免提，腾出手，打开了另一个号码。"]
    ]
  ],
  "ftx-verdict":[
    [
      ["opening","一通迟了两年的电话","周然和老朋友曾经共用一张办公桌。第一次往账户里转钱时，他们把数目记在纸上，一人留一份。后来公司搬了家，桌子送了人。等到两个人终于又说上话，谁也想不起那张纸最后放在哪儿。"],
      ["choice","谁能替另一人签字","一封入金通知还躺在旧邮箱里。附件打不开，朋友却已经把要签的表格发了过来。周然记得每笔钱是谁出的，回单上却未必有两个人的名字。接下来的三集，你会替他翻旧账，也会决定哪些话该当面问清楚。"]
    ],[
      ["opening","直播车外的约定","叶青习惯在连线前把第一句话写在手心。这次她才写了三个字，一名陌生人就挤过人群，说自己也把钱存在了 FTX。他想让大家听到他的经历，又怕坐在电视机前的父亲听见。"],
      ["choice","能认出一个人的声音","关掉镜头很容易。剪掉乡音、一句家里常说的口头禅，甚至街边一声报站，却要一遍遍重听。你将跟着叶青从法院门口回到剪辑台，决定这段采访能留下多少，也要接起节目结束后的那通电话。"]
    ],[
      ["opening","一只装满旧账的纸箱","委托人把纸箱放在方宁桌上时，先交代了一件事。明早他要和家人坐下来吃饭，想把当年到底转出去多少钱一次讲清楚。箱底有一叠回单，按日期排得很整齐。"],
      ["choice","午夜把一笔钱分成了两天","表格翻到第七行，方宁第一次停笔。相同的八千美元紧挨着出现了两次，有人记得自己去了两趟银行，有人只记得夜班柜台那只走得不准的钟。你会决定先查哪一张纸，哪一栏值得再等一晚。"]
    ]
  ],
  "fog-harbor":[[
    ["opening","码头还有一盏灯","唐澜在港口的临时办公室里睡了三个晚上。船每靠近一百海里，她就在玻璃上擦掉一道记号。等到灯塔终于出现在船员发来的照片上，买家也发来了最后一次催货通知。"],
    ["a","两部同时响起的电话","一部来自冷库，另一部来自想退单的买家。船上的鱼有保存期限，仓位也只肯再留一刻钟。你要和唐澜一起决定，手里最后一笔现金先付给谁。"]
  ]],
  "sunday-lost-and-found":[[
    ["opening","寄存柜里的旧包","周日清早，沈禾赶到车站。母亲把寄存柜密码写在了车票背后，又特地嘱咐她别告诉父亲。沈禾从包里掏出一摞旧单据，最里面那张保单折得只有巴掌大。"],
    ["a","再听一次当年的对话","一盒录音带贴着办手续那天的日期，纸上还留着一个熟悉的签名。母亲坚持自己只存了一年，父亲却始终不肯开口。沈禾得在银行关门前，找到能说清当时那场谈话的人。"]
  ]]
};

function illustratedNotes(state){
  const root=chapterList(state)[0];
  const rows=state.publication?[]:storyNotes[state.film.id]?.[state.head??state.edition];
  if(!rows?.length){
    const poster=state.publication?.cover||state.film.seriesCover;
    return poster?`<img class="drama-poster" src="${htmlText(poster)}" alt="${htmlText(seriesName(state))} 剧集封面">`:"";
  }
  return rows.map(([asset,title,copy])=>`<article class="story-note">
    <img src="${htmlText(root.film.assets[asset].poster)}" alt="${htmlText(title)} · 剧照">
    <div><h3>${htmlText(title)}</h3><p>${htmlText(copy)}</p></div>
  </article>`).join("");
}

// Stable illustrated avatars, derived only from the displayed credit.
function crewPortrait(name){
  let h=17;
  for(const ch of name)h=(Math.imul(h,31)+ch.codePointAt(0))>>>0;
  h=Math.imul(h^(h>>>10),0x45d9f3b)>>>0;
  const [bg,shirt]=[["#f6c79a","#1d454c"],["#abd9cc","#225373"],["#c6c4eb","#744769"],["#adccf4","#264076"],["#f4bdc0","#59436e"],["#d0df9f","#345c4b"]][h%6];
  const hair=["#342535","#422c28","#232533","#54312b"][(h>>4)&3];
  const skin=["#ffcfaf","#edb18c","#ffdec0","#d79976"][(h>>2)&3];
  const style=(h>>6)&3;
  const fringe=["M15 29Q12 8 32 9Q51 9 49 30L38 20Q27 28 15 29","M15 29Q10 10 32 9Q54 9 48 30L43 21L42 25L21 24L22 20Z","M14 31Q11 9 29 11Q43 3 50 17L47 29L42 20Q34 24 22 20Z","M15 30Q10 11 28 10Q53 6 49 31Q44 20 33 18Q25 19 15 30"][style];
  return `<svg class="crew-portrait" aria-hidden="true" viewBox="0 0 64 64">
    <rect width="64" height="64" fill="${bg}"/>
    ${style%2?`<rect x="13" y="10" width="38" height="45" rx="17" fill="${hair}"/>`:""}
    ${style===3?`<circle cx="40" cy="10" r="8" fill="${hair}"/>`:""}
    <path d="M6 66 Q8 49 32 49 Q56 49 58 66" fill="${shirt}"/>
    <g fill="${skin}"><path d="M26 41H38V51Q32 58 26 51Z"/><circle cx="17" cy="33" r="4"/><circle cx="47" cy="33" r="4"/><rect x="17" y="15" width="30" height="33" rx="14"/></g>
    <path fill="${hair}" d="${fringe}"/>
    <g stroke="#352526" fill="none" stroke-linecap="round"><path d="M25 31v1.6 M39 31v1.6" stroke-width="2.4"/>
    <path d="M29 40Q32 42.7 35 40" stroke-width="1.45"/>
    ${h&256?'<circle cx="25" cy="32" r="5.5"/><circle cx="39" cy="32" r="5.5"/><path d="M30.5 32h3"/>':""}</g></svg>`;
}

function castGrid(c){
  const roster=new Map();
  for(const [name,role] of c.people.values()){
    if(!roster.has(name))roster.set(name,new Set());
    roster.get(name).add(role);
  }
  return `<ul class="cast-grid">${[...roster].map(([name,roles])=>`<li>${crewPortrait(name)}
    <b title="${htmlText(name)}">${htmlText(name===accountName("self")?(crewActor==="self"?"我":"原演示账户"):name)}</b><small>${htmlText([...roles].join("、"))}</small></li>`).join("")}</ul>`;
}
