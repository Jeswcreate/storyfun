"use strict";

// A read-only audience example. Nothing here is a playable clip or a studio draft.
const ninthWindowRoute = (() => {
  const branch = (title, still, detail, ...targets) =>
    ({ title, still, detail, options: targets.map(target => ({ target })) });
  const ending = (title, still, summary) => ({ title, still, summary });
  const hiddenEnd = { summary: "" };
  const story = {
    opening: branch("熄灯的公寓", 1,
      "孟宜搬回公寓的第一晚，整栋楼停了电。她撑伞数了两遍，只有第九扇窗还亮着。", "keeper", "choice", "a"),
    keeper: branch("夜班楼管", 9,
      "楼管说，那间屋子封了十一年。孟宜刚报出姓名，他就把值班簿翻到了最后一页。", "b", "c"),
    choice: branch("窗后的灯光", null,
      "灯光两短一长，停了几秒，又闪了一遍。那是儿时姐姐催她回家的暗号。", "key", "d"),
    key: branch("红绳钥匙", 3,
      "九楼的台阶上躺着一把旧钥匙。钥匙上那截褪色的红绳，是孟宜亲手替姐姐系的。", "e", "door", "f"),
    door: branch("封了十一年的门", 4,
      "钥匙刚插进去，门就从里面开了。暖光从门缝里透出来，屋里响起一阵咔嗒声。", "projector", "g"),
    projector: branch("空屋的投影", 5,
      "一台放映机正对着窗帘。银幕上的小女孩举着红伞，朝镜头挥手。孟宜认出了小时候的自己。", "model", "film", "h"),
    model: branch("微缩公寓", 13,
      "放映机旁摆着一座公寓模型。孟宜掀开屋顶，发现第九扇窗里还藏着一座更小的公寓。", "i", "j"),
    film: branch("多出的一格", 6,
      "孟宜把胶片举到灯下。童年的画面里夹着一格新镜头，拍的竟是今晚刚刚进门的她。", "screen", "k"),
    screen: branch("银幕背后", 7,
      "胶片放到了最后一格，窗帘后却还站着一个人。那人轻轻敲了三下，两短一长。", "l", "m", "n"),
    a: hiddenEnd,
    b: ending("第十一年", 10, "十一年前的值班簿上，姐姐早就写下了孟宜今天搬回来的日期。旁边添了一行新字，墨还没干。"),
    c: hiddenEnd,
    d: ending("天台的信号", 15, "孟宜在天台上朝对街闪了三下手电。雨幕尽头，另一栋楼的第九扇窗也亮了起来。"),
    e: ending("没有寄出的信", 18, "九号信箱里塞满姐姐寄给她的信。最后一封写着，别把钥匙带进那间屋子。"),
    f: hiddenEnd,
    g: ending("楼梯间的脚步", 2, "孟宜沿着脚步声走下九层楼，手电照亮了墙上的门牌。她还在九楼。"),
    h: ending("停摆的八音盒", 17, "她拧紧发条，熟悉的旋律响起。曲子结束时，窗上的小女孩终于放下红伞，跑出了画面。"),
    i: hiddenEnd,
    j: ending("窗帘后的人", 8, "她把手伸进模型。窗帘上浮出一只巨大的手，替窗前的姐姐擦掉了眼泪。"),
    k: ending("合影里的她", 14, "两人从没一起长大，胶片上却有一张成年后的合影。照片背面写着，明年也来这里拍吧。"),
    l: hiddenEnd,
    m: ending("天亮以后", 19, "孟宜没有掀开窗帘。她回敲了三下，推门走进晨光。身后有人说，这次换我等你。"),
    n: hiddenEnd
  };
  const watched = ["b", "d", "e", "g", "h", "j", "k", "m"];
  // Keep the seven-step spine in view. Side stories reuse free lanes at later depths.
  const rows = {
    opening: 2.25, keeper: .75, choice: 2.25, a: 3.75,
    b: 0, c: 1.15, key: 2.25, d: 3.5,
    e: 1, door: 2.25, f: 3.5, projector: 1.9, g: 3.25,
    model: .75, film: 1.9, h: 3.05,
    i: 0, j: 1.1, screen: 2.2, k: 3.4, l: 1, m: 2.2, n: 3.4
  };
  return { story, progress: { current: "screen", seen: watched, watched, rows } };
})();

function ninthWindowStill(still) {
  // Centres of the stills in the four-column contact sheet, cropped to 2:1.
  const x = [.9, 33.6, 66.35, 99.05][(still - 1) % 4];
  const y = [1.55, 26.96, 51.49, 75.65, 99.55][Math.floor((still - 1) / 4)];
  return `<span class="ninth-still" style="background-position:${x}% ${y}%"></span>`;
}

function setupRouteExhibit(info, visible, story, current, focusNode) {
  const path = visible.filter(node => node.state === "in-path");
  info.innerHTML = `<div class="route-description" aria-live="polite"></div>
    <nav class="route-steps" aria-label="查看当前路线上的节点">
      <span>当前路线</span>
      ${path.map(({ id }, i) => `<button type="button" title="${htmlText(story[id].title)}"
        aria-label="第 ${i + 1} 个节点，${htmlText(story[id].title)}"><b>${i + 1}</b></button>`).join("")}
    </nav>`;
  const steps = [...info.querySelectorAll("button")];
  steps.forEach((button, i) => { button.onclick = () => focusNode(path[i]); });
  const description = info.querySelector(".route-description");
  return (node) => {
    steps.forEach((button, i) => button.setAttribute("aria-pressed", String(node === path[i])));
    const clip = story[node.id];
    const status = node.id === current ? "当前节点" : node.state === "visited" ? "已探索" : "当前路线";
    const kind = clip.options ? clip.options.length + " 条分支" : "结局 " + endLetter(node.id);
    description.innerHTML = `
      <h3>${icon(clip.options ? "branch" : "flag")}${htmlText(clip.title)}<small>${status} · ${kind}</small></h3>
      <p>${htmlText(clip.detail ?? clip.summary)}</p>`;
    description.scrollTop = 0;
  };
}
