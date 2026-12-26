"use strict";

const icons = {
  heart: '<path d="M20.8 4.9a5.5 5.5 0 0 0-7.8 0L12 6l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z"/>',
  bookmark: '<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4-7 4Z"/>',
  views: '<rect x="2" y="4" width="20" height="16" rx="4"/><path d="m10 9 5 3-5 3Z" fill="currentColor"/>',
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

const demoMode = new URLSearchParams(location.search).get("demo");
const marketSession = demoMode==="crypto";
const ftxSession = demoMode==="ftx" || marketSession;
const ftxPrefix = marketSession ? "storyfun-crypto-demo:" : "storyfun-ftx-demo:";
function readLocal(key, fallback) {
  try {
    const value = ftxSession ? sessionStorage.getItem(ftxPrefix+key) : localStorage.getItem(key);
    return value ? JSON.parse(value) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function writeLocal(key, value) {
  try {
    if(ftxSession) sessionStorage.setItem(ftxPrefix+key,JSON.stringify(value));
    else localStorage.setItem(key, JSON.stringify(value));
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

// 每部剧集的开场、选项和结局都对应独立短片。保留原节点标识，兼容旧进度。
function newsreel(series, clips) {
  return Object.fromEntries(Object.entries(clips).map(([key,[title,duration,...lines]])=>{
    const step=duration/lines.length;
    const captions=lines.map((line,i)=>[i === 0 ? 0.25 : i*step,(i+1)*step,line]);
    const base="assets/"+series+"-"+key;
    return [key,{title,duration,captions,file:base+".mp4",poster:base+".jpg"}];
  }));
}

const trainAssets = newsreel("wire", {
  opening: ["突发快讯",12,"凌晨，财经编辑许遥收到币安失窃的消息。","工作群里传来一张截图。","「用户的 63 亿美元全没了？」","离发稿只剩一分钟。"],
  doors: ["一分钟截稿",6,"值班主编催她发稿。","一边是平台公告，一边是读者发来的扣款截图。"],
  call: ["热线录音",6,"「我账户里的钱呢？」热线里挤满了人声。","许遥打开公告，又点开读者的截图。"],
  reflection: ["两份证据",6,"群里的人说钱没了，公告说平台承担损失。","先查哪一条？"],
  light: ["夜班编辑台",6,"主编问，数字核过了吗？","许遥眼前只剩两扇窗口。公告，和一张截图。"],
  carriage: ["公告里的两个数",7,"被盗约 63 亿，预留超过 63.4 亿。","同事问，这两个数字能不能合成一句？"],
  platformCall: ["截图的另一半",7,"截图只露出一笔转出，看不到时间。","许遥请读者把原图发来。"],
  train: ["平台承担损失",10,"许遥把标题改成「币安热钱包被盗」。","正文写明，币安称将承担损失。","她没有把平台失窃写成用户余额清零。"],
  office: ["昨晚的转账",10,"原图来了。转账发生在事件之前。","读者这才想起，那是自己转的。","许遥撤掉了截图。"],
  logbook: ["更正快讯",8,"快讯刚发出，主编就打来电话。","「预留资金不等于追回。」","许遥更正标题，向读者致歉。"],
  callback: ["被转发的误报",8,"截图跟着快讯发了出去。","原图随后传来，时间对不上。","许遥撤回了稿子，转发却还在继续。"]
});
const trainStory = {
  "opening": { title: "突发快讯", asset: "opening" },
  "choice": { title: "截稿前一分钟", asset: "doors",
    prompt: "许遥先核实哪份材料？", options: [{ label: "读平台公告", target: "train-choice" }, { label: "核实扣款截图", target: "office-choice" }] },
  "train-choice": { title: "公告里的两个数", asset: "carriage",
    prompt: "预留资金能写成已经追回吗？", options: [{ label: "分开写失窃和赔付", target: "a" }, { label: "写成资金已追回", target: "c" }] },
  "office-choice": { title: "截图的另一半", asset: "platformCall",
    prompt: "原图还没到，要发稿吗？", options: [{ label: "等完整凭证", target: "b" }, { label: "先发截图", target: "d" }] },
  "a": { title: "平台承担损失", asset: "train", summary: "稿件引用平台公告，分清了热钱包损失和用户余额。" },
  "b": { title: "昨晚的转账", asset: "office", summary: "读者确认是自己转的钱。许遥没让一张旧截图制造恐慌。" },
  "c": { title: "更正快讯", asset: "logbook", summary: "预留资金被写成已追回，编辑部发出了更正。" },
  "d": { title: "被转发的误报", asset: "callback", summary: "稿子能撤回，读者已经转发的截图却收不回来。" }
};
const trainSpinOffs = [
  {
    title: "冻结之后", perspective: "资金追踪员", seriesCover: "assets/s-freeze.webp",
    teaser: "两份冻结通知、一张入账回单。周恺得在交报告前查清，同一笔钱究竟被算了几次。",
    story: {
      "opening": { title: "追踪任务", asset: "logbook" },
      "choice": { title: "钱在哪里", asset: "light",
        prompt: "周恺先核对哪份记录？", options: [{ label: "排查冻结清单", target: "office-choice" }, { label: "查入账回单", target: "train-choice" }] },
      "train-choice": { title: "回单上的编号", asset: "carriage",
        prompt: "金额相同，编号差了一位。怎么确认？", options: [{ label: "查回单原件", target: "a" }, { label: "请财务复核", target: "d" }] },
      "office-choice": { title: "冻结清单", asset: "platformCall",
        prompt: "两家机构报来的记录该怎样统计？", options: [{ label: "按交易编号查重", target: "b" }, { label: "直接合计金额", target: "c" }] },
      "a": { title: "不是这笔钱", asset: "train", summary: "相同金额的回单属于另一笔结算，到账情况还需确认。" },
      "b": { title: "只算一次", asset: "office", summary: "两家机构报送同一笔冻结。去重后，报告保留一笔待追回记录。" },
      "c": { title: "多算了一倍", asset: "login", summary: "两份通知重复计入，周恺错过了交报告的时间。" },
      "d": { title: "迟到的回执", asset: "callback", summary: "财务在截稿前认出了另一位客户的结算单。" }
    },
    clips: newsreel("freeze", {
      logbook: ["追踪任务",8,"风控分析员周恺收到一批转账记录。","同事催他汇报追回金额。","记录里只有两个字，冻结。"],
      light: ["钱在哪里",6,"发行方发来了冻结清单。","财务手里还有另一份入账回单。"],
      carriage: ["回单上的编号",7,"回单里的数额和冻结清单一样。","周恺却发现，尾号差了一位。"],
      platformCall: ["冻结清单",7,"两家机构都报了一笔冻结。","地址一样，报送时间却差了几秒。"],
      train: ["不是这笔钱",10,"周恺查到了回单原件。","这是一笔日常结算，金额恰好相同。","他把追回金额改回了待确认。"],
      office: ["只算一次",10,"两份清单上的交易编号相同。","周恺划掉了重复的那一行。","报告只记了一笔冻结，没有写成已追回。"],
      login: ["多算了一倍",8,"周恺把两封邮件里的金额相加。","复核时，两笔记录指向同一笔转账。","整份报告退回重做。"],
      callback: ["迟到的回执",8,"周恺请财务再核一遍。","银行确认，回单属于另一位客户。","他保住了截稿前最后一次改数的机会。"]
    })
  },
  {
    title: "理赔来电", perspective: "普通用户", seriesCover: "assets/s-call.webp",
    teaser: "自称客服的人说，先交两千元就能领赔付款。陈远只有十秒做决定。",
    story: {
      "opening": { title: "陌生来电", asset: "call" },
      "choice": { title: "先交保证金", asset: "reflection",
        prompt: "电话里的人催陈远转账，他怎么做？", options: [{ label: "转两千元", target: "a" }, { label: "挂断，自行核实", target: "b" }] },
      "a": { title: "第二笔损失", asset: "train", summary: "所谓理赔成了另一场骗局，陈远损失了两千元。" },
      "b": { title: "没有这项收费", asset: "office", summary: "陈远自己联系平台核实，识破了假客服。" }
    },
    clips: newsreel("call", {
      call: ["陌生来电",6,"币安失窃的消息传来后，陈远接到一通电话。","「您好，您有一笔赔付款待领。」"],
      reflection: ["先交保证金",6,"对方要他先转两千元保证金。","「名额马上过期，现在办吗？」"],
      train: ["第二笔损失",10,"陈远付了两千元，等来的却是第二张账单。","对方又要一笔手续费。","他再打回去，号码已经停机。"],
      office: ["没有这项收费",10,"陈远挂掉电话，从应用里联系了客服。","客服确认没有这笔收费。","他保留来电记录，举报了假客服。"]
    })
  }
];

// FTX 剧集。共用叙事与剧币，分开保存故事、片段及观看进度。
// 分支节点沿用画布上、下两条路线的固定位置。字幕由播放器叠加。
function ftxEpisode(series, nodes) {
  const story = {}, videos = {};
  for (const [id, [title, duration, lines, detail, paths]] of Object.entries(nodes)) {
    const asset = id === "train-choice" ? "left" : id === "office-choice" ? "right" : id;
    videos[asset] = [title, duration, ...lines];
    story[id] = { title, asset };
    if (paths) {
      story[id].prompt = detail;
      story[id].options = paths.map(([label, target]) => ({label, target}));
    } else if (detail) story[id].summary = detail;
  }
  return { ...series, story, clips: newsreel(series.reel, videos) };
}

const ftxEpisodes = [
  ftxEpisode({
    reel: "mail", title: "遗失的对账单", perspective: "平台客户",
    seriesCover: "assets/s-ftx.webp",
    teaser: "宣判那天，朋友问起两年前一起转进 FTX 的钱。周然翻遍旧邮箱，唯独少了一张对账单。"
  }, {
    opening: ["宣判那天", 9, [
      "周然收拾工位时，老朋友打来电话。",
      "「FTX 创始人判了 25 年。那咱俩的钱呢？」",
      "两年前，是周然带他开的户。"
    ]],
    choice: ["旧邮箱", 7, [
      "邮箱里只剩一封入金通知，附件打不开。",
      "桌上有个旧 U 盘。朋友又发来了判决结果。"
    ], "周然先找哪条线索？", [["查找转账记录","a"],["先看法院判决","b"]]],
    a: ["原始凭证", 10, [
      "U 盘里有当年的银行流水。",
      "汇款人那一栏，写的是朋友的名字。",
      "周然拨了回去。「找到了。咱们一笔一笔对。」"
    ], "两人找到了原始汇款记录，把各自的入金金额分清了。"],
    b: ["判决之外", 10, [
      "判决只写了刑期，没说两人的钱何时到账。",
      "周然删掉了打了一半的「快了」。",
      "「我也不知道。你还留着银行回单吗？」"
    ], "周然没有把宣判当成到账通知。这一次，他对朋友说了实话。"]
  }),
  ftxEpisode({
    reel: "press", title: "直播前九十秒", perspective: "驻庭记者",
    seriesCover: "assets/s-press.webp",
    teaser: "法院门口，一位客户愿意接受采访，却不想让家人认出来。记者叶青马上就要连线。"
  }, {
    opening: ["法院门口", 9, [
      "FTX 创始人被判 25 年，记者叶青在法院外候场。",
      "一位客户走过来。「能让我说两句吗？」",
      "导播在耳机里提醒她。「还有九十秒。」"
    ]],
    choice: ["镜头之外", 6, [
      "「别拍脸。家里还不知道我把钱放在了这里。」",
      "叶青关掉镜头，按住耳机。"
    ], "叶青准备怎样报道？", [["留下他的声音","train-choice"],["只用公开材料","office-choice"]]],
    "train-choice": ["一句方言", 7, [
      "经他同意，叶青录下一句「那是我爸的养老钱」。",
      "他听了回放，愣住了。「这口音，一听就知道是我。」"
    ], "还剩十秒，采访怎么播？", [["请他确认后由叶青转述","a"],["先保留原声","c"]]],
    "office-choice": ["提词器", 7, [
      "提词器上打出「客户即将收到赔款」。",
      "叶青在司法部的通报里找不到这个日期。"
    ], "马上切入直播，怎么开场？", [["只播已核实的判决","b"],["照着提词器念","d"]]],
    a: ["没有名字的采访", 9, [
      "客户点头。叶青摘下他的麦克风。",
      "她对着镜头说，有人还没敢告诉家里。",
      "镜头外，他举起了拇指。"
    ], "客户同意转述。观众听见了他的处境，没人听见那句方言。"],
    b: ["只说能确认的事", 9, [
      "「法院判处他 25 年监禁。」",
      "「至于每位客户何时收到钱，我们还在核实。」",
      "导播把那行字幕撤了。"
    ], "叶青报道了刑期，把客户最关心的到账时间留给后续追访。"],
    c: ["静音键", 9, [
      "叶青示意导播准备播放原声。",
      "「等等，我不想播了。」他伸手按住录音笔。",
      "导播紧急切回演播室。"
    ], "当事人撤回许可，连线提前结束，录音没有播出。"],
    d: ["第二次连线", 9, [
      "「即将收到赔款。」话一出口，电话就响了。",
      "「到底是哪一天？」叶青没法回答。",
      "十分钟后，她再次出镜，更正了报道。"
    ], "一条未经核实的提词让叶青第二次走到镜头前。"]
  }),
  ftxEpisode({
    reel: "books", title: "第七行", perspective: "法务会计",
    seriesCover: "assets/s-books.webp",
    teaser: "受客户委托，法务会计方宁翻出两张金额相同的回单。第七行的八千美元，到底算一笔还是两笔？"
  }, {
    opening: ["夜班委托", 9, [
      "判决消息传来，方宁收到一箱旧账。",
      "委托人说，这是他当年转给 FTX 的全部记录。",
      "「明早见家人，我想知道自己到底存进了多少。」"
    ]],
    choice: ["两张回单", 7, [
      "表格第七行和第八行，都是八千美元。",
      "日期差了一天，回单上的编号却只印了一半。"
    ], "方宁先从哪里查起？", [["对比两张回单","train-choice"],["翻银行流水","office-choice"]]],
    "train-choice": ["跨过午夜", 7, [
      "一张写着 23:58，另一张是次日 00:02。",
      "一张是汇出通知，另一张是入账通知。"
    ], "相隔四分钟，怎么记账？", [["找完整流水号","a"],["按日期分成两笔","c"]]],
    "office-choice": ["第二个账户", 7, [
      "银行流水里只有一笔扣款。",
      "客户想起来，他还有一个和妹妹共用的账户。"
    ], "天快亮了，下一步怎么办？", [["请两人补交另一份流水","b"],["先交一份带疑问的表","d"]]],
    a: ["同一笔钱", 9, [
      "方宁从邮件里找到了完整回单。",
      "两个编号一模一样。钱只转了一次。",
      "她划掉第八行，把两份凭证夹在一起。"
    ], "同一笔八千美元留下两次通知。方宁合并了重复记录。"],
    b: ["妹妹的文件夹", 9, [
      "妹妹发来了共用账户的流水。",
      "里面没有第二笔扣款，却有一份带编号的回执。",
      "号码和哥哥的一致。两人终于把账对上了。"
    ], "两份流水只对应一次转账，兄妹共同确认了这笔记录。"],
    c: ["多出的八千", 9, [
      "方宁把两行金额相加，交出草表。",
      "「可我那个月，账上总共只有一万美元。」",
      "她把报告收了回来。"
    ], "同一笔钱被算了两遍。原本要交给家人的表格只能重做。"],
    d: ["空着的那一栏", 9, [
      "方宁在第七行标上「已核实」。",
      "第八行，她只写了「待补凭证」。",
      "天亮时，客户带着这张表去见了家人。"
    ], "方宁保留了一笔已确认的入金，另一笔留待补证，没有把疑点计入总额。"]
  })
];

const extraSeries = { "after-last-train": trainSpinOffs, "ftx-verdict": ftxEpisodes.slice(1) };

function seriesFilm(film, edition) {
  const item = extraSeries[film.id]?.[edition-1];
  if (!item) return film;
  const { title, teaser, story, clips, seriesCover, perspective } = item;
  return { ...film, seriesTitle:title, seriesCover, perspective, teaser, synopsis:teaser, story,
    assets:film.id==="after-last-train" ? {...film.assets,...clips} : clips, comments:[],
    suggestions:[{label:"突出选择",prompt:story.choice.prompt,labels:story.choice.options.map(o=>o.label)}] };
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
        title: choiceTitle, prompt, ...(assets.choice ? {asset:"choice"} : {}),
        options: options.map((label, index) => ({ label, target: endIds[index] }))
      },
      a: { title: assets.a.title, asset: "a", summary: endings[0] },
      b: { title: assets.b.title, asset: "b", summary: endings[1] }
    }
  };
}

const seriesCatalog = [
  {
    id: "after-last-train", title: "快讯发出前", perspective: "财经记者", genre: "加密交易",
    seriesCover: "assets/s-wire.webp",
    synopsis: "离截稿只剩一分钟。许遥手里，一份公告和一张扣款截图给出了不同答案。",
    assets: trainAssets, story: trainStory,
    suggestions: [
      { label: "核实证据", prompt: "哪条消息值得先查？", labels: ["核对公告数字", "查截图时间"] },
      { label: "截稿压力", prompt: "只剩一分钟，先给谁打电话？", labels: ["联系平台", "联系发图人"] }
    ],
    comments: [
      { author:"许宁", role:"编剧", node:"choice", text:"两条线分别核对被盗金额和截图时间。" },
      { author:"陈遇", role:"视频制作", node:"opening", text:"用编辑部夜景开场，再切到待核实的消息。" }
    ]
  },
  sampleFilm({
    id: "fog-harbor", title: "爆仓前的呼救", genre: "合约交易", perspective: "海岸电台值班员",
    seriesCover: "assets/s-crash.webp",
    synopsis: "1011 暴跌那晚，弟弟从海上喊唐澜给合约补钱。她刚摸到船队保险柜的钥匙，电台就断了。",
    choiceTitle: "电台断线", prompt: "弟弟喊着「快补保证金」，唐澜先做什么？",
    options: ["呼叫船长，确认人在哪里","打开保险柜，核对账本"],
    endings: ["船长找到了弟弟。仓位被强平后，他终于承认，自己拿出海的工钱开了高倍合约。","唐澜发现弟弟动过船队的油钱。她锁上柜门，等他回港一起对账。"],
    assets: {
      opening: sampleClip("海上来电", "harbor-opening", 10, [
        [0.4, 3.1, "10 月 11 日，比特币急跌。"],
        [3.1, 6, "弟弟从海上喊来：「姐，要爆仓了！」"],
        [6, 10, "「拿柜子里的钱补一下，快！」"]
      ]),
      a: sampleClip("船长的回话", "harbor-a", 9, [
        [0.4, 3.2, "唐澜呼叫船长：「先找到我弟！」"],
        [3.2, 5.9, "船长回话：「人在甲板上，仓爆了。」"],
        [5.9, 9, "「姐，我把这趟工钱全亏了。」"]
      ]),
      b: sampleClip("钥匙下的账本", "harbor-b", 8, [
        [0.4, 2.9, "唐澜用钥匙打开保险柜。"],
        [2.9, 5.4, "账本上，弟弟还挪了船队的油钱。"],
        [5.4, 8, "她锁上柜门：「回来，一起把账说清。」"]
      ])
    },
    suggestions: [
      {label:"海上的回音",prompt:"船长能找到弟弟，钥匙能打开保险柜。先查哪边？",labels:["请船长找人","先看船队账本"]},
      {label:"还原原稿",prompt:"弟弟喊着「快补保证金」，唐澜先做什么？",labels:["呼叫船长，确认人在哪里","打开保险柜，核对账本"]}
    ],
    comments: [{author:"许宁",role:"编剧",node:"choice",text:"无线电里最后一个「快」字被风声切断，再让观众选择。"}]
  }),
  sampleFilm({
    id: "sunday-lost-and-found", title: "说好的一美元", genre: "稳定币", perspective: "儿子",
    seriesCover: "assets/s-terra.webp",
    synopsis: "UST 脱锚，LUNA 暴跌。沈禾跟母亲说，钱是她自愿换的。母亲没争，只托人送来一盒磁带。",
    choiceTitle: "谁说过保本", prompt: "磁带和信封，沈禾先打开哪一个？",
    options: ["戴上耳机听录音","请阿姨拆开信封"],
    endings: ["录音里承诺兜底的人是沈禾自己。他拨通母亲的电话，承认自己说错了。","母亲早把留给儿子开店的钱换成了 UST。沈禾把钥匙退给房东，和她约好一起回家。"],
    assets: {
      opening: sampleClip("一盒旧磁带", "sunday-opening", 11, [
        [0.4, 3.5, "UST 跌破一美元，LUNA 也崩了。"],
        [3.5, 7, "沈禾问妈妈：「当初谁说一定保本？」"],
        [7, 11, "车站阿姨递给他一盒磁带和一封信。"]
      ]),
      a: sampleClip("原来是我", "sunday-a", 9, [
        [0.4, 3.2, "磁带里响起了沈禾自己的声音。"],
        [3.2, 6.1, "「妈，一枚就值一美元。差多少我补。」"],
        [6.1, 9, "他拨通电话：「妈，是我说错了。」"]
      ]),
      b: sampleClip("没开成的店", "sunday-b", 8, [
        [0.4, 2.9, "阿姨替他拆开信：「那笔 UST，"],
        [2.9, 5.5, "是你妈留给你开店的钱。」"],
        [5.5, 8, "沈禾退了铺子，约妈妈一起回家。"]
      ])
    },
    suggestions: [
      {label:"母亲的回信",prompt:"他更害怕听到谁的声音？",labels:["听自己当年的话","请阿姨念母亲的信"]},
      {label:"还原原稿",prompt:"磁带和信封，沈禾先打开哪一个？",labels:["戴上耳机听录音","请阿姨拆开信封"]}
    ],
    comments: [{author:"许宁",role:"编剧",node:"choice",text:"听到自己的声音前，给沈禾留一秒安静。"}]
  }),
  {
    id: "ninth-window", title: "被截掉的半句话", genre: "币圈人物", perspective: "社群版主",
    seriesCover: "assets/s-posts.webp",
    synopsis: "孙宇晨向景甜致歉的消息刷屏后，币圈群里冒出两张说法相反的截图。版主孟宜只有一次全员置顶的机会。"
  },
  {
    id: "long-day-observatory", title: "消失的电费", genre: "加密货币",
    seriesCover: "assets/s-mine.webp",
    synopsis: "矿机已经停了，账单却没停。电工许望要查清，客户预付的电费去了哪儿。"
  },
  ...earlyReleases.map(({id,genre,plans})=>{
    const [title,,perspective,,synopsis,,art]=plans[0];
    return {id,title,genre,perspective,synopsis,seriesCover:"assets/"+art+".webp"};
  }),
  {
    id: "borrowed-wind", title: "披萨送到了，币呢？", genre: "比特币往事", perspective: "外送员",
    seriesCover: "assets/s-pizza.webp",
    synopsis: "2010 年，宋原替一位论坛网友送了两张披萨。顾客说币已经转了，垫付餐费的人却一直没回消息。"
  },
  {
    id: "paper-moon", title: "谁卖了我的画", genre: "数字藏品",
    seriesCover: "assets/s-nft.webp",
    synopsis: "一批头像卖光后，买家找上了灯铺。老师傅这才发现，有人把他的画做成了 NFT。"
  },
  {
    id: "dune-post-office", title: "少了一千美元", genre: "稳定币",
    seriesCover: "assets/s-peg.webp",
    synopsis: "一万枚稳定币到账，换成美元却少了一千。买卖双方争的是合同里的计价单位。"
  },
  {
    id: "silent-bronze-bell", title: "十年后，谁的币？", genre: "交易所", perspective: "电脑店老板",
    seriesCover: "assets/s-gox.webp",
    synopsis: "Mt.Gox 开始还币。老郑收到一笔 BTC，十年没联系的合伙人也发来一句话：「那年我也出过钱。」"
  },
  {
    id: "snow-beyond-the-hill", title: "蓝标快讯", genre: "比特币 ETF", perspective: "直播导播",
    seriesCover: "assets/s-etf.webp",
    synopsis: "美国证监会的认证账号说比特币 ETF 批了。导播陈霜的字幕条已经做好，官网却找不到文件。离直播还剩十秒。"
  },
  {
    id: "celsius-freeze", title: "取不出的房租", genre: "加密借贷", perspective: "租客",
    seriesCover: "assets/s-home.webp",
    synopsis: "交租前夜，陈禾发现账户里的数字还在，提现键却灰了。室友刚发来转账截图，问她能不能把两个人的房租一起付掉。"
  },
  {
    id: "quadriga-ledger", title: "钥匙还在吗", genre: "交易所", perspective: "遗产清点员",
    seriesCover: "assets/s-books.webp",
    synopsis: "平台创始人去世后，所有人都在找一把钥匙。清点员黎安接到的第一封邮件却来自一名客户，他在半年前就提不出币了。"
  },
  {
    id: "circle-weekend", title: "周一发薪", genre: "稳定币", perspective: "财务主管",
    seriesCover: "assets/s-wages.webp",
    synopsis: "周日傍晚，出纳递来两张付款单。一张按美元结算，一张按 USDC 结算。周一九点就是发薪时间，财务主管许洁还缺一份到账凭证。"
  },
  {
    id: "shapella-exit", title: "凌晨的到账单", genre: "以太坊", perspective: "节点运维员",
    seriesCover: "assets/s-trade.webp",
    synopsis: "升级当晚，机房收到第一笔提款。合伙人以为本金已经回来，唐芮却发现，打进钱包的只有零头。她要在交班前查清这笔钱从哪来。"
  },
  {
    id: "ico-notice", title: "收据上的名字", genre: "代币融资", perspective: "参与者家属",
    seriesCover: "assets/s-policy.webp",
    synopsis: "九月四日，母亲把一沓转账凭据交给夏萍。清退名单上有她们家的地址，收款人却是个陌生人。柜台还有十五分钟下班。"
  },
  {
    id: "norway-power", title: "峡湾的第二条线", genre: "加密挖矿", perspective: "电力工程师",
    seriesCover: "assets/s-mine.webp",
    synopsis: "峡湾边的工厂等了两年，终于排到扩容。工程师老段却收到两份接电图，一份标着冷库，另一份写着矿场。施工队明早就到。"
  },
  {
    id: "spring-repair-station", title: "最后一台矿机", genre: "以太坊", perspective: "机房工程师",
    seriesCover: "assets/s-merge.webp",
    synopsis: "以太坊合并在即，苏岚接到两个电话。一边要整批回收显卡，一边是等着第一笔渲染订单的老同事。"
  },
  {
    id: "ftx-verdict", title: ftxEpisodes[0].title, genre: "加密交易",
    seriesCover: ftxEpisodes[0].seriesCover, perspective: ftxEpisodes[0].perspective,
    synopsis: ftxEpisodes[0].teaser, assets: ftxEpisodes[0].clips, story: ftxEpisodes[0].story,
    suggestions: [{ label: "核对凭证", prompt: "先查哪份材料？", labels: ["找当年转账凭证","读司法部通报"] }],
    comments: []
  },
  ...openReleases.map(openReleaseFilm)
];

// 事实、出处、叙事封面与各剧组创作的剧情和海报分开保存。
const topics = {
  ...Object.fromEntries(openReleases.map(({id,topic})=>[id,{...topic,cover:"n-"+id+".webp"}])),
  ...Object.fromEntries(earlyReleases.map(({id,topic})=>[id,{...topic,cover:"n-"+id+".webp"}])),
  "shapella-exit": {
    title:"以太坊开放质押提款", brief:"Shapella 升级为验证者开启提款功能。",
    cover:"assets/s-validator.webp",
    rules:["以升级当晚的第一笔到账为起点。","区分部分提款和退出验证后全额提款。","用值班记录和钱包流水让观众找到答案。"],
    news:{publisher:"以太坊基金会",date:"2023-03-28",
      fact:"以太坊基金会宣布，主网计划于 2023 年 4 月 12 日进行 Shapella 升级，支持验证者部分或全额提取质押的 ETH。",
      url:"https://blog.ethereum.org/2023/03/28/shapella-mainnet-announcement"}
  },
  "ico-notice": {
    title:"七部门叫停 ICO", brief:"2017 年 9 月 4 日，七部门发布代币发行融资风险公告。",
    cover:"assets/n-policy.webp",
    rules:["跟随一个家庭核对当年的出资凭证。","把项目方的承诺和实际到账记录分开。","用清退名单中的一个细节引出选择。"],
    news:{publisher:"中国证监会 · 七部门公告",date:"2017-09-04",
      fact:"2017 年 9 月 4 日，中国人民银行等七部门发布公告，要求立即停止各类代币发行融资活动，已完成融资的组织和个人应安排清退。",
      url:"https://www.csrc.gov.cn/csrc/c100028/c1001463/content.shtml"}
  },
  "norway-power": {
    title:"挪威研究限制高耗能挖矿", brief:"挪威政府计划评估临时限制新建高耗能矿场的可行性。",
    cover:"assets/n-fund.webp",
    rules:["从两份用电申请切入，交代当地的电网容量。","区分现有机房和计划新建的矿场。","把故事放在政策研究阶段，保留不同选择。"],
    news:{publisher:"挪威政府",date:"2025-06-20",
      fact:"2025 年 6 月，挪威政府宣布将研究是否暂时禁止新建以高耗能加密货币挖矿为主的数据中心，以便将电力、电网容量和土地用于其他用途。",
      url:"https://www.regjeringen.no/no/aktuelt/utvinning-av-kryptovaluta/id3110205/"}
  },
  "celsius-freeze": {
    title: "Celsius 暂停提现", brief: "2022 年 6 月，借贷平台 Celsius 暂停提现和账户间转账。",
    cover: "assets/n-trade.webp",
    rules: ["从一笔急需用钱的支出讲起。","区分账户余额和能实际转出的金额。","用平台公告与个人记录还原时间线。"],
    news: {publisher:"美国联邦贸易委员会诉状",date:"2023-07-13",
      fact:"据美国联邦贸易委员会的诉状，Celsius 于 2022 年 6 月 12 日暂停提现和平台内转账。一个月后，Celsius 申请破产。",
      url:"https://www.ftc.gov/system/files/ftc_gov/pdf/2223137celsiusnetworkcomplaint.pdf#page=3"}
  },
  "quadriga-ledger": {
    title: "QuadrigaCX 停运之谜", brief: "创始人去世后，超过 7.6 万名客户未能取回资产。",
    cover: "assets/n-home.webp",
    rules: ["从客户提现记录追查资金去向。","区分平台内部账目和链上交易。","以监管调查报告为依据，标出推断与证据的边界。"],
    news: {publisher:"安大略省证券委员会调查报告",date:"2020-04-14",
      fact:"2019 年初，QuadrigaCX 宣布联合创始人去世，随后停运并申请债权人保护。安大略省证券委员会工作人员的调查发现，平台此前已长期存在挪用客户资产的问题。",
      url:"https://www.osc.ca/sites/default/files/2020-10/QuadrigaCX-A-Review-by-Staff-of-the-Ontario-Securities-Commission.pdf"}
  },
  "circle-weekend": {
    title: "Circle 在硅谷银行的 33 亿美元", brief: "银行关闭后，USDC 储备中的这笔存款何时能动用？",
    cover: "assets/n-bank.webp",
    rules: ["以银行停业到周一恢复营业的周末为时间线。","从依赖稳定币结算的团队视角出发。","分清存款可用、发起汇款和收款到账三个时点。"],
    news: {publisher:"Circle 公告",date:"2023-03-12",
      fact:"Circle 在 2023 年 3 月 12 日宣布，存放在硅谷银行的 33 亿美元约占 USDC 当时总储备的 8%，这笔存款将在次日银行开门后恢复可用。",
      url:"https://www.circle.com/pressroom/3-3-billion-of-usdc-reserve-risk-removed-dollar-de-peg-closes"}
  },
  "after-last-train": {
    title: "币安被盗约 63 亿美元", brief: "币安称，热钱包遭入侵，相关损失由平台承担。",
    cover: "assets/n-binance.webp",
    rules: ["复原平台披露的时间、金额和资金来源。","从报道核实、资金追踪或用户应对中选一个视角。","区分已冻结、已追回和平台预留的资金。"],
    news: { publisher: "币安官方公告", date: "2026-10-30",
      fact: "2026 年 10 月 29 日（UTC），币安热钱包遭入侵，约 63 亿美元的加密资产被盗。币安次日称，已预留超过 63.4 亿美元，将承担此次损失。",
      url: "https://www.binance.com/zh-CN/square/post/383334058068663" }
  },
  "fog-harbor": {
    title: "1011 币圈大暴跌", brief: "比特币急跌，加密合约在 24 小时内大规模爆仓。",
    cover: "assets/n-crash.webp",
    rules: ["从一条强平预警开始。","让观众看清谁开的仓、谁在承担风险。","交代消息有没有及时送到，区分合约爆仓金额和个人损失。"],
    news: { publisher: "21 世纪经济报道", date: "2025-10-11",
      fact: "2025 年 10 月 11 日，加密市场急跌。据《21 世纪经济报道》当日援引 CoinGlass 数据，过去 24 小时全网合约爆仓约 191 亿美元，涉及超过 164 万人。",
      url: "https://m.21jingji.com/article/20251011/herald/46c331e53e4be18217224d93d96e5324.html" }
  },
  "sunday-lost-and-found": {
    title: "LUNA 崩盘，UST 脱锚", brief: "曾锚定 1 美元的 UST 跌破锚定价，LUNA 随之暴跌。",
    cover: "assets/n-terra.webp",
    rules: ["从一笔被当成美元的 UST 讲起。","讲清持有人为什么相信它能维持一美元。","用实际能换回的钱揭示脱锚的影响。"],
    news: { publisher: "美国司法部", date: "2025-12-11",
      fact: "2022 年 5 月，Terra 的稳定币 UST 无法维持 1 美元的价格，UST 和 LUNA 双双暴跌。美国司法部称，投资者损失超过 400 亿美元。",
      url: "https://www.justice.gov/usao-sdny/pr/crypto-enabled-fraudster-sentenced-orchestrating-40-billion-fraud" }
  },
  "ninth-window": {
    title: "孙宇晨向景甜公开致歉", brief: "一篇长文引起争议，币圈和娱乐圈同时关注。",
    cover: "assets/n-posts.webp",
    rules: ["从币圈社群里的一次转发切入。","真人言论只取公开可核实的内容，不推演私人关系。","让观众决定如何处理断章取义的截图和更正。"],
    news: { publisher: "联合早报", date: "2026-08-29",
      fact: "2026 年 8 月 28 日，孙宇晨在社交平台发文向景甜致歉，并呼吁网友不要审判任何一方。此前，币安创始人赵长鹏也曾公开劝双方相互尊重。",
      url: "https://www.zaobao.com.sg/entertainment/story20260829-9594592" }
  },
  "long-day-observatory": {
    title: "多部门叫停新增挖矿项目", brief: "国家发改委等部门要求存量项目有序退出。",
    cover: "assets/n-mine.webp",
    rules: ["交代项目处于新建还是运营阶段。","从用电、设备或合同切入停机后的处置。","说清相关费用和设备由谁承担。"],
    news: { publisher: "国家发展改革委", date: "2021-09-24",
      fact: "2021 年 9 月，国家发改委等部门公布通知，严禁投资建设新的虚拟货币挖矿项目。已有项目须按照当地安排有序退出。",
      url: "https://www.ndrc.gov.cn/xwdt/tzgg/202109/t20210924_1297475_ext.html" }
  },
  "borrowed-wind": {
    title: "一万枚比特币换两张披萨", brief: "一张论坛求购帖，后来有了每年的比特币披萨日。",
    cover: "assets/n-pizza.webp",
    rules: ["把时间放在 2010 年，从论坛订单讲起。","拍清谁付了餐费，谁收到了比特币。","让角色按当时掌握的信息选择，不用今天的币价替他们决定。"],
    news: { publisher: "BitcoinTalk 原帖", date: "2010-05-22",
      fact: "2010 年 5 月 18 日，论坛用户 laszlo 发帖，愿意用 10,000 枚比特币换两张披萨。5 月 22 日，他回帖确认交易成功。",
      url: "https://bitcointalk.org/index.php?topic=137.0" }
  },
  "paper-moon": {
    title: "Frosties NFT 售罄后关站", brief: "美国检方指控项目方转走约 110 万美元。",
    cover: "assets/n-nft.webp",
    rules: ["从销售承诺和网站关闭讲起。","跟随买家、创作者或运营方查找交易记录。","区分检方指控、可核实的转账和创作推演。"],
    news: { publisher: "美国司法部", date: "2022-03-24",
      fact: "美国检方指控，2022 年 1 月，Frosties 的 NFT 售罄数小时后，两名发起人关闭网站，转走约 110 万美元的加密资产。这是当时的指控。",
      url: "https://www.justice.gov/usao-sdny/pr/two-defendants-charged-non-fungible-token-nft-fraud-and-money-laundering-scheme-0" }
  },
  "dune-post-office": {
    title: "USDC 一度跌破 0.90 美元", brief: "硅谷银行被接管时，Circle 有 33 亿美元储备金未能转出。",
    cover: "assets/n-peg.webp",
    rules: ["交代合同以美元还是稳定币计价。","用一笔支付展示币价偏离 1 美元的影响。","说明谁承担差额，剧情价格须与历史报价区分。"],
    news: { publisher: "美联储研究简报", date: "2024-02-23",
      fact: "2023 年 3 月，Circle 披露有 33 亿美元的 USDC 储备金没能在硅谷银行被接管前转出。通常锚定 1 美元的 USDC 在二级市场一度跌破 0.90 美元。",
      url: "https://www.federalreserve.gov/econres/notes/feds-notes/primary-and-secondary-markets-for-stablecoins-20240223.html" }
  },
  "silent-bronze-bell": {
    title: "Mt.Gox 开始向债权人还币", brief: "一批债权人通过指定交易所收到了 BTC 和 BCH。",
    cover: "assets/n-gox.webp",
    rules: ["从一位等待还币的债权人讲起。","把受托人公告和个人入账记录分开。","让一张旧凭证改变两个人分配还款的决定。"],
    news: { publisher: "Mt.Gox 受托人公告", date: "2024-07-05",
      fact: "2024 年 7 月 5 日，Mt.Gox 重整受托人公告，已通过部分指定交易所向部分债权人偿付比特币和比特币现金。其余款项将在符合条件后陆续偿付。",
      url: "https://www.mtgox.com/img/pdf/20240705_01_announcement_en.pdf" }
  },
  "snow-beyond-the-hill": {
    title: "比特币 ETF 假消息", brief: "美国证监会的官方账号发出了一条未经授权的消息。",
    cover: "assets/n-etf.webp",
    rules: ["把故事放在假帖出现到澄清之间。","呈现官方账号与正式文件的差别。","让观众决定是否抢发，并交代如何纠正误报。"],
    news: { publisher: "美国证监会", date: "2024-01-12",
      fact: "2024 年 1 月 9 日（美国东部时间），有人未经授权访问美国证监会的 X 账号，发帖声称现货比特币 ETF 已获批。美国证监会随后澄清，这条消息并非该机构发布。",
      url: "https://www.sec.gov/newsroom/speeches-statements/gensler-x-account" }
  },
  "spring-repair-station": {
    title: "以太坊合并，矿工退场", brief: "以太坊主网从工作量证明转向权益证明。",
    cover: "assets/n-merge.webp",
    rules: ["跟随最后一个夜班，记录合并前后的机房。","说清主网共识机制怎样改变。","让矿工决定闲置显卡的去向，交代下一份工作从哪里来。"],
    news: { publisher: "ethereum.org", date: "2026-11-30",
      fact: "2022 年 9 月 15 日，以太坊主网与信标链完成合并。主网不再依靠矿工算力出块，改由质押 ETH 的验证者维护网络。",
      url: "https://ethereum.org/roadmap/merge/" }
  },
  "ftx-verdict": {
    title: "FTX 创始人被判 25 年", brief: "美国司法部通报，FTX 创始人挪用了数十亿美元客户资金。",
    cover: "assets/n-ftx.webp",
    rules: ["以客户资金去向或案件判决为起点。","可从客户、记者或法务会计的视角核实一条线索。","将判决内容和剧中客户的个别经历分开。"],
    news: { publisher: "美国司法部", date: "2024-03-28",
      fact: "美国司法部通报，FTX 创始人萨姆·班克曼-弗里德挪用了客户存放在交易所的数十亿美元。2024 年 3 月 28 日，他在美国被判处 25 年监禁。",
      url: "https://www.justice.gov/archives/opa/pr/samuel-bankman-fried-sentenced-25-years-his-orchestration-multiple-fraudulent-schemes" }
  }
};
const films = seriesCatalog.map(({title:seriesTitle, ...film}) => ({
  ...film, seriesTitle, teaser:film.synopsis, topic:topics[film.id], title:topics[film.id].title, cover:topics[film.id].cover
}));

const studioOutlines = {
  ...Object.fromEntries(earlyReleases.map(({id,outline})=>[id,outline])),
  "shapella-exit": {
    opening:"交班前",choice:"一笔小额入账",prompt:"唐芮先核对哪份记录？",
    paths:[["查验证者状态","仍在值班","验证者仍在运行。合伙人收回那条本金已到账的群消息。"],
      ["核对提款明细","两张回单","唐芮把部分提款单独记账，在本金那一栏留了空白。"]]
  },
  "ico-notice": {
    opening:"母亲的信封",choice:"柜台即将关闭",prompt:"夏萍先问谁？",
    paths:[["请柜员复核","最后一联","复印件上被遮住的附言，指向当时一起出资的邻居。"],
      ["给母亲打电话","同一个地址","母亲记起一张代收协议，夏萍在信封夹层里找到了另一份签名。"]]
  },
  "norway-power": {
    opening:"两张接电图",choice:"开工前一晚",prompt:"老段拿哪份资料去开会？",
    paths:[["带上负荷记录","冬天的缺口","老段把供暖高峰标在图上。施工队改去复测旧线路。"],
      ["带上原始申请","第二条线","两份申请共用了一个旧编号，双方约定重新提交各自的接电图。"]]
  },
  "celsius-freeze": {
    opening:"交租前夜", choice:"零点前的电话", prompt:"只剩十分钟，陈禾先打给谁？",
    paths:[["和房东商量","分开的收据","房东先收下室友那一份。陈禾在第二张收据上签下了补交日期。"],
      ["告诉室友实情","一张旧回单","室友翻出上月多付的押金回单。两个人一起去找房东核账。"]]
  },
  "quadriga-ledger": {
    opening:"空着的保管箱", choice:"两份记录", prompt:"黎安先核对哪条线索？",
    paths:[["翻看半年前的邮件","早到的求助","最早一封求助信的日期，比传闻中的钥匙丢失早了六个月。"],
      ["对照平台账单","缺失的回执","平台账上写着转出，收件人却始终没收到那笔转账的回执。"]]
  },
  "circle-weekend": {
    opening:"两张付款单", choice:"周一八点半", prompt:"财务主管先核实什么？",
    paths:[["先查银行回单","九点的余额","银行刚刚受理付款。许洁把受理时间写在白板上，等到账后再一一确认。"],
      ["联系收款人","跨时区的周一","收款地的银行尚未开门，许洁把工资表按收款地重新排了一遍。"]]
  },
  "ninth-window": {
    opening: "一夜刷屏", choice: "两张截图", prompt: "孟宜把哪条消息置顶？",
    paths: [["找原帖再发","还原上下文","孟宜把公开原文和时间贴在群顶。两张图里相反的结论，都来自转帖人的批注。"],
      ["先转热图","迟到的更正","孟宜发出更正时，第一张图已经传到别的群。她带着原帖逐个联系管理员。"]]
  },
  "long-day-observatory": {
    opening: "矿场断电", choice: "两张电费单", prompt: "先核对电表还是查预付款？",
    paths: [["核对电表","空转的账单","矿机早停了，账单却还在跑。许望拿着读数找回了多扣的费用。"],
      ["追查预付款","钱没交到电站","公司拿预付款补了旧债，客户排队登记退款。"]]
  },
  "borrowed-wind": {
    opening: "两张大披萨", choice: "门口等回音", prompt: "收件人给宋原看了一串转账记录，他先找谁？",
    paths: [["给垫钱的人打电话","到账了","对方刚打开电脑就看到了到账记录。宋原回店时，论坛里多了一张披萨照片。"],
      ["回店查收银单","多付的一份钱","餐费早已结清。宋原赶在关门前把误收的现金送了回去。"]]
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
    opening: "还币通知", choice: "抽屉里的硬盘", prompt: "老郑先查哪笔账？",
    paths: [["读旧硬盘","合伙人的那一半","当年的对账单上，两人各出了一半。老郑拿着入账记录去敲合伙人的门。"],
      ["找散伙协议","早已结清","协议后面钉着一张签收条。合伙人当年收过折价款，两人决定先把旧账核完。"]]
  },
  "snow-beyond-the-hill": {
    opening: "认证账号发帖", choice: "推流前十秒", prompt: "这条「获批」快讯现在上屏吗？",
    paths: [["等正式文件","空白十秒","主播临时改播行情。账号被盗的澄清传来，陈霜删掉了那条没上屏的快讯。"],
      ["照帖子上屏","撤不回的截屏","澄清打断了直播。陈霜撤下字幕、补发更正，但旧画面还在群里转。"]]
  },
  "spring-repair-station": {
    opening: "最后一个夜班", choice: "风扇停了", prompt: "合并完成，机架上的显卡怎么办？",
    paths: [["卖掉整批显卡","空机架","回收车开走了。苏岚结清最后一笔电费，工友们在空机架前拍了张合照。"],
      ["改装成渲染机","第一帧","天亮，旧风扇重新转了起来。这回屏幕上慢慢显出了一片海。"]]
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
    ...film, preproduction: true, story, assets: {sample:{...trainAssets.opening,title:"演示素材 · 突发快讯"}}, comments: [],
    suggestions: [{ label: "突出结局线索", prompt: `${choice}，你会选择哪条路？`, labels: paths.map(([label]) => label) }]
  };
}

const tokenSupply = 1_000_000_000;
const demoEthInUsd = 2_500;

// Fictional 24-hour market-cap samples in millions of USD, in chronological order.
const demoMarkets = {
  ...Object.fromEntries(openReleases.map(({id,symbol,opening,daily,caps})=>[id,{
    symbol,opening,balance:0,editMinimum:500_000,
    caps:Object.assign([...caps],{daily:[...daily,caps[0]]})
  }])),
  ...Object.fromEntries(earlyReleases.map(({id,symbol})=>[id,{symbol,balance:0,editMinimum:500_000}])),
  "shapella-exit": {symbol:"SHIFT",balance:0,editMinimum:500_000},
  "ico-notice": {symbol:"SLIP",balance:0,editMinimum:500_000},
  "norway-power": {symbol:"GRID",balance:0,editMinimum:500_000},
  "celsius-freeze": {symbol:"RENT",balance:0,editMinimum:500_000},
  "quadriga-ledger": {symbol:"KEY",balance:0,editMinimum:500_000},
  "circle-weekend": {symbol:"WEEK",balance:0,editMinimum:500_000},
  "ftx-verdict": {symbol:"TRIAL",balance:0,editMinimum:500_000,caps:[4.85,4.66,4.78,4.52,4.36,4.44,4.82,4.64,4.32,4.42,4.19,4.28]},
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
  const canEdit = connected && (early ? saleFor(film)?.approved && earlyPhase(film) && crewActor==="self" : balance >= editMinimum);
  return { symbol, balance: connected ? balance : null, editMinimum, canEdit: !!canEdit, early, stage:saleStage(film) };
}
