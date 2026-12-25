"use strict";

const icons = {
  wallet: '<path d="M20 8V6a2 2 0 0 0-2.4-2l-13 2.6A2 2 0 0 0 3 8.5V18a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2"/><path d="M3 9h17a1 1 0 0 1 1 1v1m-4 0h4v5h-4a2.5 2.5 0 1 1 0-5Z"/>',
  copyAddress: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  external: '<path d="M13 5h6v6m0-6-9 9"/><path d="M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  swapVertical: '<path d="M8 4v15m-4-4 4 4 4-4m4 5V5m-4 4 4-4 4 4"/>',
  play: '<path d="m8 5 12 7-12 7Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
  branch: '<circle cx="5" cy="12" r="2.4"/><circle cx="19" cy="5" r="2.4"/><circle cx="19" cy="19" r="2.4"/><path d="M7.5 12h3l6.5-5.5M10.5 12l6.5 5.5"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/>',
  text: '<path d="M5 7V4h14v3M12 4v16m-4 0h8"/>',
  flag: '<path d="M5 21V4c5-4 8 4 14 0v11c-6 4-9-4-14 0"/>',
  right: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  left: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  redo: '<path d="M3 13a8 8 0 1 1 2.5 5.8M3 6v7h7"/>',
  volume: '<path d="M3 9v6h4l5 4V5L7 9zm12-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9v6h4l5 4V5L7 9zm12 0 6 6m0-6-6 6"/>',
  fullscreen: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  people: '<circle cx="10" cy="7" r="3"/><path d="M4 20v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3m0-16a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v3"/>',
  sliders: '<path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  save: '<path d="M5 3h12l4 4v13H3V3zm2 0v6h10V3M7 20v-7h10v7"/>',
  spark: '<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  captions: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h4m2 0h4M7 14h2m2 0h6"/>'
};

function icon(name) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
}

function htmlText(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function mediaTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds || 0));
  return String(Math.floor(whole / 60)).padStart(2, "0") + ":" + String(whole % 60).padStart(2, "0");
}

