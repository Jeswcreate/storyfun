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

const ftxSession = new URLSearchParams(location.search).get("demo")==="ftx";
const ftxPrefix = "storyfun-ftx-demo:";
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
    id: "fog-harbor", title: "迟到的货轮", genre: "航运",
    seriesCover: "assets/s-harbor.webp",
    synopsis: "货轮晚到十天，冷库只剩一个空位。进口商唐澜要先抢仓位，还是先保住订单？",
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
    seriesCover: "assets/s-policy.webp",
    synopsis: "妈妈急着取钱，沈禾却找到一份十年保单。谁当初把这笔钱说成了一年期存款？",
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
    seriesCover: "assets/s-home.webp",
    synopsis: "交房当天，孟宜碰上两名陌生人。三人手里的合同都写着同一个门牌号。"
  },
  {
    id: "long-day-observatory", title: "消失的电费", genre: "加密货币",
    seriesCover: "assets/s-mine.webp",
    synopsis: "矿机已经停了，账单却没停。电工许望要查清，客户预付的电费去了哪儿。"
  },
  {
    id: "borrowed-wind", title: "跑一趟亏三百", genre: "大宗商品",
    seriesCover: "assets/s-oil.webp",
    synopsis: "合同签了固定运费，油价却涨了。货车司机宋原算了一遍，跑完这趟还要倒贴三百元。"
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
    id: "silent-bronze-bell", title: "最后一箱银子", genre: "古装",
    seriesCover: "assets/s-bank.webp",
    synopsis: "把银行挤兑搬进古代钱庄。门前排起长队，掌柜的亲戚却来敲后门。"
  },
  {
    id: "snow-beyond-the-hill", title: "爸的养老钱", genre: "基金",
    seriesCover: "assets/s-fund.webp",
    synopsis: "父亲的十万元只剩七万，家里急着用钱。陈霜从一本旧食谱里翻出了基金账单。"
  },
  {
    id: "spring-repair-station", title: "停机倒计时", genre: "股票",
    seriesCover: "assets/s-trade.webp",
    synopsis: "卖单飞快地冒出来。值班工程师苏岚要在系统自己纠错前，决定是否停机。"
  },
  {
    id: "ftx-verdict", title: ftxEpisodes[0].title, genre: "加密交易",
    seriesCover: ftxEpisodes[0].seriesCover, perspective: ftxEpisodes[0].perspective,
    synopsis: ftxEpisodes[0].teaser, assets: ftxEpisodes[0].clips, story: ftxEpisodes[0].story,
    suggestions: [{ label: "核对凭证", prompt: "先查哪份材料？", labels: ["找当年转账凭证","读司法部通报"] }],
    comments: []
  }
];

