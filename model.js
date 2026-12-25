"use strict";

// One local wallet. Narrative-level balances stay separate from each edition's working copy.
const trainId = "after-last-train";
const modelKey = "storyfun-model-021";
const book = readLocal(modelKey, { accounts:{}, sales:{}, orders:[], requests:[], credits:[], box:{}, choices:{}, support:[], receipts:[] });
const phaseExamples = {
  "dune-post-office": {status:"presale", base:84320, min:100000, date:"1 月 18 日 20:00"},
  "paper-moon": {status:"presale", approved:true, base:129600, min:120000, date:"1 月 20 日 20:00"},
  "borrowed-wind": {status:"announced", base:0, min:90000, date:"2 月 10 日 20:00"},
  "spring-repair-station": {status:"refund", base:52400, min:80000, reason:"预售票房未达标", date:"12 月 12 日 20:00"}
};
const phaseNames = {presale:"预售中",announced:"已定档",refund:"已退款",open:"已开盘"};
const money = n => usdFormatter.format(n);
const roundTo = n => Math.round(n*1e10)/1e10;
function persistModel() {
  if(!writeLocal(modelKey,book)) notify("存储空间不足，本次更改仅保留在当前页面");
}
function saleFor(film){return book.sales[film.id] ?? phaseExamples[film.id];}
function isPresale(film){return !!saleFor(film) && saleFor(film).status !== "open";}
function account(film){return book.accounts[film.id];}
function available(film){
  const a=account(film);
  return Math.max(0,roundTo(a.units-a.locked-a.bond));
}
function openingMarket(film){
  const sale=saleFor(film);
  if(sale?.status!=="open")return;
  // No curve parameters are assumed. Newly opened examples only have an opening quote.
  const caps=[sale.base/1e6,sale.base/1e6];
  caps.units=roundTo(sale.base*100);
  demoMarkets[film.id].caps=caps;
}
function setupWallet(){
  for(const film of projectFilms){
    openingMarket(film);
    const m=demoMarkets[film.id];
    const early=isPresale(film);
    const legacy=demoPurchases.some(x=>x.filmId===film.id);
    const units=early&&!legacy ? 0 : m.balance;
    const locked=[trainId,"fog-harbor"].includes(film.id)?6000:0;
    const a=book.accounts[film.id] ??= {
      units,locked,bond:0,days:locked?90:0,snapshot:locked/2,
      // Only pre-defined single lots carry a known cost. No reconstruction from a past market value.
      cost:legacy?null:units*.01,lots:units?1:0,support:{}
    };
    m.balance=a.units;
  }
  book.cash ??= demoWallet.ethBalance*demoEthInUsd;
  demoWallet.ethBalance=book.cash/demoEthInUsd;
}
function viewingCost(film){return walletIsConnected()?account(film).cost:null;}
function mayWatch(film){return !isPresale(film) && (viewingCost(film)>=5||walletIsConnected()&&account(film).proven);}
function gateMessage(film){
  const cost=viewingCost(film);
  if(!walletIsConnected())return "连接钱包核验观影资格";
  if(isPresale(film))return "剧币尚未交付，预售订单不计入持仓";
  if(cost===null&&account(film).proven)return "已满足 5 美元 · 全版本可看";
  if(cost===null)return "持仓成本待核对，多笔购入或转入的成本规则待定";
  return `剩余购入本金 ${money(cost)} · ${cost>=5?"全版本可看":"还差 "+money(5-cost)}`;
}
function watchGate(state,resume){
  const f=state.film;
  if(!walletIsConnected())return showWalletConnect(resume);
  openSheet("观影资格",`<div class="sf-stack"><h3>${gateMessage(f)}</h3>
    <p>持有本故事购入本金满 5 美元的剧币可看全部版本。费用不计入，观看不扣币，市价涨跌不影响资格。</p>
    <a class="button primary" ${storySectionLink(f,"trade")}>${isPresale(f)?"查看预售":"前往交易区"}</a></div>`);
}
const editionTitles=["平行时空版","检票员版","悬疑原版"];
const editionInfo=["跟随林澄，在两条时间线之间寻找弟弟。","从检票员留下的值班记录，追查消失的乘客。","从一通未挂断的电话出发，拼起失踪的真相。"];
function editionNames(film){return film.id===trainId?editionTitles:["原版"];}
function editionName(state){return editionNames(state.film)[state.edition||0];}
function editionStory(film,i){
  const story=structuredClone(film.story);
  if(!i)return story;
  if(i===1){
    Object.assign(story.opening,{title:"检票员的日志",asset:"logbook"});
    story["train-choice"].title="车窗倒影";
    Object.assign(story.choice,{title:"遗失的车票",asset:"light",prompt:"检票员留下了两个线索，你决定先看哪里？",options:[{label:"查值班记录",target:"office-choice"},{label:"走进末班车",target:"train-choice"}]});
    story["train-choice"].options[1]={label:"拨打车票背面的电话",target:"d"};
    story["office-choice"].options[1]={label:"查看停运名单",target:"c"};
  }else{
    story.opening={title:"未挂断的电话",asset:"call"};
    story.choice={title:"最后的目击者",asset:"reflection",prompt:"站台上只剩一盏灯。该相信谁？",options:[{label:"追上倒影",target:"a"},{label:"去值班室找证据",target:"b"}]};
    for(const id of ["train-choice","office-choice","c","d"])delete story[id];
  }
  return story;
}
function selectEdition(film,index){
  const state=editions.get(film.id)[index];
  if(!state)return;
  book.choices[film.id]=index;
  filmStates.set(film.id,state);
  persistModel();
}
function editionPicker(state){
  if(state.film.id!==trainId)return "";
  return `<section class="sf-editions"><div class="sf-tabs" aria-label="选择剧集版本">${editionTitles.map((name,i)=>`<button data-edition="${i}" aria-pressed="${state.edition===i}">${name}</button>`).join("")}</div><p>${editionInfo[state.edition]}</p></section>`;
}
function mountEdition(state,view){
  const el=main.querySelector(view==="studio-detail"?".crew-toolbar":".episodes");
  if(!el)return;
  el.insertAdjacentHTML("beforebegin",editionPicker(state));
  main.querySelectorAll("[data-edition]").forEach(b=>b.onclick=()=>{
    selectEdition(state.film,Number(b.dataset.edition));
    const y=scrollY;
    renderPage(activePage,false);
    window.scrollTo(0,y);
  });
  if(view!=="watch-detail")return;
  const start=main.querySelector("#start-film");

  if(!start)return;
  start.parentElement.insertAdjacentHTML("afterend",`<p class="sf-view-cost">${gateMessage(state.film)} · 观看不扣币</p>`);
  if(state.progress.started && state.progress.current && state.progress.seen.includes(state.progress.current)){
    start.innerHTML=icon("play")+"继续观看";
    start.onclick=()=>navigate(routes.get(routeHash("player",state.film)),false,state.progress.current);
  }
  el.insertAdjacentHTML("beforeend",`<button type="button" class="text-button sf-public" id="public-share">${icon("people")}本集署名与分配表</button>`);
  main.querySelector("#public-share").onclick=()=>publishedSplits(state);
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
function confirmTrade(f,q){
  const buy=q.side==="buy", a=account(f), symbol=demoMarkets[f.id].symbol;
  openSheet(buy?"确认买入":"确认卖出",`<div class="sf-stack">
    <h3>${tokenNumber(q.quantity,8)} $${symbol}</h3>
    ${detailRows([["成交额","$"+tokenNumber(q.principal,8)],["手续费 · 1%","$"+tokenNumber(q.fee,10)],[buy?"实际支付":"实际收到","$"+tokenNumber(buy?q.payment:q.net,10)]])}
    <p>使用演示余额结算。${buy&&a.units?"多笔买入后部分卖出的成本规则待定。":""}手续费不计入观影成本。</p>
    <button class="button primary" id="execute">确认模拟${buy?"买入":"卖出"}</button></div>`);
  sheet.querySelector("#execute").onclick=()=>{
    if(!walletIsConnected()||isPresale(f)|| (buy?q.payment>book.cash:q.quantity>available(f)))return;
    if(buy){
      // Preserve already proven access. Do not estimate a mixed-lot basis.
      if(!a.units){a.cost=q.principal;a.lots=1;a.proven=false;}
      else{a.proven=!!(a.proven||a.cost>=5||q.principal>=5);a.cost=null;a.lots++;}
      a.units=roundTo(a.units+q.quantity);
    }else{
      const left=roundTo(a.units-q.quantity);
      if(left && (a.lots>1||a.cost===null))return;
      a.cost=left?roundTo(a.cost*left/a.units):0;
      a.units=left;
      if(!left){a.lots=0;a.proven=false;}
    }
    book.cash=roundTo(book.cash+(buy?-q.payment:q.net));
    book.orders.push({id:f.id,side:q.side,time:Date.now(),amount:q.principal,fee:q.fee,quantity:q.quantity});
    recordAllocation(f,q.fee*.7,"交易手续费");
    updateBalance(f);
    if(!activePage.section)focusStorySection({section:"trade"});
    notify("交易已记录 · "+gateMessage(f));
  };
}
function detailRows(rows){
  return `<dl class="sf-rows">${rows.map(([key,value])=>`<div><dt>${htmlText(key)}</dt><dd>${htmlText(String(value))}</dd></div>`).join("")}</dl>`;
}
function saleCard(f){
  const sale=saleFor(f);
  return `<div class="sf-offer"><span class="sf-mark">${phaseNames[sale.status]}</span> $${demoMarkets[f.id].symbol}<p>${sale.status==="announced"?"开盘预定 · "+sale.date:"预售票房 "+money(sale.base)}</p></div>`;
}
function mountSale(root,f){
  const host=root.querySelector("[data-token-detail]"), sale=saleFor(f), symbol=demoMarkets[f.id].symbol;
  const live=sale.status==="presale";
  const orders=book.orders.filter(o=>o.id===f.id&&!o.side);
  const held=orders.filter(o=>o.status==="held").reduce((s,o)=>s+o.amount,0);
  host.innerHTML=`<section class="sf-sales">
    <div class="sf-stack"><div class="sf-head"><h2>${phaseNames[sale.status]} · $${symbol}</h2><span>${sale.date}</span></div>
    <h3>预售票房　${money(sale.base)}</h3>
    <progress value="${Math.min(sale.base,sale.min)}" max="${sale.min}"></progress>
    ${detailRows([["最低预售票房",money(sale.min)],["托管创作费",money(sale.status==="refund"?0:sale.base*.2)],["完整版本",sale.complete?"已审核上架":"等待平台验收"],["制作资格",sale.approved?"已获批首期剧组":"首期剧组限定"]])}
    <p>到期同时满足票房达标和至少一个完整版本通过审核才能开盘，否则本金和创作费一并全退。</p>
    ${live&&sale.approved?`<a class="text-button" ${routeLink("studio-detail",f)}>进入首期制作 ${icon("right")}</a>`:""}
    </div><div class="sf-box sf-stack token-quote"><h3>统一预售价　$0.01 / 枚</h3>
    ${live?`<label>购币本金（美元）<input class="sf-input" type="number" id="principal" min=".01" step=".01" inputmode="decimal" value="5"></label>
    <div id="sale-summary"></div>
    <button class="button primary" id="buy-sale">${walletIsConnected()?"确认预购":"连接钱包"}</button>
    <p>同价不限量，无免费预留。${walletIsConnected()?"本人托管中 "+money(held*1.2)+"，开盘后交付。":"托管订单不授予制作资格。"}</p>
    <button class="text-button" id="check-sale">演示开盘核验 ${icon("right")}</button>`:
    `<p>${sale.reason||"已定档，暂未开启预售。"}</p>
    ${orders.map(o=>`<b>已原路退回 ${money(o.amount+o.fee)}</b>`).join("")}
    <a href="#wallet" class="text-button" data-route>查看我的订单</a>`}</div></section>`;
  if(!live)return;
  const principal=host.querySelector("#principal"),submit=host.querySelector("#buy-sale");
  function draw(){
    const n=principal.valueAsNumber;
    const ok=principal.validity.valid&&n>0&&n*1.2<=book.cash;
    host.querySelector("#sale-summary").innerHTML=ok?detailRows([["另付创作费 · 20%",money(n*.2)],["合计支付",money(n*1.2)],["预计交付",tokenNumber(n*100)+" 枚"]]):"请检查本金和可用余额";
    submit.disabled=!ok;return ok;
  }
  principal.oninput=draw;draw();
  submit.onclick=()=>{
    if(!walletIsConnected())return showWalletConnect();
    if(!draw())return;
    const n=principal.valueAsNumber;
    book.cash=roundTo(book.cash-n*1.2);
    book.sales[f.id]={...sale,base:roundTo(sale.base+n)};
    book.orders.push({id:f.id,time:Date.now(),amount:n,fee:n*.2,quantity:n*100,status:"held"});
    updateBalance(f);focusStorySection({section:"trade"});notify("预购成功，款项已托管");
  };
  host.querySelector("#check-sale").onclick=()=>{
    if(!walletIsConnected())return showWalletConnect();
    openSheet("开盘核验 · 情景演示",`<div class="sf-stack"><p>模拟截止时平台公布的结果，将同步本地订单和钱包。</p>
    <button class="button primary" data-case="pass">票房达标，完整版本已上架</button>
    <button class="button outline" data-case="missing" ${sale.complete?"disabled":""}>票房达标，缺少完整版本</button>
    <button class="button outline" data-case="low" ${sale.base>=sale.min?"disabled":""}>预售票房未达标</button></div>`);
    sheet.querySelectorAll("[data-case]").forEach(b=>b.onclick=()=>{
      const pass=b.dataset.case==="pass", low=b.dataset.case==="low", a=account(f);
      const result={...sale,status:pass?"open":"refund",complete:pass,base:low?sale.base:Math.max(sale.base,sale.min),reason:pass?"":low?"预售票房未达标":"没有完整版本上架"};
      book.sales[f.id]=result;
      if(pass)openingMarket(f);
      orders.filter(o=>o.status==="held").forEach(o=>{
        o.status=pass?"issued":"refund";
        if(!pass)book.cash=roundTo(book.cash+o.amount+o.fee);
        else{a.units+=o.quantity;a.cost=roundTo(a.cost+o.amount);a.lots=1;}
      });
      updateBalance(f);focusStorySection({section:"trade"});
      notify(pass?"已开盘，剧币已交付，首期成员重新核验持仓":result.reason+" · 已全额退款");
    });
  };
}
