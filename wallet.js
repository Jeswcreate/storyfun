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
      ${sample?`<p>历史结算示例 · 沿用原始凭证</p>
        ${detailRows([["本片应收","$12,000"],["收款凭证","LAST · 001 · Alice"]])}
        ${splitDisplay(exampleShares,12000)}`:v?splitDisplay(v.sheet.rows):""}
      <div class="node-actions">
      ${projectEditAccess(film).canEdit?workNodeButton(film,state.edition,row.id,"查看分支详情"):""}
      ${assigned?.members[crewActor]?`<a class="text-button" data-route href="#studio/crews/${assigned.id}">查看所属剧组 ${icon("right")}</a>`:""}
      <a class="text-button" data-story-id="${film.id}" data-story-edition="${state.edition}" ${routeLink("studio-detail",film)}>查看所属叙事 ${icon("right")}</a></div>
    </details>`;
  }));
  return `<div class="sf-stack"><p>以下为我参与的作品，展开可查看分配比例与支付记录。</p>${rows.join("")||"暂无参与的节点"}</div>`;
}
// Only recorded trades have a fee and a realizable sale basis. Demo starting balances are not trades.
function tradingStats(id) {
  const orders=book.orders.filter(o=>o.side && (!id||o.id===id));
  const sales=orders.filter(o=>o.side==="sell");
  const fees=orderTotals(orders).fee;
  const realized=sales.every(o=>Number.isFinite(o.realized))
    ? roundTo(sales.reduce((sum,o)=>sum+o.realized,0)) : null;
  return {count:orders.length,fees,realized};
}
function tradePnl(value) {
  if(value===null)return "待核对";
  return (value>0?"+":"")+(Math.abs(value)<.01?cashAmount(value):money(value));
}
function tradeSummary(id) {
  const stats=tradingStats(id);
  if(!stats.count)return "";
  return `<div class="trade-totals">
    <span>已实现盈亏 · 未扣费<strong>${tradePnl(stats.realized)}</strong></span>
    <span>累计交易手续费<strong>${cashAmount(stats.fees)}</strong></span>
  </div>`;
}

function walletFilters(label,labels,types){
  const counts={all:types.length};
  for(const type of types)if(type)counts[type]=(counts[type]||0)+1;
  const buttons=Object.entries({all:"全部",...labels}).filter(([type])=>counts[type]);
  if(buttons.length<2)return "";
  return `<div class="wallet-filters" role="group" aria-label="${label}">
    ${buttons.map(([type,name])=>`<button type="button" data-wallet-filter="${type}" aria-pressed="${type==="all"}">${name}${type==="all" && types.some(t=>!t)?"":`<span>${counts[type]}</span>`}</button>`).join("")}
  </div>`;
}
function orderType(o,f){
  if(o.side)return "trade";
  if(o.status==="held")return saleStage(f)==="verification"?"verification":"presale";
  return o.status;
}
const orderLabels={presale:"预售中",verification:"待核验",refund:"已退款",issued:"已交付",trade:"买卖"};
function walletOrder(o, f, type) {
  const sell = o.side==="sell";
  const receipt=book.receipts[o.receipt];
  const creatorFee=receipt?.amount??roundTo(o.fee*.7);
  const status = o.side ? (sell?"卖出":"买入") : orderLabels[type];
  const total = cashAmount(roundTo(o.amount+(sell?-o.fee:o.fee)));
  const amountLabel = o.side ? (sell?"实收":"实付") : {held:"合计托管",refund:"原路退回",issued:"实付"}[o.status];
  const unitsLabel = o.side ? status+"数量" : {held:"开盘后交付",refund:"未交付",issued:"已交付"}[o.status];
  const sale=saleFor(f);
  const progress=type==="presale" ? `预售票房 ${ticketProgress(sale.base,sale.min)}% · ${sale.base>=sale.min?"票房已达标":"还差 "+money(sale.min-sale.base)}` :
    type==="verification" ? verificationProgress(sale) :
    type==="refund" && sale ? refundSummary(sale) : "";
  const date=new Date(o.time);
  return `<details class="sf-box wallet-order" data-wallet-kind="${type}">
    <summary>
      <img src="${htmlText(f.cover)}" width="40" height="40" loading="lazy" alt="">
      <span class="order-name">${htmlText(f.title)}<small>$${demoMarkets[f.id].symbol} · ${date.toLocaleDateString("zh-CN")}</small></span>
      <span class="order-status">${status}</span>
      <strong>${total}</strong>${icon("right")}
    </summary>
    <div class="order-info">
    ${progress?`<p>${progress}</p>`:""}
    ${detailRows([["下单时间",date.toLocaleString("zh-CN")],[o.side?"成交额":"购币本金",cashAmount(o.amount)],[o.side?"手续费 · 1%":"创作费 · 20%",cashAmount(o.fee)],
      [amountLabel,total],[unitsLabel,tokenNumber(o.quantity,10)+" $"+demoMarkets[f.id].symbol],
      o.side&&["成交均价",cashAmount(roundTo(o.amount/o.quantity))+" / 枚"],
      sell&&["已实现盈亏 · 未扣费",tradePnl(o.realized??null)],
      o.balanceAfter!==undefined&&["成交后持仓",tokenNumber(o.balanceAfter,10)+" 枚"],
      o.costAfter!=null&&["成交后本金",accessMoney(o.costAfter)]].filter(Boolean))}
    ${o.side?`<details class="fee-breakdown"><summary>手续费去向</summary>
      ${detailRows([["创作者 · 70%",cashAmount(creatorFee)],["平台 · 30%",cashAmount(roundTo(o.fee-creatorFee))]])}
      <p>${receipt?.status==="pending"?"创作者份额待结算。":""}按支持度和有效观看时长分给符合条件的剧集。</p>
    </details>`:""}
    ${o.status==="held"?"<p>托管中的款项暂未计入持仓。若核验未通过，本金和创作费全额原路退回。</p>":""}
    ${releaseLink(f)}
    </div>
  </details>`;
}

function walletOrders(filmId){
  const rows=book.orders.filter(o=>!filmId || o.id===filmId).sort((a,b)=>b.time-a.time).flatMap(o=>{
    const f=films.find(item=>item.id===o.id);
    return f?[{o,f,type:orderType(o,f)}]:[];
  });
  if(filmId && !rows.length)return '<p class="sf-note">暂无本叙事的交易记录</p>';
  const filters=filmId?"":walletFilters("按订单状态筛选",orderLabels,rows.map(row=>row.type));
  return `<div class="sf-stack order-list">${filters}${tradeSummary(filmId)}${rows.map(({o,f,type})=>walletOrder(o,f,type)).join("")||
    `<p>暂无交易记录</p><a class="text-button" ${routeLink("watch-list")}>浏览叙事 ${icon("right")}</a>`}</div>`;
}

function settlementGuide(){
  return `<details class="sf-box payout-guide">
    <summary>剧集分账规则与算例</summary>
    <p>创作费只分给开盘时已上架的合格首期剧集。手续费分成面向结算时所有已上架的剧集。两笔收入分别按支持度和有效观看时长占比分配，再按正片有效时长和分配表结算到人。</p>
    <h3>FTX · 白皮书算例</h3>
    <p>本例分配创作费 10 万美元、手续费分成 14 万美元。假设支持度与有效时长各占 50%，正式权重待定。</p>
    <div class="split-example">
      <span>剧集</span><span>创作费</span><span>手续费分成</span>
      <b>遗失的对账单</b><span>$55,000</span><span>$49,000</span>
      <b>直播前九十秒</b><span>$45,000</span><span>$42,000</span>
      <b>第七行</b><span>非首期</span><span>$49,000</span>
    </div>
    <p>《直播前九十秒》合计获得 $87,000。正片《耳机里的声音》占全剧有效时长的 20%，分得 $17,400。编剧孟瑶按本片分配表的 20% 获得 $3,480。</p>
  </details>`;
}
function walletRevenue(){
  const legacy=book.receipts.filter(row=>row.versions).reverse();
  return `<div class="sf-stack">${settlementGuide()}${renderWalletStoryNodes()}
    ${book.credits.length?`<p>AI 制作额度已领取 ${book.credits.length} 次，仅用于制作。</p>`:""}
    ${legacy.length?`<details class="sf-box"><summary>历史支持快照 · ${legacy.length} 笔</summary>
      <p>保留原有支持记录，仅供回看。</p>
      ${legacy.map(row=>`<details><summary>$${htmlText(demoMarkets[row.id]?.symbol||"—")} · ${new Date(row.time).toLocaleString("zh-CN")}</summary>
        ${detailRows(row.versions.map(x=>[seriesRecordName(row.id,x.name),x.pct===null?"暂无支持":tokenNumber(x.pct*100,3)+"%"]))}</details>`).join("")}</details>`:""}</div>`;
}

function positionInfo(f){
  const a=account(f),market=demoMarkets[f.id];
  const value=market.caps?roundTo(a.units*curvePriceAt(market.caps,0)):null;
  const profit=a.cost===null||value===null?null:roundTo(value-a.cost);
  return {
    basis:a.cost===null?"待核对":accessMoney(a.cost),
    change:profit===null?"—":tradePnl(profit),
    rate:profit!==null&&a.cost>0 ? (profit>0?"+":"")+(profit/a.cost*100).toFixed(2)+"%" : "",
    direction:profit>0?"gain":profit<0?"loss":"",
    rights:[mayWatch(f)?"观影":"",projectEditAccess(f).canEdit?"共创":""].filter(Boolean).join(" · ")||(a.cost===null?"待核对":"未达标")
  };
}
function holdingBreakdown(a,limits) {
  const parts=[
    ["可支持或锁仓",limits.free,"var(--accent)"],
    ["已支持剧集",limits.backed,"#62c4c5"],
    ["ve 锁仓",a.locked,"#ac9eff"],
    ["提交保证金",a.bond,"#ffbe77"]
  ].filter(([,n],i)=>i===0||n);
  if(parts.length===1)return "";
  return `<div class="holding-parts">
    <div class="holding-bar" aria-hidden="true">${parts.map(([,n,color])=>`<i style="flex:${n};background:${color}"></i>`).join("")}</div>
    <div class="holding-legend">${parts.map(([label,n,color])=>`<span style="--part:${color}">${label}<b>${tokenNumber(n,10)}</b></span>`).join("")}</div>
  </div>`;
}
function assetDetail(f){
  const a=account(f), m=demoMarkets[f.id], info=positionInfo(f);
  const backed=Object.entries(a.support).filter(([,n])=>n>0);
  const list=backed.length?publicSeries(f):[];
  const trade=!isPresale(f)&&!f.localProject;
  const limits=positionLimits(a);
  const value=m.caps?money(a.units*curvePriceAt(m.caps,0)):"暂无报价";
  openSheet("$"+m.symbol+" · 持仓",`<div class="sf-stack holding-detail">
    <div class="holding-title"><img src="${htmlText(f.cover)}" alt="">${htmlText(f.title)}</div>
    <div class="balance-pair">
      <span>持仓市值<strong>${value}</strong></span>
      <span>浮动盈亏 · 未扣费<strong class="pos-change ${info.direction}">${info.change}${info.rate?" · "+info.rate:""}</strong></span>
    </div>
    ${detailRows([["持仓数量",tokenNumber(a.units,10)+" 枚"],["剩余购入本金",info.basis],
      a.cost!==null&&a.units&&["平均购入成本",cashAmount(roundTo(a.cost/a.units))+" / 枚"]].filter(Boolean))}
    ${holdingBreakdown(a,limits)}
    ${backed.length?`<details><summary>已支持的剧集</summary>${detailRows(backed.map(([i,n])=>[list[i]?seriesName(list[i]):"已支持剧集",tokenNumber(n,10)+" 枚"]))}</details>`:""}
    <p>${gateMessage(f)} · ${projectEditAccess(f).canEdit?"共创已达标":"共创未达标"}</p>
    ${limits.reason&&trade?`<p class="trade-notice">${limits.reason}</p>`:""}
    ${trade?`<div class="asset-actions">
      <a class="button primary" ${storySectionLink(f,"trade")}>买入</a>
      <a class="button outline" ${storySectionLink(f,"trade/sell")}>${limits.quoteOnly||!limits.unlocked?"卖出报价":limits.wholeOnly?"全部卖出":"卖出"}</a>
      <button class="button outline" id="lock-ve">锁仓</button></div>
      <a class="text-button" data-route href="#vote/support/${f.id}">支持剧集 ${icon("right")}</a>`:releaseLink(f)}
    <details><summary>市价下跌会影响观影吗？</summary><p>观影看剩余购入本金。单笔买入 500 枚，每枚 $0.01，市值跌到 $2.50 也能继续看。卖出 100 枚后本金剩 $4，下次核验需补足。</p></details>
  </div>`);
  const lock=sheet.querySelector("#lock-ve");
  if(lock)lock.onclick=()=>lockDialog(f);
}

function positionList(assets){
  const rows=assets.map(asset=>({...asset,info:asset.film?positionInfo(asset.film):null}));
  const filters=walletFilters("按持仓盈亏筛选",{gain:"浮盈",loss:"浮亏"},rows.map(row=>row.info?.direction));
  return `<div class="positions">${filters}
    <div class="position-line position-head"><span>资产</span><span>持仓数量</span><span>市值</span><span>剩余本金</span><span>浮动盈亏</span><span>资格</span></div>
    ${rows.map(({symbol,name,quantity,valueUsd,film,info})=>{
      const label=`<span class="holding-asset">${film?`<img src="${htmlText(film.cover)}" width="38" height="38" alt="" loading="lazy">`:'<span class="native-asset-mark">ETH</span>'}
        <span class="holding-label"><strong>${film?"$":""}${htmlText(symbol)}</strong><small>${htmlText(name)}</small></span></span>`;
      const values=`<span class="pos-qty"><small>持仓</small>${tokenNumber(quantity,8)}</span>
        <span class="pos-value"><small>市值</small>${valueUsd===null?"暂无报价":money(valueUsd)}</span>`;
      if(!film)return `<div class="position-line currency" data-wallet-kind="">${label}${values}<span>—</span><span>—</span><span>—</span></div>`;
      return `<button class="position-line" data-wallet-kind="${info.direction}" data-asset-id="${film.id}" aria-haspopup="dialog">${label}${values}
        <span class="pos-basis"><small>本金</small>${info.basis}</span>
        <span class="pos-change ${info.direction}"><small>浮动盈亏</small>${info.change}${info.rate?`<span class="pnl-rate">${info.rate}</span>`:""}</span>
        <span class="pos-rights">${info.rights}${icon("right")}</span></button>`;
    }).join("")}
    <p>浮动盈亏按参考市值减剩余本金展示，未计费用。成本待核对时不估算。</p></div>`;
}
function renderHoldings(main, { filmStates, onConnect, onDisconnect }) {
  const heading = `<header class="section-line"><h1>我的资产</h1>
    ${walletIsConnected()?'<button class="button outline" id="wallet-disconnect" type="button">断开钱包</button>':""}
  </header>`;
  if (!walletIsConnected()) {
    main.innerHTML = `
      <div class="page wallet-page">
        ${heading}
        <section class="wallet-overview">
          <div><h2>连接钱包查看资产</h2><p>查看持仓、创作收益和交易记录。</p></div>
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
          <p>可用余额 ${cashAmount(book.cash)}${held.amount ? ` · 托管中 ${cashAmount(roundTo(held.amount+held.fee))}` : ""}</p>
          <p>演示钱包 <span class="wallet-address" title="${demoWallet.address}">${demoWallet.address.slice(0, 6)}…${demoWallet.address.slice(-4)}</span></p>
        </div>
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
  for(const group of main.querySelectorAll(".wallet-filters")){
    const list=group.parentElement;
    const buttons=group.querySelectorAll("button");
    for(const button of buttons)button.onclick=()=>{
      const filter=button.dataset.walletFilter;
      for(const b of buttons)b.setAttribute("aria-pressed",String(b===button));
      for(const row of list.querySelectorAll("[data-wallet-kind]")){
        row.hidden=filter!=="all" && filter!==row.dataset.walletKind;
      }
      const trades=list.querySelector(".trade-totals");
      if(trades)trades.hidden=filter!=="all" && filter!=="trade";
    };
  }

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
