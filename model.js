"use strict";

// One local wallet. Narrative-level balances stay separate from each edition's working copy.
const trainId = "after-last-train";
const modelKey = "storyfun-model-021";
const book = readLocal(modelKey, { accounts:{}, sales:{}, orders:[], requests:[], credits:[], box:{}, choices:{}, support:[], receipts:[] });
const phaseExamples = {
  ...Object.fromEntries(earlyReleases.map(({id,sale,plans})=>[id,{...sale,sampleCrew:plans[0][1]}])),
  "celsius-freeze": {status:"verification", base:108000, min:100000, date:"1 月 12 日 20:00", approved:true, sampleCrew:"青禾剧组"},
  "quadriga-ledger": {status:"verification", base:96400, min:80000, date:"1 月 14 日 20:00", approved:true, sampleCrew:"寻迹剧组", sampleReview:true},
  "circle-weekend": {status:"verification", base:150000, min:120000, date:"1 月 16 日 20:00", sampleCrew:"时针剧组", complete:true},
  "dune-post-office": {status:"presale", base:84320, min:100000, date:"1 月 18 日 20:00"},
  "paper-moon": {status:"presale", approved:true, base:129600, min:120000, date:"1 月 20 日 20:00"},
  "borrowed-wind": {status:"announced", base:0, min:90000, date:"2 月 10 日 20:00"},
  "shapella-exit": {status:"refund", base:126000, min:100000, complete:false, date:"12 月 18 日 20:00"},
  "ico-notice": {status:"refund", base:84000, min:100000, complete:true, date:"12 月 16 日 20:00"},
  "norway-power": {status:"refund", base:52000, min:100000, complete:false, date:"12 月 14 日 20:00"},
  "spring-repair-station": {status:"refund", base:52400, min:80000, reason:"预售票房未达标", date:"12 月 12 日 20:00"}
};
const phaseNames = {announced:"已定档",presale:"预售中",verification:"待核验",open:"已开盘",refund:"已退款"};
const money = n => usdFormatter.format(n);
const roundTo = n => Math.round(n*1e10)/1e10;
function persistModel() {
  if(!writeLocal(modelKey,book)) notify("存储空间不足，本次更改仅保留在当前页面");
}
function saleFor(film){
  const sale=book.sales[film.id] ?? phaseExamples[film.id];
  if (!sale) return;
  // Only an explicit presale cutoff ends subscriptions. The published verification
  // date, hitting the funding goal and platform approval do not close a sale.
  const ended=sale.status==="presale" && Number.isFinite(sale.presaleEndsAt) && Date.now()>=sale.presaleEndsAt;
  return ended ? {...sale,status:"verification"} : sale;
}
// Shared gate for all stages without an open market, including closed refunds.
function isPresale(film){return saleStage(film) !== "open";}
function account(film){return book.accounts[film.id];}
function available(film){
  return liquidUnits(account(film));
}
function liquidUnits(a){
  return Math.max(0,roundTo(a.units-a.locked-a.bond));
}
// Describe the existing demo limits. A support allocation is part of the unlocked
// balance, but the current demo cannot sell ANY of this position after supporting.
function positionLimits(a){
  const unlocked=liquidUnits(a);
  const backed=Object.values(a.support).reduce((sum,n)=>sum+n,0);
  const free=Math.max(0,unlocked-backed);
  const mixed=a.lots>1 || a.cost===null;
  const quoteOnly=backed>0 || (mixed && unlocked<a.units);
  const wholeOnly=mixed && !quoteOnly && a.units>0;
  let reason="";
  if(backed>0)reason=`已支持剧集 ${tokenNumber(backed,10)} 枚，该叙事全部持仓暂停卖出，仅可查看报价。`;
  else if(quoteOnly)reason="购入成本待核对，暂不支持部分卖出。持仓中有锁定数量，目前仅可查看报价。";
  else if(wholeOnly)reason=a.lots>1?"多笔购入的成本待核对，部分卖出仅显示报价。选择「全部」可卖出全部持仓。":"持仓成本待核对，部分卖出仅显示报价。选择「全部」可卖出全部持仓。";
  else if(!unlocked && a.units)reason="全部持仓已锁定，暂无可卖数量。";
  return {unlocked,backed,free,quoteOnly,wholeOnly,reason};
}
function purchaseNotice(a){
  if(!a.units)return "购入本金满 $5 可观影，手续费另计。";
  if(a.lots>1 || a.cost===null)return "持仓成本待核对，暂不支持部分卖出。";
  return "追加买入后，持仓本金和浮动盈亏将显示为待核对，暂不支持部分卖出。";
}
function openingMarket(film){
  const sale=saleFor(film);
  if(sale?.status!=="open")return;
  // No curve parameters are assumed. Newly opened examples only have an opening quote.
  const caps=[sale.base/1e6,sale.base/1e6];
  caps.openPrice=salePrice(film);
  caps.units=roundTo(sale.base/caps.openPrice);
  demoMarkets[film.id].caps=caps;
}
// These single-lot trades explain existing demo positions. They are already
// included in the opening cash balance, not new payments or creator receipts.
function sampleTrades(){
  // Story, purchase day in December, initial quantity, then [day, quantity, execution price].
  const examples=[
    [trainId,2,3000000,[[12,200000,.0085],[26,300000,.019]]],
    ["fog-harbor",4,1000000,[[14,100000,.0124],[25,50000,.0056]]],
    ["sunday-lost-and-found",9,1500000,[[23,300000,.0036]]],
    ["ninth-window",10,500000,[[17,80000,.0145]]],
    ["long-day-observatory",13,2100000,[[16,100000,.0028]]],
    ["silent-bronze-bell",15,520000,[[16,20000,.012]]],
    ["snow-beyond-the-hill",17,1000000,[[18,89000,.007]]]
  ];
  if(ftxSession)examples.push([ftxId,6,1000000,[[22,200000,.0045]]]);
  const history=[];
  for(const [id,day,quantity,sales] of examples){
    const a=book.accounts[id];
    if(!a||a.lots!==1||a.cost===null||book.sales[id]||book.orders.some(o=>o.id===id)||
      demoPurchases.some(o=>o.filmId===id))continue;
    const buy=tradeQuote("buy",quantity*.01,.01);
    const lot={units:buy.quantity,cost:buy.principal,lots:1};
    const entry=(q,d,realized=null)=>({
      id,side:q.side,time:Date.UTC(2026,11,d,q.side==="buy"?1:8,25),
      amount:q.principal,fee:q.fee,quantity:q.quantity,
      balanceAfter:lot.units,costAfter:lot.cost,realized
    });
    const trades=[entry(buy,day)];
    for(const [d,units,price] of sales){
      const q=tradeQuote("sell",units,price);
      const {remaining,cost}=sellImpact(lot,units,0);
      const realized=roundTo(q.principal-(lot.cost-cost));
      lot.units=remaining;
      lot.cost=cost;
      trades.push(entry(q,d,realized));
    }
    if(lot.units===a.units&&lot.cost===a.cost)history.push(...trades);
  }
  return history;
}
// Existing orders (including a sale down to zero) always take precedence.
function addWalletExamples(){
  const examples=[
    ["norway-power",30,"12-05"], ["ico-notice",60,"12-07"], ["shapella-exit",120,"12-09"],
    ["treasury",500,"12-11"], ["listing",1250,"12-12"], ["bybit",2400,"12-13"], ["bid",3200,"12-14"],
    ["circle-weekend",20,"12-19"], ["quadriga-ledger",80,"12-20"], ["celsius-freeze",200,"12-21"],
    ["pyusd",20,"12-22"], ["dencun",50,"12-23"], ["halving",100,"12-24"]
  ];
  const history=[];
  for(const [id,amount,date] of examples){
    const f=films.find(item=>item.id===id), a=book.accounts[id];
    if(!f || !a || book.sales[id] || book.orders.some(o=>o.id===id))continue;
    if(a.units || a.lots || a.cost!==0 || a.locked || a.bond || a.proven || Object.values(a.support).some(Boolean))continue;
    const market=demoMarkets[id], price=salePrice(f);
    const status={presale:"held",verification:"held",refund:"refund",open:"issued"}[saleStage(f)];
    if(!status || !price || (status==="issued" && !market.opening))continue;
    const {fee,quantity}=presaleQuote(price,amount);
    history.push({id,time:Date.parse("2026-"+date+"T10:30:00+08:00"),amount,fee,quantity,status});
    if(status==="issued"){
      Object.assign(a,{units:quantity,cost:amount,lots:1});
      market.balance=quantity;
    }
  }
  history.push(...sampleTrades());
  book.orders.unshift(...history.sort((a,b)=>a.time-b.time));
}
function setupWallet(){
  for(const film of projectFilms){
    openingMarket(film);
    const m=demoMarkets[film.id];
    const early=isPresale(film);
    const legacy=demoPurchases.some(x=>x.filmId===film.id);
    const demo=ftxSession&&film.id===ftxId;
    const rehearsal=marketSession&&marketDramas[film.id];
    const units=rehearsal?m.editMinimum+300000:demo?800000:early&&!legacy ? 0 : m.balance;
    const locked=rehearsal||demo||[trainId,"fog-harbor"].includes(film.id)?6000:0;
    const a=book.accounts[film.id] ??= {
      units,locked,bond:0,days:locked?90:0,snapshot:locked/2,
      // Only pre-defined single lots carry a known cost. No reconstruction from a past market value.
      cost:legacy?null:units*.01,lots:units?1:0,support:{}
    };
    m.balance=a.units;
  }
  addWalletExamples();
  book.cash ??= demoWallet.ethBalance*demoEthInUsd;
  demoWallet.ethBalance=book.cash/demoEthInUsd;
}
function viewingCost(film){return walletIsConnected()?account(film).cost:null;}
function mayWatch(film){return !isPresale(film) && (viewingCost(film)>=5||walletIsConnected()&&account(film).proven);}
function accessMoney(n) {
  // Prevent a sub-cent shortfall from displaying as an attained threshold.
  return n>0 && n<5 && (money(n)===money(5)||money(n)===money(0)) ? cashAmount(n) : money(n);
}
function gateMessage(film){
  const cost=viewingCost(film);
  if(!walletIsConnected())return "连接钱包核验观影资格";
  if(saleStage(film)==="refund")return "未开盘，预售款已原路退回";
  if(saleStage(film)==="announced")return "已定档，尚未开始预售";
  if(saleStage(film)==="verification")return "待核验，预购款仍在托管中";
  if(isPresale(film))return "剧币尚未交付，预售订单不计入持仓";
  if(cost===null)return account(film).proven?"已达观影门槛 · 本金待核对":"持仓成本待核对，暂无法确认观影资格";
  return `剩余本金 ${accessMoney(cost)} · ${cost>=5?"剧集均可看":"观影还差 "+accessMoney(roundTo(5-cost))}`;
}
function watchGate(state,resume){
  const f=state.film;
  if(!walletIsConnected())return showWalletConnect(resume);
  const quote=!isPresale(f) && !account(f).units && demoMarkets[f.id]?.caps
    ? tradeQuote("buy",5,curvePriceAt(demoMarkets[f.id].caps,0)) : null;
  const direct=quote && quote.payment<=book.cash && Number.isFinite(quote.quantity);
  openSheet("观影资格",`<div class="sf-stack"><h3>${htmlText(seriesName(state))}</h3>
    <b>${gateMessage(f)}</b>
    <p>持有 $${demoMarkets[f.id].symbol} 的购入本金满 $5 可看本叙事的全部已开放剧集。观看不扣币，费用和涨跌不影响资格。</p>
    ${!isPresale(f)&&account(f).units?'<p>多笔购入的成本规则待定，追加购买暂不能保证恢复资格。</p>':""}
    ${direct?`<button type="button" class="button primary" id="watch-buy">买入并观看 · 实付 ${cashAmount(quote.payment)}</button>`:""}
    <a class="button ${direct?"outline":"primary"}" ${storySectionLink(f,isPresale(f)?"trade":"trade/watch")}>${isPresale(f)?"查看发行进度":"前往交易区"}</a></div>`);
  if(direct) sheet.querySelector("#watch-buy").onclick=()=>confirmTrade(f,quote,resume);
}
// 每个叙事独立取剧名。切换到同一叙事下的另一部剧后，首部片名仍从叙事目录读取。
function editionNames(film) {
  const primary=films.find(item=>item.id===film.id) || film;
  return [primary.seriesTitle || "原版", ...(extraSeries[film.id] || []).map(item=>item.title)];
}
// 旧记录用展示名保存支持对象。只更新界面上的片名，原订单和分配快照不变。
const previousSeriesNames = {
  "after-last-train": ["末班之后","失踪乘客簿","请别挂断"],
  "fog-harbor": ["雾港信号"],
  "sunday-lost-and-found": ["周日寄存处"],
  "ninth-window": ["第九扇窗"],
  "long-day-observatory": ["长昼观测站"],
  "borrowed-wind": ["借风的人"],
  "paper-moon": ["纸月亮"],
  "dune-post-office": ["沙海邮局"],
  "silent-bronze-bell": ["铜铃未响"],
  "snow-beyond-the-hill": ["山那边还在下雪"],
  "spring-repair-station": ["春日维修站"]
};
const previousMarketSeries = {
  "fog-harbor":"迟到的货轮",
  "sunday-lost-and-found":"妈妈的保单",
  "ninth-window":"九楼的三个房主",
  "borrowed-wind":"跑一趟亏三百",
  "silent-bronze-bell":"最后一箱银子",
  "snow-beyond-the-hill":"爸的养老钱",
  "spring-repair-station":"停机倒计时"
};
function seriesRecordName(id,name){
  const film=films.find(f=>f.id===id);
  if(!film)return name;
  const old=id===trainId?["平行时空版","检票员版","悬疑原版"]:["原版"];
  const prior=id===trainId?["最后一笔提现","提现白名单","假客服来电"]:[];
  const slot=Math.max(previousMarketSeries[id]===name?0:-1,old.indexOf(name),prior.indexOf(name),previousSeriesNames[id]?.indexOf(name)??-1);
  return editionNames(film)[slot]||name;
}
function editionName(state){
  const title=seriesName(state);
  return state.compiled||hasChapterBallots(state.film)?title+" · 第 "+episodeNo(state)+" 集":title;
}
function selectEdition(film,index){
  const state=editions.get(film.id)[index];
  if(!state)return;
  book.choices[film.id]=index;
  filmStates.set(film.id,state);
  persistModel();
}
function editionPicker(state){
  const {film,edition}=state;
  if(!film.topic)return "";
  const titles=publicSeries(film);
  const parts=chapterList(state);
  const tabs=titles.length>1 ? `<div class="sf-tabs" aria-label="选择剧集">${titles.map(item=>`<button data-edition="${item.edition}" aria-pressed="${seriesKey(item)===seriesKey(state)}">${htmlText(seriesName(item))}</button>`).join("")}</div>` : `<b>${htmlText(seriesName(state))}</b>`;
  const chapters=parts.length>1?`<div class="sf-tabs studio-parts" aria-label="选择集数">${parts.map(p=>`<button data-edition="${p.edition}" aria-pressed="${edition===p.edition}">第 ${episodeNo(p)} 集 <span>${htmlText(episodeTitle(p))}</span></button>`).join("")}</div>`:"";
  return `${topicRules(film)}<section class="sf-editions">${tabs}${chapters}<p>${htmlText(state.chapterIntro||film.teaser)}</p>${ftxWork(state)}</section>`;
}
function mountEdition(state){
  const el=main.querySelector(".crew-toolbar");
  if(!el)return;
  el.insertAdjacentHTML("beforebegin",editionPicker(state));
  const addPitch=main.querySelector("#add-pitch");
  if(addPitch)addPitch.onclick=()=>proposalDialog(state,null,episodeCase(state).sourceNode);
  main.querySelectorAll("[data-edition]").forEach(b=>b.onclick=()=>{
    selectEdition(state.film,Number(b.dataset.edition));
    if(hasChapterBallots(state.film)){
      const hash=studioChapterPath(filmStates.get(state.film.id));
      history.replaceState(history.state,"",hash);
      activePage=resolveRoute(hash);
    }
    const y=scrollY;
    renderPage(activePage,false);
    window.scrollTo(0,y);
  });
}
function completedViewing(video){
  const ranges=video.played;
  return Number.isFinite(video.duration) && video.duration>0 && ranges.length===1 && ranges.start(0)<.12 && ranges.end(0)>=video.duration-.12;
}
function recordCompletion(state,id,video){
  if(!completedViewing(video)||!mayWatch(state.film)||state.rehearsal)return;
  const clip=state.saved[id]?.asset;
  if(!clip)return;
  const key=[demoWallet.address,"example-period",state.edition,id,clip,state.elections[id]?.current?.version??"original"].join(":");
  if(state.plays[key])return;
  // Before crew samples were added, these same original clips had no version index.
  if(hasChapterBallots(state.film)&&state.production[id]?.versions[state.elections[id]?.current?.version]?.ftxSample
    && state.plays[key.replace(/:\d+$/,":original")])return;
  state.plays[key]={node:id,count:1,complete:true,credits:publishedCredits(state,id),version:state.elections[id]?.current?.version};
  book.box[state.film.id] ??= {first:id,time:Date.now()};
  persistModel();
  writeLocal(state.storage.plays,state.plays);
}
function saveDraft(state){
  state.draftBase=structuredClone(state.draft);
  return writeLocal(state.storage.story,state.draftBase);
}
function updateBalance(f){
  demoMarkets[f.id].balance=account(f).units;
  demoWallet.ethBalance=book.cash/demoEthInUsd;
  persistModel();
  renderPage(activePage,false);
}
function transactionResult(f,q,intent,realized) {
  const buy=q.side==="buy", symbol=demoMarkets[f.id].symbol;
  const studio=projectEditAccess(f).canEdit;
  const watch=mayWatch(f)&&routes.has(routeHash("player",f));
  const actions={
    watch:watch?`<button data-next="watch">继续观看</button>`:"",
    create:studio?`<a data-next="create" ${routeLink("studio-detail",f)}>进入共创</a>`:"",
    support:`<a data-next="support" href="#vote/support/${f.id}" data-route>支持剧集</a>`,
    lock:`<button data-next="lock">管理锁仓</button>`
  };
  const next=[...new Set([intent,"watch","create","support","lock"])].map(key=>actions[key]).filter(Boolean);
  openSheet(buy?"买入成功":"卖出成功",`<div class="sf-stack trade-result">
    <h3>${buy?"买入":"卖出"} ${tokenNumber(q.quantity,10)} $${symbol}</h3>
    ${detailRows([[buy?"实际支付":"实际收到",cashAmount(buy?q.payment:q.net)],["当前持仓",tokenNumber(account(f).units,10)+" $"+symbol],
      !buy&&["已实现盈亏 · 未扣费",tradePnl(realized)]].filter(Boolean))}
    <p>${gateMessage(f)} · ${studio?"可参与共创":"共创持仓未达标"}</p>
    ${buy?`<div class="trade-next">${next.join("")}</div>`:""}
    <a class="text-button" href="#wallet/orders" data-route>查看交易记录 ${icon("right")}</a></div>`);
  const play=sheet.querySelector('[data-next="watch"]');
  if(play)play.onclick=()=>playEpisode(latestEpisode(f));
  const lock=sheet.querySelector('[data-next="lock"]');
  if(lock)lock.onclick=()=>lockDialog(f);
}

