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
    title: "零点来电", file: "assets/opening.mp4", poster: "assets/message.jpg", duration: 12,
    captions: [
      [0.5, 3.8, "00:00，末班车早已离站。"],
      [3.8, 6, "手机响了。来电显示是失踪三年的弟弟。"],
      [6.1, 9.1, "「姐，车门只开这一次。」"],
      [9.1, 12, "一列没有编号的地铁停在她面前。"]
    ]
  },
  train: {
    title: "下一站，三年前", file: "assets/ending-a.mp4", poster: "assets/train.jpg", duration: 10,
    captions: [
      [0.4, 3.4, "林澄上了车。报站声念出了三年前的日期。"],
      [3.4, 6.5, "车窗里，弟弟的倒影朝她伸出手。"],
      [6.5, 10, "这一次，她赶在车门关闭前握住了他。"]
    ]
  },
  office: {
    title: "第一班清晨", file: "assets/ending-b.mp4", poster: "assets/office.jpg", duration: 10,
    captions: [
      [0.4, 3.4, "林澄走进值班室，从抽屉里找到一台录音机。"],
      [3.4, 6.5, "三年前，弟弟在这里留下了同一句话。"],
      [6.5, 10, "她把磁带翻到 B 面。那是一段她从未听过的告别。"]
    ]
  },
  doors: sampleClip("关门倒计时", "choice-doors", 6, [
    [0.2, 2.3, "车门开着，站台上却没有一个人。"],
    [2.3, 6, "车窗里闪过一个人影。关门提示音响了。"]
  ]),
  call: sampleClip("未挂断的来电", "choice-call", 6, [
    [0.2, 2.5, "电话还没挂断。"],
    [2.5, 6, "值班室和车厢里，同时响起了弟弟的声音。"]
  ]),
  reflection: sampleClip("窗中幻影", "choice-reflection", 6, [
    [0.2, 2.3, "一瞬间，她看见自己坐在车里。"],
    [2.3, 6, "林澄眨了眨眼。她还站在车门外。"]
  ]),
  light: sampleClip("值班室的灯", "choice-light", 6, [
    [0.2, 2.8, "站台另一头，值班室的灯突然亮了。"],
    [2.8, 6, "电话那头只剩下列车关门的提示音。"]
  ]),
  carriage: sampleClip("车窗里的倒影", "train-carriage-choice", 7, [
    [0.4, 3.3, "林澄踏进车厢。门在身后合上，列车却没有报站。"],
    [3.3, 7, "车窗里的倒影向她伸出手。车头也亮起了一盏灯。"]
  ]),
  platformCall: sampleClip("值班室门前", "train-platform-choice", 7, [
    [0.4, 3.3, "林澄退后一步，目送列车消失在隧道里。"],
    [3.3, 7, "值班室还亮着灯。手机上，刚才那个号码依然可以拨通。"]
  ]),
  logbook: sampleClip("停运名单", "train-ending-c", 8, [
    [0.4, 3.1, "驾驶室里空无一人。桌上摊着三年前的运行日志。"],
    [3.1, 5.5, "最后一行写着：车门关闭前，有一名乘客未下车。"],
    [5.5, 8, "林澄看清了乘客的姓名。那是她自己的名字。"]
  ]),
  callback: sampleClip("天亮前的回电", "train-ending-d", 8, [
    [0.4, 3.2, "林澄拨回那个号码。铃声从出站楼梯上传来。"],
    [3.2, 5.6, "她跑上去。晨光里，弟弟终于接起了电话。"],
    [5.6, 8, "「姐，我在出口。你还记得回家的路吗？」"]
  ])
};

