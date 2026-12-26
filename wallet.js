"use strict";

const walletSessionKey = "storyfun-demo-wallet-v1";
const demoWallet = { address: "0x53F000000000000000000000000000000001C4F1", ethBalance: 25 };
const purchaseKey = "storyfun-demo-buys-v1";
const demoPurchases = readLocal(purchaseKey, []);

function applyDemoPurchase(order) {
  const market = demoMarkets[order.filmId];
  if (!market) return;
  demoWallet.ethBalance = Number((demoWallet.ethBalance - order.amount).toFixed(12));
  market.balance = Number((market.balance + order.quantity).toFixed(4));
}

const demoNodeIncome = {
  "after-last-train": {opening:360,c:246},
  "fog-harbor":{opening:184,b:326},
  "sunday-lost-and-found":{choice:128,a:72}
};
const usdFormatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
let walletConnected = readLocal(walletSessionKey, ftxSession) === true;

function walletIsConnected() {
  return walletConnected;
}

function setWalletConnection(connected) {
  walletConnected = connected;
  writeLocal(walletSessionKey, connected);
}

function walletPortfolio() {
  const assets = [
    { symbol: "ETH", name: "以太坊", quantity: demoWallet.ethBalance, valueUsd: demoWallet.ethBalance * demoEthInUsd }
  ];
  for (const film of projectFilms) {
    const { symbol, balance, caps } = demoMarkets[film.id];
    if (balance <= 0) continue;
    const valueUsd = caps ? balance * curvePriceAt(caps,0) : null;
    assets.push({ symbol, name: film.title, quantity: balance, valueUsd, film });
  }
  assets.sort((left, right) => right.valueUsd - left.valueUsd);
  return { assets, totalUsd: assets.reduce((total, asset) => total + asset.valueUsd, 0) };
}

function walletStoryNodes(filmId, state) {
  return Object.entries(state?.draft ?? {}).flatMap(([id, node]) => {
    const data = state.production[id];
    const roles = new Set();
    if (node.creator === demoWallet.address || (!node.creator && node.parent === "a")) roles.add("节点创建");
    const receipt=crewReceipt(state,id);
    if(receipt)roles.add(state.edition===1?"编剧":"镜头制作");
    if (node.writer === "self" || data?.writer === "self") roles.add("编剧");
    if (Object.values(data?.sources ?? {}).includes("self")) roles.add("素材编辑");
    function collect(credits) {
      for (const credit of credits ?? []) if (credit.member === "self") roles.add(credit.role);
    }
    for(const version of data?.versions??[]){
      collect(version.credits);
      if(version.author==="self")roles.add("制作");
      for(const [name,role] of version.sheet?.rows??[])if(name===accountName("self"))roles.add(role);
    }
    collect(state.elections[id]?.current?.credits);
    const plays = Object.values(state.plays).filter((item) => item.complete && item.node === id && item.credits.some((credit) => credit.member === "self"));
    for (const row of plays) collect(row.credits);
    if (!roles.size) return [];
    return [{ id, title: node.title || "未命名节点", income:receipt?.own??0,receipt,
      isDraft: !Object.hasOwn(state.saved, id), roles: [...roles], plays }];
  });
}