function confirmTrade(f,q,afterTrade){
  const symbol=demoMarkets[f.id].symbol;
  tradeConfirmation({title:f.title, symbol, ledger:book, position:account(f), minimum:demoMarkets[f.id].editMinimum,
    canTrade:()=>walletIsConnected()&&!isPresale(f),
    onTrade(creators,realized){
      const position=account(f);
      book.orders.push({id:f.id,side:q.side,time:Date.now(),amount:q.principal,fee:q.fee,quantity:q.quantity,
        balanceAfter:position.units,costAfter:position.cost,realized,receipt:recordCreatorFee(f,creators,"交易手续费")});
      const intent=activePage.tradeIntent;
      if(intent){
        const url=routeHash("watch-detail",f)+"/trade";
        history.replaceState(history.state,"",url);
        activePage=resolveRoute(url);
      }
      updateBalance(f);
      if(afterTrade && mayWatch(f))return afterTrade();
      if(!activePage.section)focusStorySection({section:"trade"});
      transactionResult(f,q,intent,realized);
    }
  },q);
}

function sellImpact(a,quantity,minimum) {
  const remaining=roundTo(a.units-quantity);
  const cost=!remaining?0:(a.cost===null||a.lots>1)?null:roundTo(a.cost*remaining/a.units);
  const losesWatch=(a.cost>=5||a.proven)&&cost!==null&&cost<5;
  const losesStudio=a.units>=minimum&&remaining<minimum;
  return {remaining,cost,losesWatch,losesStudio};
}
function sellPreview(a,quantity,minimum) {
  const {remaining,cost,losesWatch,losesStudio}=sellImpact(a,quantity,minimum);
  if(remaining<0)return "";
  const watch=cost===null?"待核对":cost>=5?"可看":losesWatch?"将失去资格":"未达标";
  return `<div class="sell-impact"><b>卖出后</b><span>剩余 ${tokenNumber(remaining,10)} 枚</span>
    <span>观影</span><strong class="${losesWatch?"trade-error":""}">${watch}${cost===null?"":" · 本金 "+accessMoney(cost)}</strong>
    ${minimum?`<span>共创</span><strong class="${losesStudio?"trade-error":""}">${remaining>=minimum?"达标":losesStudio?"将暂停共创":"未达标"}</strong>`:""}
    ${losesWatch?'<small>下次观看前需重新满足 $5 本金门槛。</small>':""}
    ${losesStudio?'<small>暂停新提案和投稿，已有草稿、署名与已确认的分账保留。</small>':""}</div>`;
}
function tradeConfirmation({title,symbol,ledger,position:a,minimum,canTrade,onTrade},q){
  const buy=q.side==="buy";
  const creators=roundTo(q.fee*.7);
  const {remaining,cost:remainingCost}=sellImpact(a,q.quantity,minimum);
  openSheet(buy?"确认买入":"确认卖出",`<div class="sf-stack trade-confirm">
    <h3>${htmlText(title)}</h3>
    ${detailRows([["数量",tokenNumber(q.quantity,10)+" $"+symbol],["成交额",cashAmount(q.principal)],["手续费 · 1%",cashAmount(q.fee)],[buy?"实际支付":"实际收到",cashAmount(buy?q.payment:q.net)]])}
    ${buy?"":sellPreview(a,q.quantity,minimum)}
    <p${buy&&a.units?' class="trade-notice"':""}>${buy?purchaseNotice(a):"普通卖出不退预售创作费。"}</p>
    <details><summary>手续费去向</summary><p>创作者 ${cashAmount(creators)}，平台 ${cashAmount(roundTo(q.fee-creators))}。</p></details>
    <button class="button primary" id="execute">确认模拟${buy?"买入":"卖出"} · ${cashAmount(buy?q.payment:q.net)}</button></div>`);
  sheet.querySelector("#execute").onclick=event=>{
    if(!canTrade() || (buy?q.payment>ledger.cash:q.quantity>liquidUnits(a)||remainingCost===null||Object.values(a.support).some(Boolean)))return;
    event.currentTarget.disabled=true;
    const realized=buy||a.cost===null||remainingCost===null?null:roundTo(q.principal-(a.cost-remainingCost));
    if(buy){
      // Preserve already proven access. Do not estimate a mixed-lot basis.
      if(!a.units){a.cost=q.principal;a.lots=1;a.proven=false;}
      else{a.proven=!!(a.proven||a.cost>=5||q.principal>=5);a.cost=null;a.lots++;}
      a.units=roundTo(a.units+q.quantity);
    }else{
      a.cost=remainingCost;
      a.units=remaining;
      if(!remaining){a.lots=0;a.proven=false;}
    }
    ledger.cash=roundTo(ledger.cash+(buy?-q.payment:q.net));
    onTrade(creators,realized);
  };
}
function detailRows(rows){
  return `<dl class="sf-rows">${rows.map(([key,value])=>`<div><dt>${htmlText(key)}</dt><dd>${htmlText(String(value))}</dd></div>`).join("")}</dl>`;
}
function salePrice(film) {
  // Only the published examples have an opening price. Older demo sales used $0.01.
  return saleFor(film)?.price ?? demoMarkets[film.id]?.opening?.price ?? (phaseExamples[film.id] || film.id === trainId ? .01 : null);
}

