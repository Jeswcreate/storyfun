"use strict";

// The events have public sources. All series, trades and eight-day price paths are fictional.
// daily = opening through day six, caps = hourly market caps on the last day, in millions of USD.
const openReleases = [
  {
    id:"bid", genre:"数字艺术", symbol:"BID",
    opening:{price:.01,base:10_000_000},
    daily:[10,10.6,9.8,11.3,12.8,11.5,12.1],
    caps:[12.5,12.96,12.35,12.62,13.45,12.81,13.05,13.84,14.7,14.3,14.68,14.11,14.36,15.92,16.7,16.32,15.67,15.82,16.44,16.16,17.36,17.18,18.2,17.55,17.8],
    topic:{
      title:"Beeple 的 6935 万美元 NFT",
      brief:"五千幅数字作品拼成一张图，走进佳士得拍场。",
      rules:["从一位收到拍卖结果的普通创作者切入。","讲清成交价和创作者个人收入的区别。","让观众决定如何给一件作品定价。"],
      news:{publisher:"佳士得",date:"2021-03-11",
        fact:"2021 年 3 月 11 日，佳士得公布 Beeple 的数字艺术作品《每一天：最初的 5000 天》线上拍卖结果。这件 NFT 作品以 69,346,250 美元成交。",
        url:"https://press.christies.com/results-beeples-purely-digital-nft-based-work-of-art-achieves-693-million-at-christies-1/"}
    },
    series:{
      title:"第 5001 张", perspective:"插画师", art:"mail-opening",
      synopsis:"拍卖结果传来，刚收拾好工位的阿远收到两封邮件。一家画廊想买他的旧画，另一位发件人要买下他接下来的一整年。",
      scenes:{
        opening:["mail-opening",9,"离职那天","阿远画了五年，第一次有人问价。","消息旁边，是 Beeple 的天价成交截图。","买家问他，你下一张画，多少钱？"],
        choice:["mail-choice",7,"两份报价","画廊想买一张旧作，够付三个月房租。","另一人出十倍，要他未来一年的全部作品。"],
        a:["mail-a",10,"墙上的空位","阿远和画廊谈妥了旧作的价格。","对方问下一张画什么。","他看着空出来的墙说，明天才知道。"],
        b:["mail-b",10,"留给自己的周日","阿远拨通电话，给合约加了一条。","每周日的画归他自己。对方把报价砍了半。","他签了。明天正好是周日。"]
      },
      prompt:"阿远先回哪封邮件？",options:["卖出旧作","商量一年的合约"],
      endings:["旧画换来三个月自由创作的时间。","阿远拿到了全年订单，也守住了每周一天的自由。"],
      notes:[["opening","桌边最后一个纸箱","阿远离职时，只带走了数位板和五年的速写本。拍卖的消息在群里转了十几遍，没人知道，他已经把自己的作品挂了两年，今天才收到第一封询价。"],
        ["choice","明年的画归谁","两份报价摆在一起，一份只买一张画，另一份把还没落下的每一笔都写进了合同。阿远把计算器挪到一旁，翻开了明年的日历。"]]
    }
  },
  {
    id:"bybit", genre:"交易所安全", symbol:"TRACE",
    opening:{price:.012,base:12_000_000},
    daily:[12,13.4,12.9,11.75,11.96,10.45,11.13],
    caps:[10.4,10.55,10.39,10.76,10.51,10.41,9.17,8.63,9.22,8.73,8.56,8.88,8.42,8.21,8.46,7.95,8.27,8.69,8.15,7.38,7.06,7.53,7.36,7.94,7.8],
    topic:{
      title:"Bybit 约 15 亿美元资产被盗",brief:"交易所失窃后，美国联邦调查局发布了事件通报。",
      rules:["以平台失窃后的个人遭遇为主线。","区分交易所损失与个人账户变化。","给角色一次独立核实消息的机会。"],
      news:{publisher:"美国联邦调查局",date:"2025-02-26",
        fact:"美国联邦调查局在 2025 年 2 月 26 日的通报中表示，加密货币交易所 Bybit 在当月 21 日前后被盗约 15 亿美元的虚拟资产。",
        url:"https://www.fbi.gov/investigate/cyber/alerts/2025/north-korea-responsible-for-1-5-billion-bybit-hack"}
    },
    series:{
      title:"号码的最后四位", perspective:"家属",art:"call-reflection",
      synopsis:"父亲在群里转发了 Bybit 被盗的消息。半小时后，陆川接到一通理赔电话，来电人准确报出了父亲的手机尾号。",
      scenes:{
        opening:["call-call",6,"家属代办","Bybit 失窃的消息传来，父亲出门了。","有人来电，说父亲委托陆川代办理赔。"],
        choice:["call-reflection",6,"两千元","对方报出了父亲的手机尾号。","「代办先交两千元。您父亲正等着呢。」"],
        a:["call-office",10,"父亲的回话","陆川挂断电话，拨通了父亲的号码。","「我就转了条消息，哪来的账户？」","父亲让他打开群里那张截图。"],
        b:["call-train",10,"一张旧截图","付款提示刚亮，父亲的消息到了。","「那张群聊截图帮我撤了，露了手机号。」","陆川盯着截图。那四个数字，谁都看得见。"]
      },
      prompt:"陆川怎么确认父亲的委托？",options:["挂断，打给父亲","先付钱再问父亲"],
      endings:["父亲根本没开过户。两人提醒群友注意那通来电。","号码来自群聊截图。陆川保留转账记录，陪父亲去报警。"],
      notes:[["opening","半小时的空白","父亲转发消息时，顺手附上了一张群聊截图。陆川正在加班，只回了个收到。等他再次拿起手机，打来的是个陌生号码。"],
        ["choice","一句熟悉的称呼","对方叫他小川，连父亲的手机尾号都念得很顺。陆川想起父亲出门前说过要去办点事。他在通讯录里找到了那个存了十年的号码。"]]
    }
  },
  {
    id:"treasury", genre:"企业持币", symbol:"STACK",
    opening:{price:.01,base:10_000_000},
    daily:[10,11.3,10.74,10.9,9.56,8.37,8.9],
    caps:[8,7.89,7.35,7.56,7.19,6.71,7.02,6.86,6.33,6.02,6.53,6.22,6.78,7.45,7.34,7.8,7.52,8.1,8.44,8.26,8.38,8.04,8.35,8.55,8.72],
    topic:{
      title:"微策略持有超 7 万枚比特币",brief:"2020 年末，软件公司微策略披露了一笔大额比特币增持。",
      rules:["从一场企业资金会议入手。","区分本次增持与累计持仓。","让角色决定是否在开会前主动更正材料。"],
      news:{publisher:"MicroStrategy",date:"2020-12-21",
        fact:"2020 年 12 月 21 日，微策略宣布以约 6.5 亿美元增持约 29,646 枚比特币。截至当天，公司累计持有约 70,470 枚，购入总价约 11.25 亿美元。",
        url:"https://www.strategy.com/press/microstrategy-announces-over-1b-in-total-bitcoin-purchases-in-2020"}
    },
    series:{
      title:"重印二十份", perspective:"财务助理",art:"books-b",
      synopsis:"会议材料已经装订好，周棠却发现封面的数字比微策略公告里多了近三万枚。签字的人是她的师父。",
      scenes:{
        opening:["books-opening",9,"凌晨的打印室","天一亮，公司就要讨论比特币储备。","周棠再读了一遍微策略的公告。","桌上二十份材料，每份都写着十万多枚。"],
        choice:["books-choice",7,"多出来的三万枚","她把增持数和总持仓圈了起来。","师父说，别改封面，我会上解释。"],
        a:["books-a",9,"红笔","周棠拆掉订书钉，把两列数字分开。","最后一份印完，门开了。","师父接过第一页，重新签了字。"],
        b:["books-b",9,"转发件","会上，师父讲清了两笔数字的关系。","会后，没来参会的同事发来消息。","「我转给客户的那份，也要改吗？」"]
      },
      prompt:"周棠怎么处理这批材料？",options:["现在重印","会上口头说明"],
      endings:["更正后的表格分列增持与累计持仓，会议照常开始。","会场外仍在流传旧文件。周棠开始逐一联系收件人。"],
      notes:[["opening","第一份独立做的简报","入职第三个月，周棠终于能在报告上署名。她从柜子里取出师父借给她的订书机，把二十份简报的边角挨个压平。"],
        ["choice","两个数字之间","公告的第一段写本次增持，第二段写截至当天的持仓。两段之间隔着一个句号。简报的公式里，那里却多了一个加号。"]]
    }
  },
  {
    id:"listing", genre:"交易所上市", symbol:"TAPE",
    opening:{price:.0125,base:12_500_000},
    daily:[12.5,12.3,13.85,13.49,15.72,14.86,15.33],
    caps:[15,15.65,15.42,16.73,16.4,17.25,17.17,18.39,19.68,19.17,18.21,18.72,17.82,16.64,16.85,15.55,14.85,15.12,14.98,14.41,13.67,14.08,13.85,13.26,13.5],
    topic:{
      title:"Coinbase 登陆纳斯达克",brief:"加密交易所的股票有了自己的交易代码 COIN。",
      rules:["从上市当天的一次误会切入。","分清交易所的股票与平台交易的加密资产。","让观众选择一次报道的视角。"],
      news:{publisher:"Coinbase 年度报告",date:"2026-02-12",
        fact:"2021 年 4 月 14 日，Coinbase 的 A 类普通股开始在纳斯达克全球精选市场交易，股票代码为 COIN。",
        url:"https://www.sec.gov/Archives/edgar/data/1679788/000167978826000015/coin-20251231.htm"}
    },
    series:{
      title:"四个字母", perspective:"外景记者",art:"press-a",
      synopsis:"上市日的连线即将开始。记者宋禾收到弟弟发来的语音，他说已经买到了 COIN。可他发来的截图上，写着一串陌生的地址。",
      scenes:{
        opening:["press-opening",9,"连线之前","Coinbase 上市那天，宋禾在街边等连线。","弟弟发来一张图。「姐，我买了 COIN。」","可截图里只有一个钱包地址。"],
        choice:["press-choice",6,"提词器","提词器上写着「新币上市」。","导播倒数五秒，弟弟又打来电话。"],
        a:["press-a",9,"直播更正","宋禾把提词器推到一边。","「COIN 是股票代码。」","「今天上市的是这家公司的股票。」"],
        b:["press-d",9,"先听他说","她示意导播切回演播室。","弟弟终于说完了。「转账我还没确认。」","宋禾松了口气。「先把完整截图发来。」"]
      },
      prompt:"信号接通，宋禾先做什么？",options:["直播时纠正用词","暂停连线接电话"],
      endings:["宋禾解释了股票代码。直播结束，弟弟发来一句「我听到了」。","弟弟停下了转账。下一次连线，宋禾决定从这通电话说起。"],
      notes:[["opening","等一盏红灯","宋禾答应过弟弟，今天要在直播里念出他写的第一个问题。耳机响起来的时候，手机屏幕上却跳出了一张只有半截的截图。"],
        ["choice","同一个名字","弟弟把四个字母圈了又圈。宋禾抬头看向提词器，忽然明白，弟弟误会的那句话就出自她刚才发回去的初稿。"]]
    }
  }
];

// Reuse local footage, with captions, choices and endings scoped to each series.
function openReleaseFilm({id,genre,series}){
  const {title,perspective,art,synopsis,scenes,prompt,options,endings}=series;
  const assets=Object.fromEntries(Object.entries(scenes).map(([node,[name,duration,label,...lines]])=>{
    const span=duration/lines.length;
    return [node,sampleClip(label,name,duration,lines.map((line,i)=>[i*span,(i+1)*span,line]))];
  }));
  return sampleFilm({id,title,genre,perspective,synopsis,seriesCover:"assets/"+art+".jpg",
    assets,choiceTitle:assets.choice.title,prompt,options,endings,comments:[],
    suggestions:[{label:"原始选择",prompt,labels:options}]});
}