function renderWalletStoryNodes(){
  const rows=[...editions.values()].flat().flatMap(state=>walletStoryNodes(state.film.id,state).map(row=>{
    const {film}=state;
    const v=state.production[row.id]?.versions.findLast(item=>item.sheet?.rows.some(([name])=>name===accountName("self")));
    const sample=row.receipt?.group.id==="ticket";
    const draft=state.draft[row.id];
    const key=row.receipt?.group.id||crewForVersion(state,v||{})||draft.crewId||draft.writerCrewId;
    const assigned=state.team.data.groups.find(g=>g.id===key);
    const pct=v?.sheet.rows.find(r=>r[0]===accountName("self"))?.[2];
    return `<details class="sf-box">
      <summary>${htmlText(row.title)} · ${row.income?money(row.income):row.isDraft?"草稿":"正在统计"}</summary>
      <p>${htmlText(film.title)} · ${htmlText(seriesName(state))} · 第 ${episodeNo(state)} 集 · ${htmlText(assigned?.name||v?.sheet.name||"剧组待确认")}</p>
      ${detailRows([["我的岗位",sample?"编剧 · Alice":row.roles.join("、")],["本片比例",row.receipt?row.receipt.percent+"%":pct!==undefined?pct+"%":"待确认"],["应收现金",row.income?money(row.income):"正在统计"],["已支付",money(row.income)]])}
      ${sample?`<p>已结算示例 · 两项现金收入合计 $240,000。冻结之后按 30% 获得 $72,000。</p>
        <details><summary>查看收入来源和各剧集分配</summary>
          <p>历史算例中，预售本金 $500,000 进入回购储备，本期假设共创池全部释放，期间支持度不变。</p>
          ${detailRows([["创作费 · 20%","$100,000"],["普通买卖成交额","$20,000,000"],["手续费 · 1%","$200,000"],["平台 · 手续费的 30%","$60,000"],["创作者 · 手续费的 70%","$140,000"],["快讯发出前 · 50%","$120,000"],["冻结之后 · 30%","$72,000"],["理赔来电 · 20%","$48,000"]])}
        </details>
        ${detailRows([["沿用 10 / 30 分钟","−$24,000"],["新片可分","$48,000"],["本片有效播放","500 / 2,000"],["本片应收","$12,000"],["收款凭证","LAST · 001 · Alice"]])}
        ${splitDisplay(exampleShares,12000)}`:v?splitDisplay(v.sheet.rows):""}
      <div class="node-actions">
      ${projectEditAccess(film).canEdit?workNodeButton(film,state.edition,row.id,"查看分支详情"):""}
      ${assigned?.members[crewActor]?`<a class="text-button" data-route href="#studio/crews/${assigned.id}">查看所属剧组 ${icon("right")}</a>`:""}
      <a class="text-button" data-story-id="${film.id}" data-story-edition="${state.edition}" ${routeLink("studio-detail",film)}>查看所属叙事 ${icon("right")}</a></div>
    </details>`;
  }));
  return `<div class="sf-stack"><p>现金收入来自共创池已释放的创作费和交易手续费的 70%。点击作品查看结算。</p>${rows.join("")||"暂无参与的节点"}</div>`;
}
function walletOrder(o) {
  const f = films.find(item=>item.id===o.id);
  if (!f) return "";
  const sell = o.side==="sell";
  const status = o.side ? (sell?"卖出":"买入") : {held:"托管中",refund:"已退款",issued:"已交付"}[o.status];
  const total = cashAmount(roundTo(o.amount+(sell?-o.fee:o.fee)));
  const amountLabel = o.side ? (sell?"实收":"实付") : {held:"合计托管",refund:"原路退回",issued:"实付"}[o.status];
  const unitsLabel = o.side ? status+"数量" : {held:"开盘后交付",refund:"未交付",issued:"已交付"}[o.status];
  return `<details class="sf-box">
    <summary>${htmlText(f.title)} · ${o.side?"":"预售"}${status} · ${total}</summary>
    <p>${new Date(o.time).toLocaleString("zh-CN")}</p>
    ${detailRows([[o.side?"成交额":"购币本金",cashAmount(o.amount)],[o.side?"手续费 · 1%":"创作费 · 20%",cashAmount(o.fee)],
      [amountLabel,total],[unitsLabel,tokenNumber(o.quantity,10)+" $"+demoMarkets[f.id].symbol]])}
    ${o.status==="held"?"<p>款项已托管，暂未计入持仓。到期未能开盘，本金和创作费全额原路退回。</p>":""}
    ${releaseLink(f)}
  </details>`;
}

function walletOrders(filmId){
  const orders=book.orders.filter(o=>!filmId || o.id===filmId).reverse();
  if(filmId && !orders.length)return '<p class="sf-note">暂无本叙事的交易记录</p>';
  return `<div class="sf-stack">${orders.map(walletOrder).join("")||
    `<p>暂无交易记录</p><a class="text-button" ${routeLink("watch-list")}>浏览叙事 ${icon("right")}</a>`}</div>`;
}

function walletRevenue(){
  const receipts=[...book.receipts].reverse();
  return `<div class="sf-stack">${renderWalletStoryNodes()}
    ${book.credits.length?`<p>AI 制作额度已领取 ${book.credits.length} 次，仅用于制作。</p>`:""}
    ${receipts.length?`<details class="sf-box"><summary>剧集分配记录 · ${receipts.length} 笔</summary>
      <p>交易手续费的剧集分配示例，个人收入以作品结算为准。</p>
      ${receipts.map(row=>`<details class="sf-box"><summary>$${demoMarkets[row.id].symbol} · ${row.source} · ${new Date(row.time).toLocaleString("zh-CN")}</summary>
        ${detailRows(row.versions.map(x=>[seriesRecordName(row.id,x.name),x.pct===null?"零支持 · 待确认":tokenNumber(x.pct*100,3)+"% · "+cashAmount(roundTo(x.pct*row.amount))]))}</details>`).join("")}</details>`:""}</div>`;
}