function saleStage(film) {
  return saleFor(film)?.status ?? "open";
}

function releaseSteps(status) {
  const step = { announced:0, presale:1, verification:2, open:3, refund:3 }[status];
  const refunded = status === "refund";
  const verification = refunded ? "核验失败" : status === "open" ? "核验通过" : "待核验";
  const labels = ["定档", "预售与制作", verification, step < 3 ? "开盘或退款" : refunded ? "已退款" : "开盘交易"];
  return `<ol class="release-steps" aria-label="发行进度">${labels.map((title,i)=>{
    if (i===2 && refunded) return `<li class="failed">${icon("close")}${title}</li>`;
    if (i<step) return `<li class="passed">${icon("check")}${title}</li>`;
    return `<li${i===step ? ' aria-current="step"' : ""}>${title}</li>`;
  }).join("")}</ol>`;
}

function verificationProgress(sale) {
  if (sale.base<sale.min) return "截止票房未达标";
  if (sale.complete) return "整剧已上架，等待核验";
  return sale.sampleReview||sale.dramaReview ? "整剧审核中" : "首期剧集制作中";
}

// Old refunds may have only a recorded reason. Never guess the delivery result.
function refundSummary({base,min,complete,reason}, compact=false) {
  if (complete==null) return htmlText(reason || "未通过开盘核验");
  const checks = [
    [base>=min, base>=min ? "票房达标" : "票房未达标"],
    [complete, complete ? "整剧已按时审核上架" : "整剧未按时审核上架"]
  ];
  if (!compact) return checks.map(([,label])=>label).join("，");
  return checks.map(([ok,label])=>`<span class="refund-check ${ok?"met":"failed"}">${icon(ok?"check":"close")}${label}</span>`).join("");
}