const trainStory = {
  opening: { title: "零点来电", asset: "opening" },
  choice: {
    title: "候车台上的选择",
    prompt: "车门即将关闭。林澄要怎么做？",
    options: [
      { label: "上车，去找弟弟", target: "train-choice" },
      { label: "留在站台，去值班室", target: "office-choice" }
    ]
  },
  "train-choice": {
    title: "车窗里的倒影", asset: "carriage",
    prompt: "倒影伸出了手，车头也亮起了灯。林澄要怎么做？",
    options: [
      { label: "握住倒影伸出的手", target: "a" },
      { label: "去驾驶室查列车日志", target: "c" }
    ]
  },
  "office-choice": {
    title: "值班室门前", asset: "platformCall",
    prompt: "值班室还亮着灯。林澄要进门，还是先回拨电话？",
    options: [
      { label: "进值班室找录音", target: "b" },
      { label: "拨回刚才的号码", target: "d" }
    ]
  },
  a: { title: "下一站，三年前", asset: "train", summary: "列车驶回三年前。林澄在车窗倒影里重新见到了弟弟。" },
  b: { title: "第一班清晨", asset: "office", summary: "林澄在值班室找到一卷磁带，终于听到了弟弟留下的告别。" },
  c: { title: "停运名单", asset: "logbook", summary: "林澄在驾驶室翻到三年前的日志。那晚没能下车的乘客，登记的是她自己的名字。" },
  d: { title: "天亮前的回电", asset: "callback", summary: "电话铃声从出站口传来。天亮之前，林澄听见弟弟在楼梯上叫她。" }
};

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
    id: "after-last-train",
    title: "末班之后",
    genre: "都市悬疑",
    cover: "assets/platform.jpg",
    synopsis: "末班地铁停运后，林澄收到了一条语音。发信人是三年前失踪的弟弟。她抬起头，一列没有编号的地铁正驶进站台。",
    teaser: "一条来自失踪者的语音，把林澄引向一列没有编号的地铁。",
    assets: trainAssets,
    story: trainStory,
    suggestions: [
      { label: "直接动作", prompt: "车门只开这一次。林澄要追进去吗？", labels: ["追上列车，寻找弟弟", "前往值班室，查清来电"] },
      { label: "强调线索", prompt: "来电来自车厢，值班室却亮着灯。该去哪儿？", labels: ["跟着声音上车", "去亮灯的值班室"] }
    ],
    comments: [
      { author: "许宁", role: "编剧", node: "choice", text: "两个选项都用动作开头，让观众一眼看懂林澄要做什么。" },
      { author: "陈遇", role: "视频制作", node: "opening", text: "列车出现前先切到手机，给那条语音留一点时间。" }
    ]
  },
  sampleFilm({
    id: "fog-harbor",
    title: "雾港信号",
    genre: "海港谜案",
    cover: "assets/harbor-cover.jpg",
    synopsis: "凌晨三点，值守员唐澜接到一通来自停用灯塔的求救呼叫。她抬头看向窗外，雾里刚好亮起一盏红灯。",
    teaser: "停用多年的灯塔忽然发出一段求救信号。",
    choiceTitle: "雾里的红灯",
    prompt: "红灯正在移动。唐澜先做什么？",
    options: ["带搜救艇驶向红灯", "留在塔台核对录音"],
    endings: [
      "唐澜在礁石边救起一名落水者。他说，刚才灯塔里有人替他呼救。",
      "唐澜听出录音里的声音属于失踪的父亲。天亮后，有人送来一只装着灯塔钥匙的漂流瓶。"
    ],
    assets: {
      opening: sampleClip("停用频段", "harbor-opening", 10, [
        [0.4, 3.1, "凌晨三点，雾港塔台收到一通求救。"],
        [3.1, 6, "发信地址是那座停用多年的灯塔。"],
        [6, 10, "唐澜拉开窗帘。雾里，一盏红灯忽明忽暗。"]
      ]),
      a: sampleClip("礁石边的人", "harbor-a", 9, [
        [0.4, 3.2, "唐澜跟着红灯，把搜救艇开到礁石边。"],
        [3.2, 5.9, "落水者抓住绳索，爬上甲板。"],
        [5.9, 9, "「灯塔里那个人呢？」他回头望着雾里。"]
      ]),
      b: sampleClip("寄回来的钥匙", "harbor-b", 8, [
        [0.4, 2.9, "唐澜反复听录音，认出失踪父亲的声音。"],
        [2.9, 5.4, "天亮后，一只漂流瓶被送到塔台。"],
        [5.4, 8, "瓶里是一把钥匙。父亲曾带她用它打开灯塔。"]
      ])
    },
    suggestions: [
      { label: "强调行动", prompt: "红灯快消失了。唐澜要追出去吗？", labels: ["马上出艇追灯", "留守核对求救录音"] },
      { label: "突出谜面", prompt: "求救来自岸上，红灯却在海里。你相信哪条线索？", labels: ["跟着红灯出海", "追查灯塔录音"] }
    ],
    comments: [
      { author: "许宁", role: "编剧", node: "choice", text: "出海和留守都要给观众足够理由，可以让红灯只闪两次。" }
    ]
  }),
  sampleFilm({
    id: "sunday-lost-and-found",
    title: "周日寄存处",
    genre: "温情故事",
    cover: "assets/sunday-cover.jpg",
    synopsis: "旧车站的寄存处只在周日开门。沈禾来取一把遗失的伞，却收到一份多年前写给自己的录音和一封退回的信。",
    teaser: "一盒写着自己名字的磁带，一封从未送达的信。",
    choiceTitle: "柜台前的两件失物",
    prompt: "寄存处就要关门了。沈禾想先做什么？",
    options: ["坐下来，听完磁带", "先把退回的信交给柜员"],
    endings: [
      "磁带里，母亲把他十岁离家时的抱怨录了两遍，第二遍说她也会怕。沈禾留在候车厅，把那句话又听了一次。",
      "柜员读完信，才知道当年没来道别的老朋友也等了她一整晚。两人约好下个周日重新写一封回信。"
    ],
    assets: {
      opening: sampleClip("那把没找到的伞", "sunday-opening", 11, [
        [0.4, 3.5, "周日傍晚，沈禾回旧车站找伞。"],
        [3.5, 7, "柜员推来一盒磁带和一封退回的信。"],
        [7, 11, "「伞还没找到。这两样东西等了你很久。」"]
      ]),
      a: sampleClip("把这句再听一遍", "sunday-a", 9, [
        [0.4, 3.2, "沈禾坐上长椅，按下播放键。"],
        [3.2, 6.1, "母亲年轻时的声音响起来。"],
        [6.1, 9, "「你怕一个人坐车吗？其实我第一次也怕。」"]
      ]),
      b: sampleClip("下个周日见", "sunday-b", 8, [
        [0.4, 2.9, "沈禾把退回的信交给柜员。"],
        [2.9, 5.5, "她读着读着笑了起来。「原来她也等到天亮。」"],
        [5.5, 8, "门要关了，她从柜台下面取出一张新的信纸。"]
      ])
    },
    suggestions: [
      { label: "强调时间", prompt: "还来得及做一件事。沈禾要先听录音，还是把信递出去？", labels: ["戴上耳机，听录音", "把信递给柜员"] },
      { label: "突出情感", prompt: "沈禾打开手心，里面有一盒磁带和一封旧信。先打开哪一个？", labels: ["听过去的声音", "让收信的人先读信"] }
    ],
    comments: [
      { author: "陈遇", role: "视频制作", node: "opening", text: "在柜员的手推过磁带时切近景，先保留一秒安静。" }
    ]
  }),
  {
    id: "ninth-window",
    title: "第九扇窗",
    genre: "都市悬疑",
    cover: "assets/cover-ninth-window.jpg",
    teaser: "一栋停电的旧公寓里，第九扇窗每天准时亮起。",
    synopsis: "搬回旧公寓的第一晚，孟宜发现楼里整排窗户都熄了灯，唯有第九扇窗亮着。她去问楼管，才知道那间屋子已经封了十一年。"
  },
  {
    id: "long-day-observatory",
    title: "长昼观测站",
    genre: "近未来科幻",
    cover: "assets/cover-long-day.jpg",
    teaser: "极昼结束前，观测员收到一条署名为自己的未来日志。",
    synopsis: "极地观测员许望独自留守太阳阵列。撤站前的最后一个晴天，记录仪打出一条明天的日志，署名是他本人，内容只有一句话：把最后一面镜子留在原位。"
  },
  {
    id: "borrowed-wind",
    title: "借风的人",
    genre: "公路故事",
    cover: "assets/cover-borrowed-wind.jpg",
    teaser: "一辆旧面包车、一条红围巾，以及一处找不到的下车地点。",
    synopsis: "宋原答应替邻居把一条红围巾送到草原上的最后一站。开了半天，他遇见一个也在找这处车站的人，两人手上的旧地图却指向不同的岔路。"
  },
  {
    id: "paper-moon",
    title: "纸月亮",
    genre: "温情奇幻",
    cover: "assets/cover-paper-moon.jpg",
    teaser: "纸灯匠每晚往屋顶挂一弯月亮，为在外的女儿照路。",
    synopsis: "老灯匠在瓦屋顶挂了盏纸月亮，答应等女儿回家才摘下。镇里停电那晚，他发现河对岸也有人点起了一盏一模一样的月亮。"
  },
  {
    id: "dune-post-office",
    title: "沙海邮局",
    genre: "荒漠冒险",
    cover: "assets/cover-dune-post.jpg",
    teaser: "一封盖了今天邮戳的信，来自早已被沙丘掩埋的邮局。",
    synopsis: "实习邮差阿禾在例行投递中收到一封返件。信上的邮局二十年前就被撤销了，但邮戳清楚地写着今天，回信地址指向一条即将被风沙掩埋的旧路。"
  },
  {
    id: "silent-bronze-bell",
    title: "铜铃未响",
    genre: "年代谜案",
    cover: "assets/cover-bronze-bell.jpg",
    teaser: "客栈约好响铃才开门，可在第一声铃响前，已经有人进来了。",
    synopsis: "天刚亮，守夜人发现客栈的门闩从里面打开了。照例开门的铜铃却没有响，三名住客都说自己一整夜没出过房间。"
  },
  {
    id: "snow-beyond-the-hill",
    title: "山那边还在下雪",
    genre: "家庭故事",
    cover: "assets/cover-snow-beyond.jpg",
    teaser: "一场大雪封住下山路，父女俩终于坐下来吃了一顿饭。",
    synopsis: "多年未归的陈霜回到山村，准备接父亲下山过冬。回程遇上封路，两人只好在老屋里做晚饭。父亲拿出母亲留下的食谱，问她还记不记得最后一页的那道菜。"
  },
  {
    id: "spring-repair-station",
    title: "春日维修站",
    genre: "轻科幻",
    cover: "assets/cover-spring-repair.jpg",
    teaser: "一台只会修理工具的机器人，偷偷学起了怎么种花。",
    synopsis: "温室修理工苏岚发现，报废清单上的最后一台机器人在每天闭馆后给同一粒种子浇水。收运车即将到站，而花盆里刚冒出一株嫩芽。"
  }
];