function positionInfo(f){
  const a=account(f),market=demoMarkets[f.id];
  const value=market.caps?roundTo(a.units*curvePriceAt(market.caps,0)):null;
  const profit=a.cost===null||value===null?null:roundTo(value-a.cost);
  return {
    basis:a.cost===null?"待核对":accessMoney(a.cost),
    change:profit===null?"—":(profit>0?"+":"")+money(profit),
    direction:profit>0?"gain":profit<0?"loss":"",
    rights:[mayWatch(f)?"观影":"",projectEditAccess(f).canEdit?"共创":""].filter(Boolean).join(" · ")||(a.cost===null?"待核对":"未达标")
  };
}
function assetDetail(f){
  const a=account(f), m=demoMarkets[f.id], info=positionInfo(f);
  const backed=Object.entries(a.support).filter(([,n])=>n>0);
  const list=backed.length?publicSeries(f):[];
  const trade=!isPresale(f)&&!f.localProject;
  openSheet("$"+m.symbol+" · 持仓",`<div class="sf-stack">
    <h3>${htmlText(f.title)}</h3>
    ${detailRows([["持仓数量",tokenNumber(a.units,10)],["可用余额",tokenNumber(available(f),10)],
      a.locked&&["ve 锁仓",tokenNumber(a.locked)],a.bond&&["提交保证金",tokenNumber(a.bond)],
      ["持仓市值",m.caps?money(a.units*curvePriceAt(m.caps,0)):"暂无报价"],
      ["剩余购入本金",info.basis],["浮动盈亏 · 未计费用",info.change]].filter(Boolean))}
    <p>${gateMessage(f)} · ${projectEditAccess(f).canEdit?"共创已达标":"共创未达标"}</p>
    ${backed.length?`<details><summary>已支持的剧集</summary>${detailRows(backed.map(([i,n])=>[list[i]?seriesName(list[i]):"已支持剧集",tokenNumber(n)+" 枚"]))}</details>`:""}
    ${trade?`<div class="asset-actions">
      <a class="button primary" ${storySectionLink(f,"trade")}>买入</a>
      <a class="button outline" ${storySectionLink(f,"trade/sell")}>卖出</a>
      <button class="button outline" id="lock-ve">锁仓</button></div>
      <a class="text-button" data-route href="#vote/support/${f.id}">支持剧集 ${icon("right")}</a>`:releaseLink(f)}
    <details><summary>市价下跌会影响观影吗？</summary><p>观影看剩余购入本金。单笔买入 500 枚，每枚 $0.01，市值跌到 $2.50 也能继续看。卖出 100 枚后本金剩 $4，下次核验需补足。</p></details>
  </div>`);
  const lock=sheet.querySelector("#lock-ve");
  if(lock)lock.onclick=()=>lockDialog(f);
}