// A sub-dollar shortfall must not round up to a displayed 100%.
function ticketProgress(base,min) {
  const pct=100*base/min;
  return tokenNumber(base<min?Math.min(99.99,pct):pct,2);
}

function saleCard(f) {
  const sale = saleFor(f);
  const live = sale.status === "presale";
  const following=!!book.saleReminders?.[f.id];
  const progressLabel=live?(sale.base>=sale.min?"已达标 · ":"还差 "+money(sale.min-sale.base)+" · "):"票房 ";
  return `<div class="sf-offer"><span class="token-symbol">剧币 $${demoMarkets[f.id].symbol}</span>
    ${live || sale.status==="verification" ? `<div class="sale-meter"><span>${live?(following?"已开售 · ":"")+"预售票房 "+money(sale.base):verificationProgress(sale)}</span><b>${progressLabel}${ticketProgress(sale.base,sale.min)}%</b></div>
    <progress aria-label="最低预售票房达成进度" value="${Math.min(sale.base, sale.min)}" max="${sale.min}"></progress>` :
    `<p>${sale.status === "refund" ? refundSummary(sale,true) : (following?"已关注 · ":"预计开盘 · ") + sale.date}</p>`}</div>`;
}

function releaseLink(film) {
  const action = {announced:"查看定档信息", presale:"参与预售", verification:"查看核验进度", refund:"查看退款结果", open:"剧币交易"};
  return `<a class="trade-link" ${storySectionLink(film,"trade")}>${action[saleStage(film)]} · $${demoMarkets[film.id].symbol}${icon("right")}</a>`;
}