// 事实、出处、叙事封面与各剧组创作的剧情和海报分开保存。
const topics = {
  "after-last-train": {
    title: "币安被盗约 63 亿美元", brief: "币安称，热钱包遭入侵，相关损失由平台承担。",
    cover: "assets/n-binance.webp",
    rules: ["复原平台披露的时间、金额和资金来源。","从报道核实、资金追踪或用户应对中选一个视角。","区分已冻结、已追回和平台预留的资金。"],
    news: { publisher: "币安官方公告", date: "2026-10-30",
      fact: "2026 年 10 月 29 日（UTC），币安热钱包遭入侵，约 63 亿美元的加密资产被盗。币安次日称，已预留超过 63.4 亿美元，将承担此次损失。",
      url: "https://www.binance.com/zh-CN/square/post/383334058068663" }
  },
  "fog-harbor": {
    title: "红海危机致货轮绕行", brief: "绕行好望角让交货时间平均延长至少 10 天。",
    cover: "assets/n-harbor.webp",
    rules: ["交代原航线和改道原因。","呈现货主、承运人或买家如何应对延误。","说明货物去向和额外费用由谁承担。"],
    news: { publisher: "国际货币基金组织", date: "2024-03-07",
      fact: "国际货币基金组织估算，2024 年前两个月，苏伊士运河贸易量同比下降约一半。许多船只绕行好望角，交货时间平均延长至少 10 天。",
      url: "https://www.imf.org/en/Blogs/Articles/2024/03/07/Red-Sea-Attacks-Disrupt-Global-Trade" }
  },
  "sunday-lost-and-found": {
    title: "银行存款变成保险", brief: "保监会通报银行网点误导销售保险的案例。",
    cover: "assets/n-policy.webp",
    rules: ["还原储户听到的承诺。","对比推销说法与合同条款。","交代储户核实了什么，纠纷如何处理。"],
    news: { publisher: "人民日报", date: "2017-04-17",
      fact: "2017 年，保监会通报 5 起典型案例。河南一家银行网点把保险当作存款推销，部分储户想取钱时才得知保单还没到期。",
      url: "https://finance.people.com.cn/n1/2017/0417/c1004-29214061.html" }
  },
  "ninth-window": {
    title: "海南一房多卖案损失上亿元", brief: "海南澄迈同一套房被重复出售。",
    cover: "assets/n-home.webp",
    rules: ["跟随一位买家发现房源重复出售。","从购房合同、登记记录或付款凭证追查。","交代购房款去向，未核实的部分留待调查。"],
    news: { publisher: "检察日报", date: "2016-06-28",
      fact: "据《检察日报》报道，海南澄迈一名房管局负责人怠于履职，导致开发商将同一房源多次出售，造成上亿元经济损失。",
      url: "https://www.spp.gov.cn/zdgz/201606/t20160628_120958.shtml" }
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
    title: "2022 年 3 月国内油价上调", brief: "2022 年 3 月，汽油每吨上调 750 元，柴油上调 720 元。",
    cover: "assets/n-oil.webp",
    rules: ["把调价放进一张具体的运输订单里。","展现油价变化如何影响一趟运输。","说清油费变化和运费最后由谁承担。"],
    news: { publisher: "国家发展改革委", date: "2022-03-17",
      fact: "2022 年 3 月 17 日 24 时起，国内汽油、柴油价格每吨分别上调 750 元和 720 元。国家发改委表示，此次调整依据近期国际市场油价变化。",
      url: "https://www.ndrc.gov.cn/xwdt/xwfb/202203/t20220317_1319438.html" }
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
    title: "硅谷银行遭遇约 400 亿美元挤兑", brief: "2023 年 3 月，储户集中提款，硅谷银行随后被接管。",
    cover: "assets/n-bank.webp",
    rules: ["交代集中提款前的资金状况。","表现可用现金有限时各方的选择。","区分已付金额和未完成的提款，可用历史故事类比。"],
    news: { publisher: "美联储监察长办公室", date: "2023-09-25",
      fact: "2023 年 3 月，硅谷银行遭遇约 400 亿美元的集中提款。按美联储监察长办公室的复盘，另有约 1,000 亿美元的提款请求未能满足。银行随后被接管。",
      url: "https://oig.federalreserve.gov/reports/board-material-loss-review-silicon-valley-bank-sep2023.htm" }
  },
  "snow-beyond-the-hill": {
    title: "挪威养老基金年亏 14.1%", brief: "2022 年股票和债券投资均出现亏损。",
    cover: "assets/n-fund.webp",
    rules: ["说明讨论的是哪类基金和哪一年的回报。","可用家庭账本类比投资亏损对支出的影响。","国家基金表现和剧中个人投资结果须分开交代。"],
    news: { publisher: "挪威央行投资管理局", date: "2023-01-31",
      fact: "挪威央行投资管理局公布，挪威政府全球养老基金 2022 年回报率为 −14.1%，亏损约 1.64 万亿挪威克朗。股票和固定收益投资均出现亏损。",
      url: "https://www.nbim.no/en/news-and-insights/the-press/press-releases/2023/negative-returns-in-a-challenging-year" }
  },
  "spring-repair-station": {
    title: "骑士资本交易故障损失超 4.6 亿美元", brief: "系统试图处理 212 笔客户订单，却发出了逾 400 万笔订单。",
    cover: "assets/n-trade.webp",
    rules: ["从异常订单出现讲起。","表现操作员在停机与继续排查间的判断。","说清损失如何扩大，区分真实事故与假设结果。"],
    news: { publisher: "美国证监会", date: "2013-10-16",
      fact: "美国证监会披露，2012 年 8 月 1 日，骑士资本的系统在执行 212 笔客户订单时发出了超过 400 万笔订单。公司最终损失超过 4.6 亿美元。",
      url: "https://www.sec.gov/newsroom/press-releases/2013-222" }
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
    ...film, preproduction: true, story, assets: {sample:{...trainAssets.opening,title:"演示素材 · 突发快讯"}}, comments: [],
    suggestions: [{ label: "突出结局线索", prompt: `${choice}，你会选择哪条路？`, labels: paths.map(([label]) => label) }]
  };
}

const tokenSupply = 1_000_000_000;
const demoEthInUsd = 2_500;

// Fictional 24-hour market-cap samples in millions of USD, in chronological order.
const demoMarkets = {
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
  const canEdit = connected && (early ? saleFor(film)?.approved && saleFor(film).status === "presale" : balance >= editMinimum);
  return { symbol, balance: connected ? balance : null, editMinimum, canEdit: !!canEdit, early, stage:saleStage(film) };
}