function positionList(assets){
  return `<div class="positions">
    <div class="position-line position-head"><span>资产</span><span>持仓数量</span><span>市值</span><span>剩余本金</span><span>浮动盈亏</span><span>资格</span></div>
    ${assets.map(({symbol,name,quantity,valueUsd,film})=>{
      const info=film?positionInfo(film):null;
      const label=`<span class="holding-asset">${film?`<img src="${htmlText(film.cover)}" width="38" height="38" alt="" loading="lazy">`:'<span class="native-asset-mark">ETH</span>'}
        <span class="holding-label"><strong>${film?"$":""}${htmlText(symbol)}</strong><small>${htmlText(name)}</small></span></span>`;
      const values=`<span class="pos-qty"><small>持仓</small>${tokenNumber(quantity,8)}</span>
        <span class="pos-value"><small>市值</small>${valueUsd===null?"暂无报价":money(valueUsd)}</span>`;
      if(!film)return `<div class="position-line currency">${label}${values}<span>—</span><span>—</span><span>—</span></div>`;
      return `<button class="position-line" data-asset-id="${film.id}" aria-haspopup="dialog">${label}${values}
        <span class="pos-basis"><small>本金</small>${info.basis}</span>
        <span class="pos-change ${info.direction}"><small>浮盈亏</small>${info.change}</span>
        <span class="pos-rights">${info.rights}${icon("right")}</span></button>`;
    }).join("")}
    <p>浮动盈亏按参考市值减剩余本金展示，未计费用。成本待核对时不估算。</p></div>`;
}
function renderHoldings(main, { filmStates, onConnect, onDisconnect }) {
  const heading = '<header class="section-line"><h1>我的资产</h1></header>';
  if (!walletIsConnected()) {
    main.innerHTML = `
      <div class="page wallet-page">
        ${heading}
        <section class="wallet-overview">
          <div><h2>连接钱包查看资产</h2><p>连接后可查看持仓明细和故事节点收益。</p></div>
          <button class="button primary" id="wallet-page-connect" type="button">${icon("wallet")}连接钱包</button>
        </section>
      </div>`;
    main.querySelector("#wallet-page-connect").onclick = onConnect;
    return;
  }

  const { assets, totalUsd } = walletPortfolio();
  const held = orderTotals(book.orders.filter(o=>o.status==="held"));
  main.innerHTML = `
    <div class="page wallet-page">
      ${heading}
      <section class="wallet-overview" aria-label="资产总览">
        <div>
          <h2>总资产折合</h2>
          <strong class="wallet-total">${usdFormatter.format(totalUsd)}</strong>
          <p>可用余额 ${cashAmount(book.cash)}${held.amount ? ` · 另有 ${cashAmount(held.amount+held.fee)} 预售托管中` : ""}</p>
          <p>演示钱包 <span class="wallet-address" title="${demoWallet.address}">${demoWallet.address.slice(0, 6)}…${demoWallet.address.slice(-4)}</span></p>
        </div>
        <button class="button outline" id="wallet-disconnect" type="button">断开钱包</button>
      </section>
      <div class="wallet-tabs" role="tablist" aria-label="资产明细">
        <button type="button" role="tab" id="wallet-positions-tab" aria-controls="wallet-positions" aria-selected="true">持仓明细</button>
        <button type="button" role="tab" id="wallet-nodes-tab" aria-controls="wallet-nodes" aria-selected="false" tabindex="-1">创作收益</button>
        <button type="button" role="tab" id="wallet-orders-tab" aria-controls="wallet-orders" aria-selected="false" tabindex="-1">交易记录</button>
      </div>
      <section id="wallet-positions" role="tabpanel" aria-labelledby="wallet-positions-tab" tabindex="0">
        ${positionList(assets)}
      </section>
      <section id="wallet-nodes" role="tabpanel" aria-labelledby="wallet-nodes-tab" tabindex="0" hidden>
        ${walletRevenue()}
      </section><section id="wallet-orders" role="tabpanel" aria-labelledby="wallet-orders-tab" hidden>${walletOrders()}</section>
    </div>`;
  main.querySelector("#wallet-disconnect").onclick = onDisconnect;

  main.querySelectorAll("[data-asset-id]").forEach(b=>b.onclick=()=>assetDetail(filmStates.get(b.dataset.assetId).film));
  main.querySelectorAll("[data-story-id]").forEach(link=>link.onclick=()=>selectEdition(filmStates.get(link.dataset.storyId).film,+link.dataset.storyEdition));
  const tabs = ["wallet-positions", "wallet-nodes","wallet-orders"].map((id) => ({
    button: main.querySelector("#" + id + "-tab"),
    panel: main.querySelector("#" + id)
  }));
  function showTab(index) {
    const hash = index === 2 ? "#wallet/orders" : "#wallet";
    if (hash !== activePage.hash) {
      history.replaceState(history.state,"",hash);
      activePage = resolveRoute(hash);
    }
    history.replaceState({...history.state,walletTab:index},"");
    tabs.forEach(({ button, panel }, tabIndex) => {
      const selected = tabIndex === index;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    });
  }
  if (activePage.orders) showTab(2);
  else if(history.state?.walletTab===1)showTab(1);
  tabs.forEach(({ button }, index) => {
    button.onclick = () => showTab(index);
    button.onkeydown = (event) => {
      const destination = { ArrowLeft:(index+2)%3, ArrowRight:(index+1)%3, Home:0,End:2 }[event.key];
      if (destination === undefined) return;
      event.preventDefault();
      showTab(destination);
      tabs[destination].button.focus();
    };
  });
}