function cashAmount(value) {
  // Keep sub-cent fees visible in quotes, confirmations and receipts.
  return value.toLocaleString("en-US", {style:"currency", currency:"USD", maximumFractionDigits:10});
}

function orderTotals(orders) {
  return orders.reduce((sum, o) => ({
    amount:roundTo(sum.amount + o.amount), fee:roundTo(sum.fee + o.fee), quantity:roundTo(sum.quantity + o.quantity)
  }), {amount:0, fee:0, quantity:0});
}

function presaleProduction(film){
  if(!film)return "";
  const confirmed=plansFor(film).filter(p=>p.approved);
  const crews=new Set(confirmed.map(p=>p.crewId||p.group));
  return `<button type="button" class="presale-cast" data-plans>
    <span>${icon("people")}参与制作</span><strong>${crews.size} 个剧组 · ${confirmed.length} 部剧集 ${icon("right")}</strong></button>`;
}
function releaseCriteria({base,min,complete,status,sampleReview,dramaReview}) {
  const final = status==="refund";
  const checks = [[base>=min,"最低预售票房 "+money(min),status==="verification"?"未达标":"待达标"]];
  // Some older refunds only record the shortfall. Don't infer an editorial failure.
  if (!final || complete!=null) checks.push([complete,final?"至少一部整剧按时审核上架":"至少一部整剧审核上架",sampleReview||dramaReview?"审核中":"待上架"]);
  return `<div class="launch-criteria">
    <b>${final?"核验结果":"开盘条件"}</b>
    ${checks.map(([ok,label,pending])=>{
      const failed = final && !ok;
      return `<div class="${ok?"met":failed?"failed":""}"><span>${ok?icon("check"):failed?icon("close"):"○"}</span>${label}<small>${ok?"已达标":failed?"未达标":pending}</small></div>`;
    }).join("")}
  </div>`;
}

