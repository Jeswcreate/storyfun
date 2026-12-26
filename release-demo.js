"use strict";

const releaseDemoTitle = "合约爆仓夜";
function renderReleaseDemo(main, showVerification=false) {
  // All scenario state lives on this page. Replaying settlement starts from the same escrow.
  const symbol = "TIDE", price = .01;
  const initialCash = 1000, base = 84320, min = 100000, date = "1 月 18 日 20:00";
  let stage, order, funded, complete, market;
  const action = (key,label,style="primary") =>
    `<button type="button" data-demo-action="${key}" class="button ${style}">${label}${icon("right")}</button>`;

  main.innerHTML = `<div class="page watch-page demo-page">
    <div class="detail-bar">
      <a class="text-button" ${routeLink("watch-list",null,true)}>${icon("left")}返回叙事列表</a>
      <button class="text-button" data-demo-action="reset">${icon("redo")}重新演示</button>
    </div>
    <header class="demo-banner">
      <img src="assets/n-crash.webp" alt="">
      <div><span>${icon("play")}发行演示</span>
        <h1>${releaseDemoTitle} <small>$${symbol}</small></h1>
        <p>初始余额 ${money(initialCash)}，不影响钱包和其他叙事。</p>
      </div>
    </header>
    <section class="release" aria-labelledby="demo-heading"></section>
  </div>`;
  const page = main.querySelector(".demo-page"), host = page.querySelector(".release");
  const titles = {...phaseNames,open:"开盘成功",refund:"已全额退款"};

  function reset() {
    order = market = null;
    funded = complete = true;
    stage = "announced";
  }
  function deadline() {
    const subscribed = roundTo(base + (order?.amount || 0));
    const boxOffice = funded ? Math.max(subscribed,min) : subscribed;
    const reasons = [];
    if (boxOffice < min) reasons.push("预售票房未达标");
    if (!complete) reasons.push("没有完整剧集审核上架");
    return {base:boxOffice, min, complete, reason:reasons.join("，"), status:reasons.length?"refund":"open"};
  }
  function summary(sale) {
    return `<div class="sale-meter"><h3>截止时预售票房</h3><b>${tokenNumber(100*sale.base/min,2)}%</b></div>
      <div class="sale-amount">${money(sale.base)}</div>
      <progress aria-label="最低票房达成进度" value="${Math.min(sale.base,min)}" max="${min}"></progress>
      ${releaseCriteria({...sale,status:"verification"})}
      ${order?detailRows([["我的预购 · 托管中",cashAmount(order.payment)],["开盘后交付",tokenNumber(order.quantity)+" 枚"]]):""}
      <p>预售已结束，停止认购和新剧组申请。获批剧组可继续交片。核验前由平台托管，未通过则全额退款。</p>`;
  }
  function condition(key,label,yes,no,value) {
    return `<fieldset><legend>${label}</legend><div class="token-segments">
      ${[yes,no].map((name,i)=>`<button type="button" data-condition="${key}" data-value="${i===0}" aria-pressed="${value===(i===0)}">${name}</button>`).join("")}
      </div></fieldset>`;
  }
  function opened(sale) {
    const {position,cash,last} = market;
    const access = position.cost===null ? (position.proven?"已满足 $5":"成本待核对") : money(position.cost);
    const canWatch = position.proven || position.cost>=5;
    return `<div class="release-overview">
      <h3>开盘价 · 与预售价相同</h3><div class="sale-amount">${cashAmount(price)} <small>/ 枚</small></div>
      ${detailRows([["本金转入回购储备",money(sale.base)],["创作费转入共创池",money(sale.base*.2)]])}
      <h3>${order?"预购已交付":"未参与预购"}</h3>
      ${detailRows([["开盘交付",tokenNumber(order?.quantity||0)+" 枚"],["演示余额",cashAmount(cash)],["剩余购入本金",access],
        ["观影资格",canWatch?"剧集均可看":position.cost===null?"待核对":"还差 "+cashAmount(roundTo(5-position.cost))]])}
      ${last?`<p class="demo-receipt">${last}</p>`:""}
      <p>按开盘价演示普通买卖。手续费的 70% 归创作者，30% 归平台。曲线参数与回购规则待定。</p>
    </div><div class="token-detail demo-trade">${tradeBox({symbol,price})}</div>`;
  }
  function content() {
    if (stage==="announced") return `
      ${releaseOverview({status:stage,min,base:0},price)}
      <aside class="token-quote sale-order">${saleResult({status:stage},[])}
        ${action("start","开始预售")}</aside>`;
    if (stage==="presale") return `
      ${releaseOverview({status:stage,min,base:roundTo(base+(order?.amount||0))},price)}
      <aside class="token-quote sale-order">${order?
        `<h3 class="accent">${icon("check")} 预购已托管</h3>
        ${detailRows([["购币本金",money(order.amount)],["创作费 · 20%",cashAmount(order.fee)],["合计托管",cashAmount(order.payment)],
          ["开盘后交付",tokenNumber(order.quantity)+" 枚"],["演示余额",cashAmount(initialCash-order.payment)]])}
        <p>现在仍是预售期。剧币尚未交付，不能卖出，也不增加观影或共创持仓。</p>
        ${action("verify","结束预售，进入待核验")}`:
        `${presaleBox(symbol,price,initialCash)}
        <button class="text-button" type="button" data-demo-action="verify">跳过预购，进入待核验 ${icon("right")}</button>`}</aside>`;
    const sale = deadline();
    if (stage==="verification") return `
      <div class="release-overview" data-demo-summary aria-live="polite">${summary(sale)}</div>
      <aside class="token-quote sale-order">
        <h3>设置核验条件</h3>
        ${condition("funded","预售票房","已达标","未达标",funded)}
        <p>选择达标时，模拟其他观众补足最低票房，你的订单保持不变。</p>
        ${condition("complete","完整剧集","已审核上架","未上架",complete)}
        ${action("settle","完成核验，查看结果")}
      </aside>`;
    if (stage==="open") return opened(sale);
    return `${releaseOverview(sale,price)}
      <aside class="token-quote sale-order">${saleResult(sale,order?[{...order,status:"refund"}]:[],false,"本次未参与预购，没有个人退款。")}
        ${detailRows([["演示余额",money(initialCash)],["剧币持仓","0 枚"]])}
      </aside>`;
  }
  function draw(focus=true) {
    const settled = stage==="open" || stage==="refund";
    host.dataset.stage = stage;
    host.innerHTML = `${releaseSteps(stage)}
      <div class="release-title"><h2 id="demo-heading" tabindex="-1">${titles[stage]}</h2>
      ${settled?`<button type="button" class="text-button" data-demo-action="retry">${icon("redo")}换个情景核验</button>`:
        `<small>开盘核验 · ${date}</small>`}</div>
      ${market?.last?'<p class="demo-caption">换个情景核验会回到预售截止时，清除本次开盘后的演示交易。</p>':""}
      <div class="sf-sales">${content()}</div>`;
    if (stage==="presale" && !order) {
      bindPresaleForm(host,price,initialCash,q=>presaleConfirmation(releaseDemoTitle,symbol,price,q,()=>{
        sheet.close();
        order=q;
        draw();
      }));
    }
    if (stage==="open") {
      bindTradeForm(host,{symbol,price},{
        connected:true,ledger:market,position:market.position,
        showAccess:()=>{
          host.querySelector("[data-quote-access]").innerHTML=`<div><span>当前持仓</span><strong>${tokenNumber(market.position.units,10)} $${symbol}</strong></div>`;
        },
        confirmOrder:q=>tradeConfirmation({
          title:releaseDemoTitle,symbol,ledger:market,position:market.position,canTrade:()=>stage==="open",
          onTrade:()=>{
            sheet.close();
            market.last=`${q.side==="buy"?"买入实付 "+cashAmount(q.payment):"卖出实收 "+cashAmount(q.net)} · 手续费 ${cashAmount(q.fee)}`;
            draw();
          }
        },q)
      });
    }
    if (focus) {
      host.querySelector("#demo-heading").focus({preventScroll:true});
      const wide = matchMedia("(min-width:801px) and (min-height:650px)").matches;
      const target = stage==="announced" ? page : wide ? page.querySelector(".demo-banner") : host;
      target.scrollIntoView({block:"start"});
    }
  }
  page.onclick = event=>{
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.condition && stage==="verification") {
      if (button.dataset.condition==="funded") funded = button.dataset.value==="true";
      else complete = button.dataset.value==="true";
      for (const item of button.parentNode.children) item.setAttribute("aria-pressed",String(item===button));
      host.querySelector("[data-demo-summary]").innerHTML = summary(deadline());
      return;
    }
    switch (button.dataset.demoAction) {
      case "reset": reset(); break;
      case "start": stage="presale"; break;
      case "verify":
      case "retry": market=null; stage="verification"; break;
      case "settle":
        stage=deadline().status;
        if (stage==="open") {
          market={cash:roundTo(initialCash-(order?.payment||0)),position:{
            units:order?.quantity||0, cost:order?.amount||0, lots:order?1:0, locked:0, bond:0, support:{}
          }};
        }
        break;
      default: return;
    }
    draw();
  };
  reset();
  if (showVerification) {
    stage = "verification";
    order = presaleQuote(price,5);
    complete = false;
  }
  draw(false);
}