// The audience still sees each cover until the crew elects a playable version.
// 发行、持仓以命题 ID 为单位。沿用原有 ID 和剧集序号，保留本地观看及创作记录。
const topics = {
  "after-last-train": {
    title: "失踪者的讯号",
    brief: "末班车已经驶离，一条来自失踪者的消息却刚刚抵达。天亮前，你会跟着它走多远？",
    rules: [
      "从停运后的车站开始。让观众听见、看见或摸到一条只有主角认得的讯号。",
      "给出两条都值得追的线索。追查其中一条，就有可能错过另一条。",
      "在天亮前让开场的讯号再次出现。不同选择要改变观众对发信人的判断。"
    ]
  },
  "fog-harbor": {
    title: "无人应答的求救",
    brief: "浓雾切断了海岸的联系。一座早已停用的设施突然呼救，值守的人该相信仪器还是自己的眼睛？",
    rules: [
      "让求救信号来自一处按理说不该有人的地方。",
      "安排一次声与光的矛盾，让观众决定先核实哪个信号。",
      "雾散时，交代哪一个决定改变了救援的方向。"
    ]
  },
  "sunday-lost-and-found": {
    title: "寄给未来的自己",
    brief: "一件遗失多年的物品，带回了一段主人不记得说过的话。过去的自己想让今天的你做什么？",
    rules: [
      "从一次认领失物开始，给物件留下可辨认的私人印记。",
      "让一段声音和一份手写记录指向两种选择。",
      "用一次交还或保留的动作，回应当年的约定。"
    ]
  },
  "ninth-window": {
    title: "空屋亮灯时",
    brief: "一间封存多年的空屋每夜亮灯。邻居们都看见了，为什么没有人愿意去敲门？",
    rules: [
      "从一幢居民楼的日常切入，用一处反常的灯光打破规律。",
      "让观众选择亲自查证或询问知情人，两条路各有盲点。",
      "回到同一扇窗前，用一处画面变化解释主角与这栋楼的关系。"
    ]
  },
  "long-day-observatory": {
    title: "明日指令",
    brief: "撤离在即，留守者收到一条自己明天才会发出的指令。它与眼前的任务正好相反。",
    rules: [
      "用一件能记录时间的设备，让主角确认指令出自自己。",
      "安排一个无法撤销的操作，让观众决定听从哪一天的自己。",
      "同一条指令在不同结局里，要有不同的来由。"
    ]
  },
  "borrowed-wind": {
    title: "地图之外的终点",
    brief: "两名陌生人要去同一个地方，手里的地图却指向相反的方向。",
    rules: [
      "让两人在途中相遇，其中一人替别人带着一件东西。",
      "把分歧放在一个真实的岔路口，给两张地图各留一条可信的依据。",
      "走到终点时，用那件随身物品揭开旅程的真正目的。"
    ]
  },
  "paper-moon": {
    title: "隔岸的回音",
    brief: "全城停电的夜里，河对岸有人用一盏灯，回应了一个多年前的约定。",
    rules: [
      "设计一套只有两个人懂的灯语，让观众有机会先猜出它的意思。",
      "在渡河相见与留在原地回应之间，让观众作出选择。",
      "最后一个镜头只用光影，交代约定是否兑现。"
    ]
  },
  "dune-post-office": {
    title: "不存在的寄件地",
    brief: "一封刚刚寄出的信，来自地图上早已消失的地方。旧路就要封了，谁还在等回信？",
    rules: [
      "让信件上两个可核对的细节互相冲突。",
      "给主角一次选择，赶在封路前去找旧址，或留下追查寄件记录。",
      "让观众通过一个熟悉的笔迹或标记，认出这封信与谁有关。"
    ]
  },
  "silent-bronze-bell": {
    title: "消失的声音",
    brief: "一间封闭的客栈，一道打开的门。所有人都听见了风，却没有人听见本该响起的铃。",
    rules: [
      "先演示一次正常开门时的响声，再呈现异常。",
      "安排三份看似一致的证词，让观众选一处物证来检验它们。",
      "揭晓前，画面或声音里必须出现过能解释谜底的线索。"
    ]
  },
  "snow-beyond-the-hill": {
    title: "雪停之前的晚餐",
    brief: "一场大雪让久未见面的家人困在老屋。今晚，谁先开口说出那句迟到多年的话？",
    rules: [
      "让两个人带着不同的离家计划走进同一间厨房。",
      "借一道菜或一本旧食谱，让观众选择直接开口，还是先把饭做好。",
      "用餐桌上一处细微变化，表现两个人对明天的打算。"
    ]
  },
  "spring-repair-station": {
    title: "机器的最后一天",
    brief: "即将被回收的机器，悄悄学会了一件从没人教过它的事。你会为它改变计划吗？",
    rules: [
      "用一个重复的小动作，展示机器在工作之外的秘密。",
      "收运车抵达前，让观众决定保住机器，还是保住它照料的东西。",
      "让那个小动作在新环境里再次出现，展示选择留下的影响。"
    ]
  }
};
const films = seriesCatalog.map(({title: seriesTitle, ...film}) => ({
  ...film, seriesTitle, topic: topics[film.id], title: topics[film.id].title
}));

