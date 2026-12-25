"use strict";

// A read-only audience example. Nothing here is a playable clip or a studio draft.
const ninthWindowRoute = (() => {
  const branch = (title, still, detail, ...targets) =>
    ({ title, still, detail, options: targets.map(target => ({ target })) });
  const ending = (title, still, summary) => ({ title, still, summary });
  const hiddenEnd = { summary: "" };
  const story = {
    opening: branch("新房撞上老业主", 1,
      "孟宜提着行李来收房。九楼亮着灯，门里有人问她，这套房你也买了？", "keeper", "choice", "a"),
    keeper: branch("夜班楼管", 9,
      "楼管拿出交房登记簿。过去一个月，同一套房交了三次钥匙。", "b", "c"),
    choice: branch("第三份合同", null,
      "屋里两人各拿出一份购房合同。加上孟宜手里的，三份合同都写着 902。", "key", "d"),
    key: branch("三把钥匙", 3,
      "三人轮流试了钥匙，都能开门。钥匙上的红绳还挂着售楼处的编号。", "e", "door", "f"),
    door: branch("是谁交的房", 4,
      "孟宜照着编号找到销售员。他承认配过三把钥匙，却说自己一分钱也没收。", "projector", "g"),
    projector: branch("售楼处的录像", 5,
      "三人找来售楼处的录像。签完合同，销售员都把买家领到了同一张收款桌前。", "model", "film", "h"),
    model: branch("沙盘上的房号", 13,
      "在售楼沙盘上，902 贴了三次售出标记。每张标签都留了经办人姓名。", "i", "j"),
    film: branch("收款桌后的人", 6,
      "孟宜暂停了录像。坐在收款桌后的女人，正是向她催首付的销售经理。", "screen", "k"),
    screen: branch("最后一张回单", 7,
      "经理说房款全进了公司账户。孟宜拿出第三张回单，让她看清收款人那一栏。", "l", "m", "n"),
    a: hiddenEnd,
    b: ending("交房登记簿", 10, "楼管联系到另外两家。三人一起核对，才发现每一笔首付都交给了同一个人。"),
    c: hiddenEnd,
    d: ending("退回的定金", 15, "最早的买家找出退房回执。他只拿回定金，首付仍压在销售经理手里。"),
    e: ending("换房的代价", 18, "销售经理提出换房。孟宜看了新合同才发现，原来的首付被写成了换房费。"),
    f: hiddenEnd,
    g: ending("销售员的提成", 2, "销售员拿出三张提成单。三笔提成都由经理个人支付，公司账上却只卖了一套房。"),
    h: ending("被改过的收据", 17, "收款桌上的复写联漏改了一处。孟宜比对收据，查出经理把两笔钱记成了借款。"),
    i: hiddenEnd,
    j: ending("三张标签", 8, "三位经办人交出汇款记录。第一笔进了公司，另外两笔转给了经理。"),
    k: ending("另一栋楼的买家", 14, "孟宜带着录像寻找证人。另一栋楼也有买家认出经理，拿出打给她的转账凭证。"),
    l: hiddenEnd,
    m: ending("同一个收款人", 19, "三笔首付都进了销售经理的私人账户。天亮后，三家人带着合同和回单一起报案。"),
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
