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
  "after-last-train": {
    opening:{amount:360,source:"creation",date:"12-16"},c:{amount:246,source:"fees",date:"12-19"}
  },
  "fog-harbor":{
    opening:{amount:184,source:"fees",date:"12-15"},b:{amount:326,source:"creation",date:"12-17"}
  },
  "sunday-lost-and-found":{
    choice:{amount:128,source:"creation",date:"12-14"},a:{amount:72,source:"fees",date:"12-13"}
  }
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
    if(receipt)roles.add(receipt.role);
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

function incomeLinks(state,row,group){
  const {film}=state;
  return `<div class="node-actions">
    ${projectEditAccess(film).canEdit?workNodeButton(film,state.edition,row.id,"查看分支详情"):""}
    ${group&&(book.crewProfiles?.[group.id]||group).members[crewActor]?`<a class="text-button" data-route href="#studio/crews/${group.id}">查看所属剧组 ${icon("right")}</a>`:""}
    <a class="text-button" data-story-id="${film.id}" data-story-edition="${state.edition}" ${routeLink("studio-detail",film)}>查看所属叙事 ${icon("right")}</a></div>`;
}

function incomeCard({state,row,line}){
  const {film}=state;
  const {group,role,percent,rows,version}=row.receipt;
  const {date,source,status,total,amount}=line;
  const image=film.assets[version?.asset||film.story?.[row.id]?.asset]?.poster||film.seriesCover||film.cover;
  const paid=status==="settled";
  const historical=group.id==="ticket" && paid;
  return `<details class="sf-box wallet-order earning" data-crew-id="${group.id}" data-income-source="${source}" data-income-status="${status}" data-amount="${amount}">
    <summary>
      <img src="${htmlText(image)}" loading="lazy" width="64" height="48" alt="">
      <span class="order-name"><b>${htmlText(seriesName(state))} · 第 ${episodeNo(state)} 集</b>
        <span>${htmlText(row.title)}</span>
        <small>${htmlText(group.name)} · ${incomeSources[source]}</small>
      </span>
      <span class="order-status">${incomeStates[status]}</span>
      <strong>${money(amount)}</strong>${icon("right")}
    </summary>
    <div class="order-info">
      ${detailRows([["所属叙事",film.title],["分账日期","2026-"+date],["我的岗位",role],
        ["本片分账金额",crewAmount(total)],["我的分配比例",percent+"%"],
        [paid?"已结算金额":"待结算金额",money(amount)],
        historical&&["收款凭证","LAST · 001 · Alice"]].filter(Boolean))}
      ${rows?`<details class="income-sheet"><summary>查看本片分配表</summary>${splitDisplay(rows,total)}</details>`:""}
      ${incomeLinks(state,row,group)}
    </div>
  </details>`;
}

function unpricedNode(state,row){
  const version=state.production[row.id]?.versions.findLast(item=>item.sheet?.rows.some(([name])=>name===accountName("self")));
  const draft=state.draft[row.id];
  const key=crewForVersion(state,version||{})||draft.crewId||draft.writerCrewId;
  const group=state.team.data.groups.find(g=>g.id===key);
  const pct=version?.sheet.rows.find(r=>r[0]===accountName("self"))?.[2];
  return `<details class="sf-box">
    <summary>${htmlText(seriesName(state))} · 第 ${episodeNo(state)} 集 · ${htmlText(row.title)} · ${row.isDraft?"草稿":"正在统计"}</summary>
    <p>${htmlText(state.film.title)} · ${htmlText(group?.name||version?.sheet.name||"剧组待确认")}</p>
    ${detailRows([["我的岗位",row.roles.join("、")],["本片比例",pct!==undefined?pct+"%":"待确认"]])}
    ${version?splitDisplay(version.sheet.rows):""}
    ${incomeLinks(state,row,group)}
  </details>`;
}