const studioOutlines = {
  "ninth-window": {
    opening: "熄灯的公寓", choice: "窗后的灯光", prompt: "灯又亮了，孟宜要先去哪里？",
    paths: [["去敲第九扇窗的门", "空屋的投影", "孟宜发现一台定时放映机，胶片拍的是小时候的自己。"],
      ["查看楼管的值班簿", "第十一年", "十一年前的最后一行写着她今天搬回来的日期。"]]
  },
  "long-day-observatory": {
    opening: "明天的日志", choice: "最后一面镜子", prompt: "撤站倒计时开始，许望该听谁的指令？",
    paths: [["按日志保留镜子", "穿过极夜的光", "最后一束反光指向冰原深处，许望找到了失联的前哨站。"],
      ["按计划收起镜子", "昨日的署名", "阵列停机前，许望把那句警告发给了昨天的自己。"]]
  },
  "borrowed-wind": {
    opening: "一条红围巾", choice: "地图上的岔路", prompt: "两张地图指向相反的方向，宋原听谁的？",
    paths: [["沿旧地图继续走", "消失的站台", "废弃站台的长凳下，宋原找到一张写着邻居名字的车票。"],
      ["跟着同行人转弯", "风里的路标", "两人把围巾系在新站牌上，等到了迟来多年的班车。"]]
  },
  "paper-moon": {
    opening: "屋顶的月亮", choice: "对岸亮起的灯", prompt: "河对岸的纸灯闪了三次，老灯匠要怎么回应？",
    paths: [["提灯过桥", "桥上的重逢", "桥中央，两弯纸月亮合成了一个圆。女儿提着灯，正朝他走来。"],
      ["留在屋顶回信号", "回家的灯语", "老灯匠也闪了三次灯。沿河的屋顶一盏盏亮起，照出了回家的路。"]]
  },
  "dune-post-office": {
    opening: "今天的邮戳", choice: "风沙前的返件", prompt: "风沙即将封路，阿禾先去哪里？",
    paths: [["沿旧路追查邮戳", "沙下的信箱", "邮局旧址只剩一个信箱，里面的回信都写给同一个人。"],
      ["回分局查投递簿", "最后一班邮车", "阿禾认出老邮差的签名，赶在封路前拦下了那辆邮车。"]]
  },
  "silent-bronze-bell": {
    opening: "未响的铜铃", choice: "清晨的门闩", prompt: "客栈还没开门，守夜人先查哪条线索？",
    paths: [["检查铜铃里的棉絮", "消失的铃舌", "铜铃里藏着一张房契，落款的人就在三名住客当中。"],
      ["沿脚印走到后院", "第四位住客", "后院柴房里摆着一碗热粥，守夜人终于见到了第四位住客。"]]
  },
  "snow-beyond-the-hill": {
    opening: "大雪封山", choice: "食谱的最后一页", prompt: "父亲把食谱推到陈霜面前，她会怎么做？",
    paths: [["一起做那道菜", "两碗热汤", "父亲尝了一口汤，把空了很久的那把椅子挪到了女儿身旁。"],
      ["读出页边的小字", "雪停以后", "母亲把父女俩爱吃的菜写在了一起。陈霜决定再留一个周末。"]]
  },
  "spring-repair-station": {
    opening: "报废清单", choice: "收运车到了", prompt: "嫩芽刚钻出泥土，苏岚能为机器人做什么？",
    paths: [["提交新的维修计划", "温室园丁", "机器人通过了养护测试，成了温室里的第一名机械园丁。"],
      ["把花盆送上收运车", "下一站春天", "机器人把种子分给了同车的伙伴，旧仓库里开出了第一朵花。"]]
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
    ...film, preproduction: true, story, assets: {sample:{...trainAssets.opening,title:"演示素材 · 零点来电"}}, comments: [],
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