function releaseOverview(sale, price, firstCrewFilm, film) {
  const { base, min, status } = sale;
  const announced = status === "announced", refunded = status === "refund";
  const closed = refunded || status==="verification";
  const goal = base >= min;
  const pool = roundTo(base * .2);
  return `<div class="release-overview${refunded&&!goal?" shortfall":""}">
    ${announced ? `<h3>预售安排</h3>
      ${detailRows([["统一预售价",cashAmount(price)+" / 枚"],["最低预售票房",money(min)]])}` :
    `<div class="sale-meter"><h3>${closed?"截止时预售票房":"预售票房"}</h3>
      <span class="goal-status">${ticketProgress(base,min)}%</span></div>
      <div class="sale-amount">${money(base)}</div>
      <progress aria-label="最低预售票房达成进度" value="${Math.min(base,min)}" max="${min}"></progress>
      <div class="sale-meter sale-goal"><span>最低票房 ${money(min)}</span>
      <span>${goal?"票房已达标":(closed?"差额 ":"还差 ")+money(min-base)}</span></div>
    ${refunded?detailRows([["已退购币本金",money(base)],["已退创作费",cashAmount(pool)],["累计退款",cashAmount(base+pool)]]):
      detailRows([["托管中的创作费",cashAmount(pool)]])}`}
    ${!refunded?presaleProduction(film):""}
    ${announced?"":releaseCriteria(sale)}
    <p>${refunded?"已退本金不计入购币支持额。":announced?"到期时票房和首期整剧上架均达标才开盘，否则全额退款。":
      "核验通过后按预售价交付剧币，否则全额退回本金和创作费。"}</p>
    ${firstCrewFilm ? `<a class="text-button" ${routeLink("studio-detail",firstCrewFilm)}>进入首期制作 ${icon("right")}</a>` : ""}
  </div>`;
}