function renderWalletStoryNodes(){
  const records=[],other=[],groups=new Map();
  for(const list of editions.values())for(const state of list){
    for(const row of walletStoryNodes(state.film.id,state)){
      if(!row.receipt){other.push(unpricedNode(state,row));continue;}
      const {group,lines}=row.receipt;
      groups.set(group.id,group.name);
      for(const line of lines)records.push({state,row,line});
    }
  }
  records.sort((a,b)=>b.line.date.localeCompare(a.line.date));
  const select=(name,label,items)=>`<select name="${name}" aria-label="按${label}筛选">
    <option value="">全部${label}</option>${items.map(([value,text])=>`<option value="${value}">${htmlText(text)}</option>`).join("")}
  </select>`;
  return `<div class="earnings sf-stack">
    <div class="income-totals" aria-live="polite"></div>
    <div class="income-filters">
      ${select("incomeSource","来源",Object.entries(incomeSources))}
      ${select("crewId","剧组",[...groups])}
      ${select("incomeStatus","状态",Object.entries(incomeStates))}
    </div>
    <p class="income-empty" role="status" hidden>暂无符合条件的分账记录</p>
    ${records.map(incomeCard).join("")}
  </div>
  ${other.length?`<details class="unpriced"><summary>其他参与节点 · ${other.length}</summary><div class="sf-stack">${other.join("")}</div></details>`:""}`;
}