function readLocal(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const endIds = ["a", "b"];
const endLetter = (id) => id.toUpperCase();
const optionLetter = (index) => String.fromCharCode(65 + index);

function storyEndingIds(story) {
  return Object.keys(story).filter((id) => typeof story[id].summary === "string");
}

function storyChoiceIds(story) {
  return Object.keys(story).filter((id) => Array.isArray(story[id].options));
}

const trainAssets = {
  opening: {
    title: "老板的转账", file: "assets/opening.mp4", poster: "assets/message.jpg", duration: 12,
    captions: [
      [0.5, 3.8, "零点，交易所暂停提现。"],
      [3.8, 6, "林澄的三万元卡住了。"],
      [6.1, 9.1, "一张转账截图发到她手机上。"],
      [9.1, 12, "老板刚转走了最后一笔钱。"]
    ]
  },
  train: {
    title: "半张截图", file: "assets/ending-a.mp4", poster: "assets/train.jpg", duration: 10,
    captions: [
      [0.4, 3.4, "林澄在车厢里追上了发图人。"],
      [3.4, 6.5, "他把完整截图递过来。"],
      [6.5, 10, "收款方是客户退款专户。她的钱到账了。"]
    ]
  },
  office: {
    title: "老板的录音", file: "assets/ending-b.mp4", poster: "assets/office.jpg", duration: 10,
    captions: [
      [0.4, 3.4, "林澄在值班室听完了录音。"],
      [3.4, 6.5, "「先把钱转给我，客户的事明天再说。」"],
      [6.5, 10, "她交出了录音，三万元仍没到账。"]
    ]
  },
  doors: sampleClip("站台交接", "choice-doors", 6, [
    [0.2, 2.3, "发图的人就在车里。"],
    [2.3, 6, "值班室也来消息了，说有老板的录音。"]
  ]),
  call: sampleClip("匿名电话", "choice-call", 6, [
    [0.2, 2.5, "「我在最后一节车厢。」"],
    [2.5, 6, "「别信我？去值班室听老板的录音。」"]
  ]),
  reflection: sampleClip("车窗里的证人", "choice-reflection", 6, [
    [0.2, 2.3, "发图人朝她挥手。"],
    [2.3, 6, "值班室发来一段录音。车门快关了。"]
  ]),
  light: sampleClip("两条消息", "choice-light", 6, [
    [0.2, 2.8, "值班室亮了灯，录音送到了。"],
    [2.8, 6, "发图人发来最后一句话。「我在车里。」"]
  ]),
  carriage: sampleClip("被裁掉的收款人", "train-carriage-choice", 7, [
    [0.4, 3.3, "截图里，收款人那一栏被裁掉了。"],
    [3.3, 7, "发图人就在前面。财务也发来了原始账单。"]
  ]),
  platformCall: sampleClip("值班室的录音", "train-platform-choice", 7, [
    [0.4, 3.3, "值班员递来一支录音笔。"],
    [3.3, 7, "手机又响了，这次是交易所的财务。"]
  ]),
  logbook: sampleClip("老板的私人账户", "train-ending-c", 8, [
    [0.4, 3.1, "林澄对上了账单编号。"],
    [3.1, 5.5, "收款人是老板本人。"],
    [5.5, 8, "账户被冻结，退款要等调查结果。"]
  ]),
  callback: sampleClip("三万元到账", "train-ending-d", 8, [
    [0.4, 3.2, "财务报出了她的退款单号。"],
    [3.2, 5.6, "转账是老板批的整批退款。"],
    [5.6, 8, "林澄走出站台，三万元到账。"]
  ])
};

const trainStory = {
  "opening": { title: "老板的转账", asset: "opening" },
  "choice": { title: "追谁的线索", asset: "doors",
    prompt: "车门快关了，林澄先查什么？", options: [{ label: "上车找发图人", target: "train-choice" }, { label: "去值班室听录音", target: "office-choice" }] },
  "train-choice": { title: "被裁掉的收款人", asset: "carriage",
    prompt: "谁能说清钱去了哪？", options: [{ label: "要完整截图", target: "a" }, { label: "核对原始账单", target: "c" }] },
  "office-choice": { title: "值班室的录音", asset: "platformCall",
    prompt: "先听录音还是接电话？", options: [{ label: "听老板的录音", target: "b" }, { label: "接财务的电话", target: "d" }] },
  "a": { title: "半张截图", asset: "train", summary: "截图裁掉了退款专户。林澄看完原图，等到了三万元退款。" },
  "b": { title: "老板的录音", asset: "office", summary: "录音里，老板让人把钱转给自己。林澄交出录音，退款仍没到账。" },
  "c": { title: "老板的私人账户", asset: "logbook", summary: "钱进了老板的私人账户。账户被冻结，退款要等调查结果。" },
  "d": { title: "三万元到账", asset: "callback", summary: "财务核对了退款单。林澄出站时，三万元到账。" }
};

// 每部剧沿用原有视频素材与时间轴，字幕和剧情树按剧集独立。
const trainSpinOffs = [
  {
    title: "提现白名单",
    teaser: "林澄发现，平台停提后，还有一份员工名单能放行。",
    story: {
      "opening": { title: "深夜提现名单", asset: "logbook" },
      "choice": { title: "白名单上的名字", asset: "light",
        prompt: "林澄先查哪条线索？", options: [{ label: "去值班室查记录", target: "office-choice" }, { label: "上车找同事", target: "train-choice" }] },
      "train-choice": { title: "同事的工号", asset: "carriage",
        prompt: "同事说自己没提现。该信谁？", options: [{ label: "核对银行回单", target: "a" }, { label: "打给本人", target: "d" }] },
      "office-choice": { title: "是谁改了名单", asset: "platformCall",
        prompt: "怎么查清是谁加的名字？", options: [{ label: "听审批录音", target: "b" }, { label: "核对登录记录", target: "c" }] },
      "a": { title: "提现失败", asset: "train", summary: "银行退回了员工的转账。名单里只有一笔钱真正转了出去。" },
      "b": { title: "老板的特批", asset: "office", summary: "老板把亲属列作员工，先提走了钱。林澄把录音交给调查员。" },
      "c": { title: "工号被冒用", asset: "login", summary: "同事休假那天，主管用他的工号放行了自己的提现。" },
      "d": { title: "退款名单", asset: "callback", summary: "同事发来客户回单。员工先垫付了退款，名单上是报销款。" }
    },
    clips: {
      logbook: ["深夜提现名单","交易所暂停了客户提现。","林澄却找到一张员工名单。","这几个人，今晚还能转钱。"],
      light: ["白名单上的名字","同事的名字排在第一。","他刚上车，值班室里还有一份审批记录。"],
      carriage: ["同事的工号","林澄上了车，同事却不在座位上。","他发来一张银行回单，说自己没提钱。"],
      platformCall: ["是谁改了名单","值班室还保留着当晚的录音。","电脑上也存着名单的修改记录。"],
      train: ["提现失败","林澄翻到银行回单的背面。","上面盖着「退回」两个字。","整张名单里只有一笔钱真的转走了。"],
      office: ["老板的特批","录音里传来老板的声音。","「她是我妹妹，先把她加成员工。」","那笔钱提走了。林澄交出了录音。"],
      callback: ["退款名单","林澄拨通了回单上的电话。","「我们垫付了客户的退款。」","同事发来凭证。那笔钱是报销款。"],
      login: ["工号被冒用","提现那天，同事在休假。","登录的电脑却在主管家里。","主管盗用工号，提走了自己的钱。"]
    }
  },
  {
    title: "假客服来电",
    teaser: "刚被拒绝提现，林澄就接到电话。客服说交两千元就能解冻。",
    story: {
      "opening": { title: "解冻要先交钱", asset: "call" },
      "choice": { title: "来电是真的吗", asset: "reflection",
        prompt: "对方说只剩十秒，林澄怎么做？", options: [{ label: "转两千元保证金", target: "a" }, { label: "挂断，找官方客服", target: "b" }] },
      "a": { title: "又损失两千", asset: "train", summary: "两千元进了私人账户。对方拉黑了林澄，原来的提现还卡着。" },
      "b": { title: "假客服露馅", asset: "office", summary: "官方客服确认没有解冻费。林澄保住了两千元，继续等退款。" }
    },
    clips: {
      call: ["解冻要先交钱","林澄的提现失败了。","「我是客服，交两千元就能解冻。」"],
      reflection: ["来电是真的吗","对方报出了她的余额。","「还有十秒。过时就提不出来了。」"],
      train: ["又损失两千","她把两千元转到了对方的账户。","再拨回去，电话已经打不通了。","提现还卡着，她又损失了两千。"],
      office: ["假客服露馅","林澄挂断电话，联系了平台客服。","「我们没打过电话，也没有解冻费。」","提现还得等，但两千元保住了。"]
    }
  }
];

function seriesFilm(film, edition) {
  if (film.id !== "after-last-train" || !trainSpinOffs[edition-1]) return film;
  const { title, teaser, story, clips } = trainSpinOffs[edition-1];
  const assets = { ...film.assets };
  for (const [key,[clipTitle,...lines]] of Object.entries(clips)) {
    // 第二部的开场和结局 C 共用原镜头，字幕分别保存。
    const original = film.assets[key==="login" ? "logbook" : key];
    assets[key] = { ...original, title: clipTitle,
      captions: original.captions.map(([from,to],i)=>[from,to,lines[i]]) };
  }
  return { ...film, seriesTitle:title, teaser, synopsis:teaser, story, assets,
    comments:[], suggestions:[{label:"突出选择",prompt:story.choice.prompt,labels:story.choice.options.map(o=>o.label)}] };
}

function restoreStory(film, saved) {
  if (film.id !== "after-last-train" || saved["train-choice"]) return saved;
  const expanded = structuredClone(film.story);
  for (const id of ["opening", "a", "b"]) expanded[id] = saved[id];
  expanded.choice = {
    ...saved.choice,
    options: saved.choice.options.map((option) => ({
      ...option, target: option.target === "a" ? "train-choice" : "office-choice"
    }))
  };
  return expanded;
}

const keys = {
  plays: "storyfun-plays-v1",
  story: "forkcut-story-v1",
  discovered: "forkcut-discovered-v1",
  comments: "forkcut-comments-v1",
  team: "storyfun-collaboration-v1",
  production: "storyfun-production-v1",
  election: "storyfun-branch-elections-v1"
};

function sampleClip(title, name, duration, captions) {
  return { title, file: "assets/" + name + ".mp4", poster: "assets/" + name + ".jpg", duration, captions };
}

function sampleFilm({ assets, choiceTitle, prompt, options, endings, ...film }) {
  return {
    ...film,
    assets,
    story: {
      opening: { title: assets.opening.title, asset: "opening" },
      choice: {
        title: choiceTitle, prompt,
        options: options.map((label, index) => ({ label, target: endIds[index] }))
      },
      a: { title: assets.a.title, asset: "a", summary: endings[0] },
      b: { title: assets.b.title, asset: "b", summary: endings[1] }
    }
  };
}

const seriesCatalog = [
  {
    id: "after-last-train", title: "最后一笔提现", genre: "加密交易",
    cover: "assets/platform.jpg",
    synopsis: "末班车上，林澄收到一张截图。老板真把钱转给了自己吗？",
    assets: trainAssets, story: trainStory,
    suggestions: [
      { label: "追查资金", prompt: "先找提供截图的人，还是先听录音？", labels: ["上车查收款人", "去值班室听录音"] },
      { label: "突出时间", prompt: "列车马上开了，林澄去哪儿？", labels: ["上车找证人", "留下查转账"] }
    ],
    comments: [
      { author: "许宁", role: "编剧", node: "choice", text: "两条线分别追查收款人和批准转账的人。" },
      { author: "陈遇", role: "视频制作", node: "opening", text: "手机先显示提现失败，再切到转账截图。" }
    ]
  },
  sampleFilm({
    id: "fog-harbor", title: "迟到的货轮", genre: "航运",
    cover: "assets/harbor-cover.jpg",
    synopsis: "唐澜的货船晚到十天。买家要退货，冷库只剩一个空位。",
    choiceTitle: "靠港前的选择", prompt: "唐澜先保住什么？",
    options: ["出海接货，抢冷库", "联系买家，保订单"],
    endings: ["鱼保住了，原买家却退了单。唐澜承担了转卖的差价。","唐澜答应承担额外运费，买家按原价收货。"],
    assets: {
      opening: sampleClip("绕行通知", "harbor-opening", 10, [
        [0.4, 3.1, "货船绕道好望角，迟了十天。"],
        [3.1, 6, "唐澜等的那船鱼快靠岸了。"],
        [6, 10, "买家要退单，冷库也只剩一个空位。"]
      ]),
      a: sampleClip("抢到冷库", "harbor-a", 9, [
        [0.4, 3.2, "唐澜开艇迎上货轮。"],
        [3.2, 5.9, "鱼及时送进冷库，保住了。"],
        [5.9, 9, "买家已经退单，她只能降价转卖。"]
      ]),
      b: sampleClip("保住订单", "harbor-b", 8, [
        [0.4, 2.9, "唐澜翻出了买家的语音。"],
        [2.9, 5.4, "「晚到也行，运费你出。」"],
        [5.4, 8, "她认下运费，买家派车来接货。"]
      ])
    },
    suggestions: [
      {label:"强调行动",prompt:"船要靠岸了，先接货还是打电话？",labels:["上船保鲜","争取买家收货"]},
      {label:"突出代价",prompt:"冷库只有一个空位，客户又要退单。先处理哪件事？", labels:["出海接货，抢冷库", "联系买家，保订单"]}
    ],
    comments: [{author:"许宁",role:"编剧",node:"choice",text:"让观众听清货船延误的天数。"}]
  }),
  sampleFilm({
    id: "sunday-lost-and-found", title: "妈妈的保单", genre: "银行",
    cover: "assets/sunday-cover.jpg",
    synopsis: "沈禾想取出妈妈的存款，却找到一份保单和一盒录音带。",
    choiceTitle: "保单是谁办的", prompt: "沈禾先查什么？",
    options: ["听当年的录音", "请老柜员认签名"],
    endings: ["录音里，柜员把十年保险说成一年存款。沈禾提交了投诉，等银行答复。","父亲承认自己陪妈妈买了保险。他拿出积蓄，先补上了急用的钱。"],
    assets: {
      opening: sampleClip("取不出的存款", "sunday-opening", 11, [
        [0.4, 3.5, "妈妈急着用钱，存款却取不出。"],
        [3.5, 7, "沈禾在车站取回妈妈寄存的包。"],
        [7, 11, "里面有一份十年保单，还有一盒录音带。"]
      ]),
      a: sampleClip("柜台录音", "sunday-a", 9, [
        [0.4, 3.2, "沈禾按下播放键。"],
        [3.2, 6.1, "「就存一年，对吧？」妈妈问。"],
        [6.1, 9, "柜员说对。沈禾拿着录音去投诉。"]
      ]),
      b: sampleClip("当年的签名", "sunday-b", 8, [
        [0.4, 2.9, "沈禾把保单递给寄存处的阿姨。"],
        [2.9, 5.5, "她曾在银行上班，认得那行签名。"],
        [5.5, 8, "「当年陪你妈办保险的是你爸。」"]
      ])
    },
    suggestions: [
      {label:"强调行动",prompt:"保单和录音带都在手里，先查哪件？",labels:["听妈妈的录音","问当年的柜员"]},
      {label:"突出代价",prompt:"妈妈急用这笔钱。先向谁确认当时的情况？", labels:["听当年的录音", "请老柜员认签名"]}
    ],
    comments: [{author:"许宁",role:"编剧",node:"choice",text:"让观众看清保单上写的是十年。"}]
  }),
  {
    id: "ninth-window", title: "九楼的三个房主", genre: "楼市",
    cover: "assets/cover-ninth-window.jpg",
    synopsis: "孟宜拿到新房钥匙。门一开，屋里两个人也拿着购房合同。", teaser: "孟宜拿到新房钥匙。门一开，里面已经住了两位房主。"
  },
  {
    id: "long-day-observatory", title: "消失的电费", genre: "加密货币",
    cover: "assets/cover-long-day.jpg",
    synopsis: "许望守着停机的矿场，手里两张电费单相差一百万。"
  },
  {
    id: "borrowed-wind", title: "跑一趟亏三百", genre: "大宗商品",
    cover: "assets/cover-borrowed-wind.jpg",
    synopsis: "宋原接了固定运费的长途单。油价一涨，这一趟要倒贴三百。"
  },
  {
    id: "paper-moon", title: "谁卖了我的画", genre: "数字藏品",
    cover: "assets/cover-paper-moon.jpg",
    synopsis: "买家找上门，老灯匠才知道自己的纸月亮被人做成了 NFT。"
  },
  {
    id: "dune-post-office", title: "少了一千美元", genre: "稳定币",
    cover: "assets/cover-dune-post.jpg",
    synopsis: "一万枚稳定币只值九千美元，驿站老板还肯交货吗？"
  },
  {
    id: "silent-bronze-bell", title: "最后一箱银子", genre: "古装改编",
    cover: "assets/cover-bronze-bell.jpg",
    synopsis: "钱庄只剩一箱现银，掌柜的亲戚却要从后门取走。"
  },
  {
    id: "snow-beyond-the-hill", title: "爸的养老钱", genre: "基金",
    cover: "assets/cover-snow-beyond.jpg",
    synopsis: "十万养老钱只剩七万。父亲把基金对账单塞进了食谱。"
  },
  {
    id: "spring-repair-station", title: "停机倒计时", genre: "股票",
    cover: "assets/cover-spring-repair.jpg",
    synopsis: "苏岚在旧机房接到电话。交易程序每秒都在下错单，只有她能停机。"
  }
];

// 新闻摘要与剧组的虚构情节分开存放。日期是来源的发布日期。
const topics = {
  "after-last-train": {
    title: "交易所暂停提现", brief: "钱提不出来了，林澄该相信谁？",
    rules: ["交易所突然暂停提现。","钱被卡住了，主角相信谁？","交代谁拿到了钱，谁还在等。"],
    news: { publisher: "美国证监会起诉书第 108 段", date: "2022-12-21",
      fact: "2022 年 11 月 8 日，FTX 暂停所有客户提现。",
      url: "https://www.sec.gov/files/litigation/complaints/2022/comp-pr2022-234.pdf#page=33" }
  },
  "fog-harbor": {
    title: "红海危机，货船绕行", brief: "一船生鲜迟到十天，谁来赔？",
    rules: ["货船临时改道。","救货，还是先保住订单？","交代损失由谁承担。"],
    news: { publisher: "国际货币基金组织", date: "2024-03-07",
      fact: "红海航运受阻，船只绕行好望角，平均交货时间延长至少 10 天。",
      url: "https://www.imf.org/en/Blogs/Articles/2024/03/07/Red-Sea-Attacks-Disrupt-Global-Trade" }
  },
  "sunday-lost-and-found": {
    title: "存款变保险", brief: "说好存一年，怎么变成了十年保单？",
    rules: ["家人急着取钱。","查当年录音，或找经办人。","说清是谁办的、钱怎么处理。"],
    news: { publisher: "人民日报", date: "2017-04-17",
      fact: "监管部门通报银行销售误导案例，储户去存钱，却被办成了保险。",
      url: "https://finance.people.com.cn/n1/2017/0417/c1004-29214061.html" }
  },
  "ninth-window": {
    title: "一房多卖", brief: "三家人买了同一套房，谁在收钱？",
    rules: ["两位买家在门口相遇。","查合同，或找收款人。","说清几笔房款的去向。"],
    news: { publisher: "检察日报", date: "2016-06-28",
      fact: "海南澄迈一名房管官员失职，地产商一房多卖，造成上亿元损失。",
      url: "https://www.spp.gov.cn/zdgz/201606/t20160628_120958.shtml" }
  },
  "long-day-observatory": {
    title: "比特币矿场停机", brief: "矿场关门了，客户预付的电费还能退吗？",
    rules: ["矿机一夜停摆。","查电表，或查账单。","找到最后一笔电费的收款人。"],
    news: { publisher: "国家发展改革委", date: "2021-09-24",
      fact: "多部门发文严禁新增虚拟货币挖矿项目，要求存量项目有序退出。",
      url: "https://www.ndrc.gov.cn/xwdt/tzgg/202109/t20210924_1297475_ext.html" }
  },
  "borrowed-wind": {
    title: "油价上涨", brief: "油价涨了，运费没涨。这趟货还送吗？",
    rules: ["司机接到一张亏本订单。","按原价送，或停车重谈。","算出最后谁补了油钱。"],
    news: { publisher: "国家发展改革委", date: "2022-03-17",
      fact: "国内汽油、柴油价格分别每吨上调 750 元和 720 元。",
      url: "https://www.ndrc.gov.cn/xwdt/xwfb/202203/t20220317_1319438.html" }
  },
  "paper-moon": {
    title: "NFT 项目方失联", brief: "头像卖完，项目方就失联了。谁来退款？",
    rules: ["头像售罄，群主消失。","找画师，或查收款记录。","分清谁画了图、谁拿了钱。"],
    news: { publisher: "美国司法部", date: "2022-03-24",
      fact: "美国检方指控两名 Frosties 项目发起人卖出 NFT 后放弃项目并转走资金。",
      url: "https://www.justice.gov/usao-sdny/pr/two-defendants-charged-non-fungible-token-nft-fraud-and-money-laundering-scheme-0" }
  },
  "dune-post-office": {
    title: "稳定币脱锚", brief: "稳定币跌到 0.9 美元，买家还按一美元付。差价谁补？",
    rules: ["收款当天，币价大跌。","按约定的美元收款，或按币数收款。","算清买卖双方各付了多少。"],
    news: { publisher: "美联储研究简报", date: "2024-02-23",
      fact: "2023 年 3 月，硅谷银行被接管后，稳定币 USDC 一度偏离 1 美元。",
      url: "https://www.federalreserve.gov/econres/notes/feds-notes/primary-and-secondary-markets-for-stablecoins-20240223.html" }
  },
  "silent-bronze-bell": {
    title: "银行挤兑", brief: "钱庄的银子只够兑一半，先给谁？",
    rules: ["开门前，门口排起长队。","按先后兑付，或优先小额储户。","跟着最后一张银票看结果。"],
    news: { publisher: "美联储监察长办公室", date: "2023-09-25",
      fact: "硅谷银行在 2023 年 3 月遭遇约 400 亿美元的挤兑，随后被接管。",
      url: "https://oig.federalreserve.gov/reports/board-material-loss-review-silicon-valley-bank-sep2023.htm" }
  },
  "snow-beyond-the-hill": {
    title: "养老基金亏损", brief: "父亲的基金亏了三成，家里急需的住院费怎么办？",
    rules: ["一张对账单被家人发现。","先问父亲，或先找当年的销售。","一家人怎么付眼前的账？"],
    news: { publisher: "挪威央行投资管理局", date: "2023-01-31",
      fact: "挪威政府全球养老基金公布的 2022 年收益率为 −14.1%。",
      url: "https://www.nbim.no/en/news-and-insights/the-press/press-releases/2023/negative-returns-in-a-challenging-year" }
  },
  "spring-repair-station": {
    title: "炒股程序失控", brief: "程序突然疯狂下单。关掉系统，还是让它自己纠错？",
    rules: ["账户出现意外卖单。","立刻停机，或等待自动纠错。","找出错误指令，算清损失。"],
    news: { publisher: "美国证监会", date: "2013-10-16",
      fact: "2012 年，骑士资本的自动交易系统发出数百万笔错误订单，亏损超过 4.6 亿美元。",
      url: "https://www.sec.gov/newsroom/press-releases/2013-222" }
  }
};
const films = seriesCatalog.map(({title: seriesTitle, ...film}) => ({
  ...film, seriesTitle, teaser:film.synopsis, topic: topics[film.id], title: topics[film.id].title
}));

const studioOutlines = {
  "ninth-window": {
    opening: "新房撞上老业主", choice: "第三份合同", prompt: "孟宜先核对哪一份记录？",
    paths: [["查物业登记簿","同一把钥匙","登记簿里有三名买家，每人都交过一笔首付。"],
      ["核对收款账户","三份合同","三份合同指向同一个收款人，三家人决定一起报案。"]]
  },
  "long-day-observatory": {
    opening: "矿场断电", choice: "两张电费单", prompt: "先核对电表还是查预付款？",
    paths: [["核对电表","空转的账单","矿机早停了，账单却还在跑。许望拿着读数找回了多扣的费用。"],
      ["追查预付款","钱没交到电站","公司拿预付款补了旧债，客户排队登记退款。"]]
  },
  "borrowed-wind": {
    opening: "半路涨价", choice: "还送不送", prompt: "货已经装车，宋原还送吗？",
    paths: [["照原价跑完","倒贴三百","客户准时签收，宋原自己补了三百元油钱。"],
      ["找货主重谈","拼车分摊","货主联系上另一批发货人，两单拼车补上了油费。"]]
  },
  "paper-moon": {
    opening: "头像卖光了", choice: "谁收了钱", prompt: "买家该先找画师还是查收款记录？",
    paths: [["去灯铺找画师","一张旧画稿","老灯匠拿出原稿。他只卖过一盏灯，从没卖过头像。"],
      ["追查销售款","空掉的钱包","销售款全进了运营方的钱包，买家把转账记录交给了警方。"]]
  },
  "dune-post-office": {
    opening: "货款到账", choice: "少了一千", prompt: "这张订单怎么结？",
    paths: [["要求补足美元","补上一千","买家又付了一千美元，驿站老板这才交货。"],
      ["照原币数交货","卖家承担差价","老板按币数收款，兑换后少了一千美元，白跑了这趟。"]]
  },
  "silent-bronze-bell": {
    opening: "钱庄门前", choice: "最后一箱现银", prompt: "亲戚来敲后门，掌柜怎么分银子？",
    paths: [["按队伍顺序兑","大户取空银箱","排头的大户拿走最后一箱银子，小储户只能等明天。"],
      ["先兑小额银票","最小的银票","伙计们都领到了工钱，亲戚攥着大额银票坐到了天黑。"]]
  },
  "snow-beyond-the-hill": {
    opening: "食谱里的账单", choice: "住院费缺口", prompt: "陈霜发现亏损，先找谁谈？",
    paths: [["和父亲算账","一家人的账本","父亲把账本交给陈霜，兄妹俩先凑齐了住院费。"],
      ["找当年的销售","一段旧录音","销售承诺保本的录音还在。陈霜提交投诉，先用积蓄垫了医药费。"]]
  },
  "spring-repair-station": {
    opening: "异常卖单", choice: "停机按钮", prompt: "卖单还在跳，苏岚要等程序自动纠错吗？",
    paths: [["立刻停机","最后一笔错单","苏岚切断系统。旧程序重复下单，损失停在了两万元。"],
      ["等自动纠错","翻倍的损失","修复指令又触发了旧程序。系统彻底停下时，已经亏了四万元。"]]
  }
};

function studioProject(film) {
  const outline = studioOutlines[film.id];
  if (film.story || !outline) return film;
  const { opening, choice, prompt, paths } = outline;
  const story = {
    opening: { title: opening, script: film.synopsis },
    choice: { title: choice, prompt, options: paths.map(([label], i) => ({ label, target: endIds[i] })) },
    a: { title: paths[0][1], summary: paths[0][2] },
    b: { title: paths[1][1], summary: paths[1][2] }
  };
  if (film.id === "paper-moon") story.choice.writer = "self";
  return {
    ...film, preproduction: true, story, assets: {sample:{...trainAssets.opening,title:"演示素材 · 老板的转账"}}, comments: [],
    suggestions: [{ label: "突出结局线索", prompt: `${choice}，你会选择哪条路？`, labels: paths.map(([label]) => label) }]
  };
}

const tokenSupply = 1_000_000_000;
const demoEthInUsd = 2_500;

// Fictional 24-hour market-cap samples in millions of USD, in chronological order.
const demoMarkets = {
  "after-last-train": { symbol: "LAST", balance: 2_500_000, editMinimum: 1_000_000, caps: [19.30 / 1.1606, 18.02, 18.16, 17.64, 19.06, 20.53, 19.66, 17.84, 17.62, 17.75, 18.47, 17.56, 18.21, 18.71, 18.06, 18.98, 19.27, 17.93, 18.60, 19.31, 20.68, 19.52, 19.46, 19.30] },
  "fog-harbor": { symbol: "FOG", balance: 850_000, editMinimum: 1_500_000, caps: [5.56, 5.23, 5.32, 5.67, 5.64, 5.92, 5.59, 6.10, 5.98, 6.32, 6.16, 6.42] },
  "sunday-lost-and-found": { symbol: "SUNDAY", balance: 1_200_000, editMinimum: 1_200_000, caps: [3.96, 4.11, 4.16, 3.92, 4.04, 3.84, 3.91, 3.77, 3.80, 3.72, 3.73, 3.74] },
  "ninth-window": { symbol: "NINTH", balance: 420_000, editMinimum: 500_000, caps: [1.71, 1.75, 1.77, 1.74, 1.79, 1.91, 1.87, 1.92, 1.86, 2.04, 2.01, 2.08] },
  "long-day-observatory": { symbol: "LDAY", balance: 2_000_000, editMinimum: 1_500_000, caps: [1.18, 1.15, 1.09, 1.16, 1.20, 1.09, 1.04, 1.13, 1.10, 1.15, 1.11, 1.12] },
  "borrowed-wind": { symbol: "BWIND", balance: 160_000, editMinimum: 250_000, caps: [0.695, 0.702, 0.658, 0.710, 0.717, 0.756, 0.731, 0.759, 0.775, 0.737, 0.786, 0.802] },
  "paper-moon": { symbol: "PMOON", balance: 1_800_000, editMinimum: 750_000, caps: [1.33, 1.41, 1.37, 1.48, 1.42, 1.45, 1.52, 1.51, 1.55, 1.47, 1.56, 1.58] },
  "dune-post-office": { symbol: "DUNE", balance: 0, editMinimum: 350_000, caps: [0.875, 0.856, 0.901, 0.895, 0.810, 0.845, 0.802, 0.778, 0.785, 0.805, 0.803, 0.799] },
  "silent-bronze-bell": { symbol: "BELL", balance: 500_000, editMinimum: 400_000, caps: [0.463, 0.477, 0.461, 0.486, 0.513, 0.470, 0.502, 0.528, 0.521, 0.525, 0.541, 0.552] },
  "snow-beyond-the-hill": { symbol: "SNOW", balance: 911_000, editMinimum: 600_000, caps: [0.685, 0.668, 0.690, 0.711, 0.721, 0.705, 0.702, 0.735, 0.717, 0.743, 0.745, 0.752] },
  "spring-repair-station": { symbol: "REPAIR", balance: 275_000, editMinimum: 350_000, caps: [0.960, 0.964, 1.02, 0.971, 0.922, 0.972, 0.952, 0.968, 0.941, 0.975, 0.980, 0.960] }
};

function projectEditAccess(film) {
  const { symbol, balance, editMinimum } = demoMarkets[film.id];
  const connected = walletIsConnected();
  const early = isPresale(film);
  const canEdit = connected && (early ? saleFor(film)?.approved && saleFor(film).status === "presale" : balance >= editMinimum);
  return { symbol, balance: connected ? balance : null, editMinimum, canEdit: !!canEdit, early, stage:saleStage(film) };
}
