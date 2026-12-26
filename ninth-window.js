"use strict";

// A read-only audience example. Nothing here is a playable clip or a studio draft.
const ninthWindowRoute = (() => {
  const branch = (title, still, detail, ...targets) =>
    ({ title, still, detail, options: targets.map(target => ({ target })) });
  const ending = (title, still, summary) => ({ title, still, summary });
  const hiddenEnd = { summary: "" };
  const story = {
    opening: branch("一夜刷屏", 1,
      "孙宇晨向景甜致歉的消息传进币圈群。两张截图配着相反的标题，同时有人喊版主孟宜置顶。", "keeper", "choice", "a"),
    keeper: branch("管理员来电", 9,
      "上一班的管理员说，今晚只剩一次全员提醒。先听他交班，还是直接发帖？", "b", "c"),
    choice: branch("两张截图", null,
      "第一张图说发帖人要继续回应，第二张却说到此为止。两张图都没截到原帖链接。", "key", "d"),
    key: branch("同一行小字", 3,
      "孟宜把图放大。两段标题的字色相同，下面都露出同一个群聊的半截水印。", "e", "door", "f"),
    door: branch("凌晨三点二十七", 4,
      "她找到了最早转图的群友。对方正在上夜班，答应交班前把完整记录发来。", "projector", "g"),
    projector: branch("左右两块屏幕", 5,
      "一边是公开原帖，另一边是完整的聊天记录。孟宜从第一行开始往下比。", "model", "film", "h"),
    model: branch("两部手机", 13,
      "同一条消息，在两部手机上显示的时间差了几个小时。群友问，到底是谁先转发的？", "i", "j"),
    film: branch("标题从哪来", 11,
      "完整记录里，两段标题各在一个气泡里。转图的人把自己的评论和原文截在了一起。", "screen", "k"),
    screen: branch("最后一次置顶", 7,
      "天快亮了。孟宜写好两版置顶，一版贴原帖，一版逐行标出截图少了什么。你会把哪一版发给全群？", "l", "m", "n"),
    a: hiddenEnd,
    b: ending("交班记录", 10, "上一班留了原帖链接。孟宜直接置顶链接，把求证过程写进交班本。"),
    c: hiddenEnd,
    d: ending("迟到的更正", 15, "孟宜先转了热图。等她打电话更正时，隔壁群已经把那张图做成了封面。"),
    e: ending("转发到此为止", 18, "孟宜限制了重复发图，群里安静下来。第二天，求证的私信还在一条条弹出。"),
    f: hiddenEnd,
    g: ending("没等到原图", 2, "夜班群友迟迟没有回信。孟宜撤下了两张图，在群公告里留下一句「来源待核实」。"),
    h: ending("手快了一秒", 12, "孟宜删掉了两张图，连带删掉了下方的求证记录。她重新找管理员补回原帖链接。"),
    i: hiddenEnd,
    j: ending("两地时间", 8, "两位群友各自在外地出差。换算到同一时区，才看清那两条转发只隔了半分钟。"),
    k: ending("请转发者补一句", 14, "孟宜请两人给各自的截图都加上「个人评论」。这次群友先点开了原帖。"),
    l: hiddenEnd,
    m: ending("还原上下文", 19, "孟宜把原文和两条批注分别标在图上。天亮时，一位群友转发了更正，附上了原帖链接。"),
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
  // Leave a small inset inside each frame of the four-by-five contact sheet.
  const x = [1, 33.7, 66.4, 99][(still - 1) % 4];
  const y = [1.6, 26.5, 50.9, 75.1, 99][Math.floor((still - 1) / 4)];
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