function saleResult(sale, orders, showOrders, emptyMessage="退款示例　预购本金 $5，另付创作费 $1，两笔合计退回 $6。") {
  if (sale.status === "announced") return `<h3>预售尚未开始</h3>
    <p>预售同价不限量，无免费预留。</p>
    <p>本金另加 20% 创作费，分开托管，开盘后交付剧币。</p>
    ${showOrders?'<button class="button primary" id="sale-reminder">关注开售</button><small>开售后在本机叙事列表提醒</small>':""}`;
  if (sale.status==="verification") {
    const held=orderTotals(orders.filter(o=>o.status==="held"));
    return `<h3>${verificationProgress(sale)}</h3>
      <p>预售已结束，本金和创作费仍由平台托管。开盘前不交付剧币。</p>
      ${held.amount?`<h4>我的预购</h4>
        ${detailRows([["购币本金",cashAmount(held.amount)],["创作费",cashAmount(held.fee)],["合计托管",cashAmount(held.amount+held.fee)],["开盘后交付",tokenNumber(held.quantity)+" 枚"]])}
        <a class="text-button" href="#wallet/orders" data-route>查看我的订单 ${icon("right")}</a>`:""}`;
  }
  const total = orderTotals(orders.filter(o=>o.status==="refund"));
  return `<h3>未开盘 · 已全额退款</h3><p>${refundSummary(sale)}。本次未交付剧币，无需申请退款。</p>
    ${total.amount ? `<h4>我的退款</h4>${detailRows([["购币本金",cashAmount(total.amount)],["创作费",cashAmount(total.fee)],["原路退回",cashAmount(total.amount+total.fee)]])}` :
      `<p>${htmlText(emptyMessage)}</p>`}
    ${showOrders?`<a class="text-button" href="#wallet/orders" data-route>查看我的订单 ${icon("right")}</a>`:""}`;
}

function presaleBox(symbol, price, cash, orders = []) {
  const held = orders.filter(o=>o.status === "held");
  const total = orderTotals(held);
  return `<div class="sf-head"><h3>预购 $${symbol}</h3><span>同价不限量</span></div>
    <div class="sale-price">统一预售价 <strong>${cashAmount(price)}</strong> / 枚</div>
    ${held.length ? `<a class="held-summary" href="#wallet/orders" data-route><span>我的预购 · ${held.length} 笔托管中
      <strong>${cashAmount(total.amount+total.fee)} · 待交付 ${tokenNumber(total.quantity)} 枚</strong></span>${icon("right")}</a>`:""}
    <div class="token-quote-box">
      <div class="token-quote-line"><label for="principal">购币本金</label>
        <span>${cash!==null?"可用 "+cashAmount(cash):"未连接钱包"}</span></div>
      <div class="token-quote-amount"><input type="number" id="principal" min=".01" step=".01" inputmode="decimal" value="5"><strong class="token-quote-unit">USD</strong></div>
    </div>
    <div class="token-presets" aria-label="选择预购本金">${[5,20,50,100].map(n=>`<button type="button" data-presale-amount="${n}">$${n}</button>`).join("")}</div>
    <div id="sale-summary" aria-live="polite"></div>
    <button type="button" class="button primary" id="buy-sale">${cash!==null?"预购 $"+symbol:"连接钱包"}</button>
    <p>仅本金计入票房。开盘前不可卖出，不计入观影和共创持仓。未开盘则全额退回。</p>`;
}

function presaleQuote(price, amount) {
  const fee = roundTo(amount * .2);
  return {amount, fee, quantity:roundTo(amount / price), payment:roundTo(amount + fee)};
}

function presaleConfirmation(title, symbol, price, q, submit) {
  openSheet("确认预购", `<div class="sf-stack trade-confirm">
    <h3>《${htmlText(title)}》 · $${symbol}</h3>
    ${detailRows([["统一预售价",cashAmount(price)+" / 枚"],["购币本金",money(q.amount)],["创作费 · 20%",cashAmount(q.fee)],["合计托管",cashAmount(q.payment)],["开盘后交付",tokenNumber(q.quantity)+" 枚"]])}
    <p>${q.amount>=5?"交付后本笔本金达到观影门槛。":"本笔本金未满 $5 观影门槛。"}开盘后本金进入回购储备，创作费进入共创池。未能开盘则两笔款项全额原路退回。</p>
    <button type="button" class="button primary" id="confirm-presale">确认模拟预购 · ${cashAmount(q.payment)}</button></div>`);
  sheet.querySelector("#confirm-presale").onclick = submit;
}