function bindIncomeFilters(root){
  const filters=root.querySelector(".income-filters");
  const records=root.querySelectorAll(".earning");
  const totals=root.querySelector(".income-totals");
  function apply(){
    const source=filters.querySelector("[name=incomeSource]").value;
    const crew=filters.querySelector("[name=crewId]").value;
    const status=filters.querySelector("[name=incomeStatus]").value;
    const amounts={settled:[],pending:[]};
    let count=0;
    for(const row of records){
      const {incomeSource,crewId,incomeStatus,amount}=row.dataset;
      const match=(!source||source===incomeSource)&&(!crew||crew===crewId);
      // Keep both subtotals for the selected source and crew when browsing a single status.
      if(match)amounts[incomeStatus].push(Number(amount));
      row.hidden=!match||!!status&&status!==incomeStatus;
      if(!row.hidden)count++;
    }
    totals.innerHTML=Object.entries(incomeStates).map(([key,label])=>
      `<div class="${status&&status!==key?"muted":""}"><span>${label} · ${amounts[key].length} 笔</span>
        <strong>${money(amounts[key].reduce((sum,n)=>sum+n,0))}</strong></div>`).join("");
    root.querySelector(".income-empty").hidden=count>0;
  }
  filters.onchange=apply;
  apply();
}
function pnlClass(value){
  return value>0?"gain":value<0?"loss":"";
}
function tradePnl(value) {
  if(value===null)return "待核对";
  return (value>0?"+":"")+(Math.abs(value)<.01?cashAmount(value):money(value));
}
function tradeSummary(orders){
  const trades=orders.filter(o=>o.side);
  if(!trades.length)return "";
  const sales=trades.filter(o=>o.side==="sell");
  const realized=sales.every(o=>Number.isFinite(o.realized))
    ? roundTo(sales.reduce((sum,o)=>sum+o.realized,0)) : null;
  return `<div class="trade-totals">
    <span>已实现盈亏 · 未扣费<strong class="pos-change ${pnlClass(realized)}">${tradePnl(realized)}</strong></span>
    <span>交易手续费合计<strong>${cashAmount(orderTotals(trades).fee)}</strong></span>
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
const orderLabels={trade:"买卖",presale:"预售中",verification:"待核验",refund:"已退款",issued:"已交付"};
function walletOrder(o, f, type, index) {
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
  const outcome=sell?`<span class="pos-change ${pnlClass(o.realized)}">未扣费盈亏 ${tradePnl(o.realized??null)}</span>`:"";
  return `<details class="sf-box wallet-order" data-order-index="${index}" data-wallet-kind="${type}">
    <summary>
      <img src="${htmlText(f.cover)}" width="40" height="40" loading="lazy" alt="">
      <span class="order-name">${htmlText(f.title)}<small>$${demoMarkets[f.id].symbol} · ${date.toLocaleDateString("zh-CN")}${outcome}</small></span>
      <span class="order-status${o.side?(sell?" sell":" buy"):""}">${status}</span>
      <strong>${total}</strong>${icon("right")}
    </summary>
    <div class="order-info">
    ${progress?`<p>${progress}</p>`:""}
    ${detailRows([["下单时间",date.toLocaleString("zh-CN")],[o.side?"成交额":"购币本金",cashAmount(o.amount)],[o.side?"手续费 · 1%":"创作费 · 20%",cashAmount(o.fee)],
      [amountLabel,total],[unitsLabel,tokenNumber(o.quantity,10)+" $"+demoMarkets[f.id].symbol],
      o.side&&["成交均价",cashAmount(roundTo(o.amount/o.quantity))+" / 枚"],
      sell&&Number.isFinite(o.realized)&&["卖出部分本金",accessMoney(roundTo(o.amount-o.realized))],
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

function tradeFilters(rows){
  const coins=new Set(rows.filter(r=>r.o.side).map(r=>r.f.id));
  if(!coins.size)return "";
  return `<div class="trade-filters" hidden>
    <select name="tradeCoin" aria-label="按剧币筛选"><option value="">全部剧币</option>
      ${[...coins].map(id=>`<option value="${htmlText(id)}">$${htmlText(demoMarkets[id].symbol)}</option>`).join("")}
    </select>
    <select name="tradeSide" aria-label="按买卖和盈亏筛选">
      <option value="">全部买卖</option><option value="buy">买入</option><option value="sell">卖出</option>
      <option value="gain">盈利卖出</option><option value="loss">亏损卖出</option>
    </select>
  </div>`;
}
function walletOrders(filmId){
  const rows=book.orders.flatMap((o,index)=>{
    if(filmId&&o.id!==filmId)return [];
    const f=films.find(item=>item.id===o.id);
    return f?[{o,f,index,type:orderType(o,f)}]:[];
  }).sort((a,b)=>b.o.time-a.o.time||b.index-a.index);
  if(filmId && !rows.length)return '<p class="sf-note">暂无本叙事的交易记录</p>';
  const filters=filmId?"":walletFilters("按订单状态筛选",orderLabels,rows.map(row=>row.type))+tradeFilters(rows);
  const totals=tradeSummary(rows.map(r=>r.o));
  return `<div class="sf-stack order-list">${filters}
    ${totals?`<div class="order-stats" aria-live="polite">${totals}</div>`:""}
    ${rows.map(({o,f,type,index})=>walletOrder(o,f,type,index)).join("")||
      `<p>暂无交易记录</p><a class="text-button" ${routeLink("watch-list")}>浏览叙事 ${icon("right")}</a>`}
    <p class="order-empty" role="status" hidden>暂无符合条件的买卖记录</p></div>`;
}
function filterOrders(list,filter){
  const controls=list.querySelector(".trade-filters");
  const trading=filter==="trade";
  if(controls)controls.hidden=!trading;
  const coin=trading?controls?.querySelector("[name=tradeCoin]").value:"";
  const side=trading?controls?.querySelector("[name=tradeSide]").value:"";
  const visible=[];
  for(const row of list.querySelectorAll("[data-order-index]")){
    const o=book.orders[row.dataset.orderIndex];
    const matches=(!coin||o.id===coin)&&(!side||side===o.side||o.side==="sell"&&side===pnlClass(o.realized));
    row.hidden=filter!=="all"&&(filter!==row.dataset.walletKind||!matches);
    if(!row.hidden)visible.push(o);
  }
  const stats=list.querySelector(".order-stats");
  if(stats){
    stats.innerHTML=tradeSummary(visible);
    stats.hidden=!stats.firstElementChild;
  }
  list.querySelector(".order-empty").hidden=!trading||visible.length>0;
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
  return `<div class="sf-stack">${renderWalletStoryNodes()}${settlementGuide()}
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
    direction:pnlClass(profit),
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
function assetDetail(f,showTrades){
  const a=account(f), m=demoMarkets[f.id], info=positionInfo(f);
  const backed=Object.entries(a.support).filter(([,n])=>n>0);
  const list=backed.length?publicSeries(f):[];
  const trade=!isPresale(f)&&!f.localProject;
  const limits=positionLimits(a);
  const summary=tradeSummary(book.orders.filter(o=>o.id===f.id));
  const value=m.caps?money(a.units*curvePriceAt(m.caps,0)):"暂无报价";
  openSheet("$"+m.symbol+" · 持仓",`<div class="sf-stack holding-detail">
    <div class="holding-title"><img src="${htmlText(f.cover)}" alt="">${htmlText(f.title)}</div>
    <div class="balance-pair">
      <span>持仓市值<strong>${value}</strong></span>
      <span>浮动盈亏 · 未扣费<strong class="pos-change ${info.direction}">${info.change}${info.rate?`<small class="pnl-rate">${info.rate}</small>`:""}</strong></span>
    </div>
    ${detailRows([["持仓数量",tokenNumber(a.units,10)+" 枚"],["剩余购入本金",info.basis],
      a.cost!==null&&a.units&&["平均购入成本",cashAmount(roundTo(a.cost/a.units))+" / 枚"]].filter(Boolean))}
    ${summary?`${summary}<button class="text-button" id="holding-trades">查看买卖记录 ${icon("right")}</button>`:""}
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
  const orders=sheet.querySelector("#holding-trades");
  if(orders)orders.onclick=()=>{sheet.close();showTrades(f.id);};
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
  bindIncomeFilters(main.querySelector("#wallet-nodes"));
  for(const group of main.querySelectorAll(".wallet-filters")){
    const list=group.parentElement;
    const buttons=group.querySelectorAll("button");
    for(const button of buttons)button.onclick=()=>{
      const filter=button.dataset.walletFilter;
      for(const b of buttons)b.setAttribute("aria-pressed",String(b===button));
      if(list.classList.contains("order-list"))return filterOrders(list,filter);
      for(const row of list.querySelectorAll("[data-wallet-kind]")){
        row.hidden=filter!=="all" && filter!==row.dataset.walletKind;
      }
    };
  }

  const orders=main.querySelector("#wallet-orders .order-list");
  const controls=orders.querySelector(".trade-filters");
  if(controls)controls.onchange=()=>filterOrders(orders,"trade");
  function showTrades(id){
    showTab(2);
    controls.querySelector("[name=tradeCoin]").value=id;
    controls.querySelector("[name=tradeSide]").value="";
    const button=orders.querySelector('[data-wallet-filter="trade"]');
    button.click();
    button.focus({preventScroll:true});
    main.querySelector(".wallet-tabs").scrollIntoView({block:"center"});
  }
  main.querySelectorAll("[data-asset-id]").forEach(b=>b.onclick=()=>assetDetail(filmStates.get(b.dataset.assetId).film,showTrades));
  main.querySelectorAll("[data-story-id]").forEach(link=>link.onclick=()=>selectEdition(filmStates.get(link.dataset.storyId).film,+link.dataset.storyEdition));
  const tabs = ["wallet-positions", "wallet-nodes","wallet-orders"].map((id) => ({
    button: main.querySelector("#" + id + "-tab"),
    panel: main.querySelector("#" + id)
  }));
  function showTab(index) {
    const hash = ["#wallet","#wallet/revenue","#wallet/orders"][index];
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
  else if(activePage.revenue||history.state?.walletTab===1)showTab(1);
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