function confirmPresale(f, q) {
  const symbol = demoMarkets[f.id].symbol;
  presaleConfirmation(f.title, symbol, salePrice(f), q, event => {
    const sale = saleFor(f);
    if(sale?.status!=="presale"){
      renderPage(activePage,false);
      return notify("预售已结束，未扣款");
    }
    if (!walletIsConnected() || !(q.amount>0 && q.payment<=book.cash)) return;
    event.currentTarget.disabled = true;
    book.cash = roundTo(book.cash-q.payment);
    book.sales[f.id] = {...sale, base:roundTo(sale.base+q.amount)};
    book.orders.push({id:f.id, time:Date.now(), amount:q.amount, fee:q.fee, quantity:q.quantity, status:"held"});
    updateBalance(f);
    main.querySelector(".held-summary")?.focus({preventScroll:true});
    main.querySelector(".held-summary")?.scrollIntoView({block:"nearest"});
    notify("已托管 "+cashAmount(q.payment)+"，开盘后交付 "+tokenNumber(q.quantity)+" 枚 $"+symbol);
  });
}

function mountSale(root, f) {
  const host = root.querySelector("[data-token-detail]");
  const sale = saleFor(f), symbol = demoMarkets[f.id].symbol;
  const live = sale.status === "presale";
  const connected = walletIsConnected(), cash = connected ? book.cash : null, price = salePrice(f);
  const orders = connected ? book.orders.filter(o=>o.id===f.id && !o.side) : [];
  host.innerHTML = `<section class="release" data-stage="${sale.status}" aria-label="剧币发行">
    <div class="release-title"><h2>${phaseNames[sale.status]} <span>$${symbol}</span></h2><small>${sale.status==="refund"?"核验结束":sale.status==="announced"?"预计开盘":"开盘核验"} · ${sale.date}</small></div>
    ${releaseSteps(sale.status)}
    <div class="sf-sales">
      ${releaseOverview(sale, price, projectEditAccess(f).canEdit ? f : null, f)}
      <aside class="token-quote sale-order">${live?presaleBox(symbol,price,cash,orders):saleResult(sale,orders,connected||sale.status==="announced")}</aside>
    </div>
  </section>`;
  const jump=host.querySelector("[data-plans]");
  if(jump)jump.onclick=()=>root.querySelector("#plans-participating")?.scrollIntoView({block:"start"});
  const reminder=host.querySelector("#sale-reminder");
  if(reminder){
    const sync=()=>{
      const on=!!book.saleReminders?.[f.id];
      reminder.textContent=on?"已关注开售 · 取消":"关注开售";
      reminder.setAttribute("aria-pressed",String(on));
    };
    reminder.onclick=()=>{
      book.saleReminders??={};
      book.saleReminders[f.id]=!book.saleReminders[f.id];
      persistModel();
      sync();
    };
    sync();
  }
  if (live) bindPresaleForm(host, price, cash, q=>confirmPresale(f,q));
}

function bindPresaleForm(host, price, cash, confirmOrder) {
  const principal = host.querySelector("#principal"), submit = host.querySelector("#buy-sale");
  const form=principal.closest(".token-quote");
  function draw() {
    const q = presaleQuote(price, principal.valueAsNumber);
    const valid = principal.validity.valid && q.amount>0 && Number.isFinite(q.payment);
    const over = cash!==null && q.payment>cash;
    form.querySelector("#sale-summary").innerHTML = valid ?
      detailRows([["开盘后交付",tokenNumber(q.quantity)+" 枚"],["另付创作费 · 20%",cashAmount(q.fee)],["合计托管",cashAmount(q.payment)]]) +
      (over?'<p class="trade-error">余额不足，请减少购币本金。</p>':"") :
      '<p class="trade-error">请输入大于零的本金，最多保留两位小数。</p>';
    submit.disabled = cash!==null && (!valid || over);
    if(cash!==null)submit.textContent=valid?"预购 · 实付 "+cashAmount(q.payment):"请输入预购本金";
    for (const button of form.querySelectorAll("[data-presale-amount]")) {
      button.setAttribute("aria-pressed", String(+button.dataset.presaleAmount===q.amount));
    }
    if (valid && !over) return q;
  }
  for (const button of host.querySelectorAll("[data-presale-amount]")) button.onclick = () => {
    principal.value = button.dataset.presaleAmount;
    draw();
  };
  principal.oninput = draw;
  draw();
  submit.onclick = () => {
    if (cash===null) return connectForQuote("#principal",principal.value);
    const q = draw();
    if (q) confirmOrder(q);
  };
}

function connectForQuote(selector, value, side) {
  showWalletConnect(() => {
    if (side) main.querySelector(`[data-token-side="${side}"]`)?.click();
    const field = main.querySelector(selector);
    if (!field) return;
    field.value = value;
    field.dispatchEvent(new Event("input"));
    main.querySelector(".token-quote")?.scrollIntoView({block:"start"});
  });
}
