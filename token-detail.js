"use strict";

const tokenHistoryPageSize = 7;
const tokenPeriods = {
  "5m": { label: "5 分钟", minutes: 5, ticks: ["5 分钟前", "3 分 45 秒前", "2 分 30 秒前", "1 分 15 秒前", "现在"] },
  "1h": { label: "1 小时", minutes: 60, ticks: ["60 分钟前", "45 分钟前", "30 分钟前", "15 分钟前", "现在"] },
  "6h": { label: "6 小时", minutes: 360, ticks: ["6 小时前", "4.5 小时前", "3 小时前", "1.5 小时前", "现在"] },
  "1d": { label: "24 小时", minutes: 1440, ticks: ["24 小时前", "18 小时前", "12 小时前", "6 小时前", "现在"] },
  all: { label: "全部", minutes: 11520, ticks: ["8 天前", "6 天前", "4 天前", "2 天前", "现在"] }
};

function tokenNumber(value, digits = 4) {
  return value.toLocaleString("zh-CN", { maximumFractionDigits: digits });
}

function tokenQuantity(value) {
  if (value >= 1e8) return tokenNumber(value / 1e8) + " 亿";
  if (value >= 1e4) return tokenNumber(value / 1e4) + " 万";
  return tokenNumber(value);
}

function shortTokenAddress(address) {
  return address.slice(0, 6) + "…" + address.slice(-4);
}

function curvePriceAt(caps, minutesAgo) {
  if(caps.units)return caps.openPrice;
  const day = 1440;
  let cap;
  if (minutesAgo <= day) {
    const position = (1 - minutesAgo / day) * (caps.length - 1);
    const left = Math.floor(position);
    const right = Math.min(left + 1, caps.length - 1);
    cap = caps[left] + (caps[right] - caps[left]) * (position - left);
  } else {
    const elapsed = (minutesAgo - day) / (tokenPeriods.all.minutes - day);
    cap = caps[0] * (1 - .32 * elapsed + .05 * Math.sin(elapsed * 12) * elapsed);
  }
  return cap * 1e6 / tokenSupply;
}

function tokenChartPriceAt(caps, minutesAgo) {
  if(caps.units)return caps.openPrice;
  const price = curvePriceAt(caps, minutesAgo);
  const day = tokenPeriods["1d"].minutes;
  if (minutesAgo > day) {
    const elapsed = minutesAgo - day;
    const fade = Math.sin(Math.PI * elapsed / (tokenPeriods.all.minutes - day));
    const swing = .024 * Math.sin(elapsed / 215) + .012 * Math.sin(elapsed / 93 + .5);
    return price * (1 + fade * swing);
  }

  // Add repeatable movement between recorded samples and keep their prices fixed.
  const sample = minutesAgo * (caps.length - 1) / day;
  const fade = Math.sin(Math.PI * (sample % 1));
  const slow = .010 * Math.sin(minutesAgo * .31 + .2);
  const medium = .0048 * Math.sin(minutesAgo * .72 + 1.7);
  const fast = .0042 * Math.sin(minutesAgo * 2.14 + .7);
  return price * (1 + fade * (slow + medium + fast));
}

function tokenDetailData(film, market) {
  const prefix = (films.findIndex((candidate) => candidate.id === film.id) + 10).toString(16);
  const address = (suffix) => "0x" + prefix + suffix.toString(16).padStart(40 - prefix.length, "0");
  const owner = address(0x9c41);
  const balances = [688250000, 200000000, 32000000, 24000000, 18000000, 14000000, 11000000, 6000000, 4000000, 2750000];
  const holders = balances.map((balance, index) => ({
    balance,
    address: index === 1 ? owner : address(0x9e01 + index * 137),
    label: ""
  }));
  const quantities = [250000, 100000, 1832500, 1272100, 483000, 684220, 193280, 522000, 380000, 741000, 217000];
  const times = [14, 33, 63, 89, 124, 207, 310, 405, 560, 720, 1015];
  const trades = quantities.map((quantity, index) => ({
    side: [1, 4, 7, 9].includes(index) ? "sell" : "buy",
    quantity,
    address: holders[2 + index % (holders.length - 2)].address,
    amount: quantity * curvePriceAt(market.caps, times[index]),
    minutes: times[index]
  }));
  for (const order of demoPurchases) {
    if (order.filmId !== film.id) continue;
    const minutes = Math.max(0, Math.floor((Date.now() - order.time) / 60000));
    trades.unshift({ ...order,amount:order.amount*demoEthInUsd, side: "buy", address: demoWallet.address, minutes });
  }
  const price = curvePriceAt(market.caps, 0);
  const circulation=market.caps.units??tokenSupply;
  const valuation=price*circulation;
  if(market.caps.units){
    trades.length=0;
    holders.length=0;
    if(market.balance)holders.push({address:demoWallet.address,balance:market.balance,label:"演示钱包"});
  }
  for(const row of book.orders.filter(o=>o.id===film.id && o.side)){
    trades.unshift({...row, address:demoWallet.address,minutes:Math.floor((Date.now()-row.time)/60000)});
  }
  return {
    film, ...market, price, valuation, circulation,
    address: address(0x65), owner,
    trades, holders,
    volume: trades.filter(trade=>trade.minutes<1440).reduce((total, trade) => total + trade.amount, 0)
  };
}

function marketTotals(film){
  const sale = saleFor(film);
  const presale = sale?.status==="open" ? sale.base : film.id===trainId ? 500000 : null;
  const buys = book.orders.filter(r=>r.id===film.id && r.side==="buy").reduce((sum,o)=>sum+o.amount,0);
  return `<details><summary>开盘时的资金去向</summary>
    ${presale===null?"":detailRows([["开盘价 · 与预售价相同",cashAmount(salePrice(film))+" / 枚"],["本金转入回购储备",money(presale)],["创作费转入共创池",money(presale*.2)]])}
    <p>预售票房达标且至少一部完整剧集审核上架后，按预售价交付剧币。本金全部进入回购储备，创作费全部归创作者，释放节奏待定。</p></details>
    <details><summary>票房与购币支持额</summary>
    ${detailRows([["预售票房",presale===null?"暂无数据":money(presale)],["本地新增买入本金",money(buys)],["购币支持额 · 已记录",money((presale||0)+buys)],["观影票房 · 本钱包",walletIsConnected()&&book.box[film.id]?"$5.00":"—"]])}
    <p>购币支持额已包含预售本金，仅计入有记录的买入。观影票房按同一钱包首次完整观看同一命题下任一正片折算一次，不计入现金分账。</p></details>`;
}

function renderTokenDetailChart(caps, period) {
  if(caps.units)return `<div class="sf-box sf-stack"><h3>开盘价 ${cashAmount(caps.openPrice)}</h3><p>开盘价与预售价相同。暂无历史行情，后续曲线参数待定。</p></div>`;
  const prices = Array.from({ length: 49 }, (_, i) => tokenChartPriceAt(caps, period.minutes * (1 - i / 48)));
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const padding = Math.max((max - min) * .12, max * .00001);
  const low = min - padding;
  const high = max + padding;
  const points = prices.map((price, i) => [
    (5 + 590 * i / 48).toFixed(2),
    (187 - (price - low) * 184 / (high - low)).toFixed(2)
  ]);
  const line = points.map(([x, y]) => x + "," + y).join(" ");
  const [endX, endY] = points[points.length - 1];
  const step = (high - low) / 3;
  const decimals = Math.min(10, Math.max(2, Math.ceil(-Math.log10(step)) + 1));
  const ticks = [0, 1, 2, 3].map(i => (high - step * i).toFixed(decimals));
  return `
    <div class="token-detail-plot" role="img" aria-label="代币参考价格走势图，周期 ${period.label}，单位 USD">
      <div class="token-detail-y" aria-hidden="true">${ticks.map((tick) => "<span>" + tick + "</span>").join("")}</div>
      <svg viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true">
        <path class="token-plot-grid" d="M5 3H595M5 64H595M5 126H595M5 187H595M5 3V187M152.5 3V187M300 3V187M447.5 3V187M595 3V187"/>
        <polygon class="token-plot-fill" points="5,187 ${line} ${endX},187"/>
        <polyline class="token-plot-line" points="${line}"/>
        <circle cx="${endX}" cy="${endY}" r="3.5" fill="currentColor"/>
      </svg>
      <div class="token-detail-x" aria-hidden="true">${period.ticks.map((tick) => "<span>" + tick + "</span>").join("")}</div>
    </div>`;
}

function tokenHistoryTable(data, history, page) {
  const trades = history === "trades";
  const records = trades ? data.trades : data.holders;
  const start = page * tokenHistoryPageSize;
  const rows = records.slice(start, start + tokenHistoryPageSize);
  const headings = trades
    ? ["方向", "数量（" + data.symbol + "）", "地址", "金额（USD）", "时间"]
    : ["地址", "占总供应量", "余额（" + data.symbol + "）"];
  return `
    <table class="token-history-table">
      <thead><tr>${headings.map((heading) => '<th scope="col">' + heading + "</th>").join("")}</tr></thead>
      <tbody>${rows.map((row) => trades ? `
        <tr>
          <td class="token-${row.side === "buy" ? "positive" : "negative"}">${row.side === "buy" ? "买入" : "卖出"}</td>
          <td>${tokenQuantity(row.quantity)}</td>
          <td><code title="${row.address}">${shortTokenAddress(row.address)}</code></td>
          <td>${tokenNumber(row.amount, 10)}</td>
          <td>${row.minutes === 0 ? "刚刚" : row.minutes < 60 ? row.minutes + " 分钟前" : Math.floor(row.minutes / 60) + " 小时前"}</td>
        </tr>` : `
        <tr>
          <td>
            <code title="${row.address}">${shortTokenAddress(row.address)}</code>
            ${row.label ? '<span class="token-holder-tag">' + row.label + "</span>" : ""}
            <button class="icon-button token-copy" type="button" data-copy-address="${row.address}" aria-label="复制持有者地址 ${shortTokenAddress(row.address)}">${icon("copyAddress")}</button>
          </td>
          <td>${(row.balance / data.circulation * 100).toFixed(2)}%</td>
          <td>${tokenQuantity(row.balance)}</td>
        </tr>`).join("")}</tbody>
    </table>`;
}

function renderTokenDetail(data) {
  const { film, symbol } = data;
  return `
    <section class="token-detail" data-stage="open" aria-labelledby="token-detail-title">
      <div class="section-line compact">
        <h2 id="token-detail-title">剧币详情 · $${symbol}</h2>
        <span class="token-status">已开盘</span>
      </div>
      <details class="token-info">
        <summary>发行与项目资料</summary>
        ${releaseSteps("open")}
        <div class="token-contract">
            <span>合约地址 <code title="${data.address}">${shortTokenAddress(data.address)}</code></span>
            <button class="icon-button token-copy" type="button" data-copy-address="${data.address}" aria-label="复制合约地址">${icon("copyAddress")}</button>
            <button class="icon-button token-copy" type="button" data-view-address aria-label="查看完整合约地址">${icon("external")}</button>
            ${salePrice(film) ? `<span>预售价 = 开盘价 <strong>${cashAmount(salePrice(film))}</strong></span>`:""}
          </div>

          <div class="token-links" role="group" aria-label="项目链接">
            <button type="button" data-project-link="项目官网">项目官网</button>
            <button type="button" data-project-link="X 主页">X 主页</button>
            <button type="button" data-project-link="Telegram 群组">Telegram 群组</button>
          </div>
      </details>

      <div class="token-detail-layout">
        <section class="token-panel token-detail-market" aria-label="曲线行情">
          <div class="token-price-heading">
            <div>
              <h3>参考价格</h3>
              <div class="token-price">
                <strong>${data.price.toFixed(10).replace(/0+$/, "")}</strong><span>USD</span>
                <span data-token-change></span>
              </div>
            </div>
            <div class="token-segments token-periods" role="group" aria-label="走势图周期">
              ${Object.entries(tokenPeriods).map(([id, period]) => `
                <button type="button" data-token-period="${id}" aria-pressed="${id === "1h"}">${period.label}</button>`).join("")}
            </div>
          </div>
          <dl class="token-metrics">
            <div><dt>市值</dt><dd>${tokenNumber(data.valuation, 2)} <span>USD</span></dd></div>
            <div><dt>24 小时成交额</dt><dd>${tokenNumber(data.volume, 3)} <span>USD</span></dd></div>
            <div><dt>持有人数</dt><dd>${data.caps.units?"—":data.holders.length}</dd></div>
          </dl>
          <div data-token-plot></div>
          <p class="token-note">行情及成交使用演示价格。预售价以上沿曲线买卖，曲线参数待定。</p>
        </section>

        <aside class="token-detail-sidebar" aria-label="交易和费用">
          ${tradeBox(data)}
          <section class="token-panel sf-stack">
            <a class="text-button" href="#wallet/orders" data-route>我的订单 ${icon("right")}</a>
            <details><summary>交易费分配</summary><p>普通买卖各收 1% 手续费，70% 归创作者，30% 归平台。卖出不退预售创作费。</p></details>
            ${marketTotals(film)}
            <details><summary>按预售价回购</summary><p>开盘成功后预售本金进入回购储备。回购费用待定。资格、可用储备、额度和排队方式待定，不保证随时可回购。回购不退创作费。</p></details>
          </section>
        </aside>

        <section class="token-panel token-detail-history" aria-label="代币历史">
          <div class="token-history-tabs" role="group" aria-label="历史记录类型">
            <button type="button" data-token-history="trades" aria-pressed="true">最近成交</button>
            <button type="button" data-token-history="holders" aria-pressed="false">持有者</button>
          </div>
          <div class="token-table-scroll" tabindex="0" data-token-table></div>
          <div class="token-history-footer">
            <span data-token-count aria-live="polite"></span>
            <div class="token-pagination">
              <button class="icon-button" type="button" data-token-page="-1" aria-label="上一页">${icon("left")}</button>
              <span data-token-page-status></span>
              <button class="icon-button" type="button" data-token-page="1" aria-label="下一页">${icon("right")}</button>
            </div>
          </div>
        </section>
      </div>
    </section>`;
}

function showQuoteAccess(host, film, fill) {
  const { balance, editMinimum, symbol, canEdit } = projectEditAccess(film);
  const gap = roundTo(editMinimum - balance);
  const panel = host.querySelector("[data-quote-access]");
  const episode=mayWatch(film)&&routes.has(routeHash("player",film))?latestEpisode(film):null;
  panel.innerHTML = `${balance===null?"":`<div><span>当前持仓</span><strong>${tokenNumber(balance)} $${symbol}</strong></div>
    <div class="quote-cost">${gateMessage(film)}${episode?`<button type="button" data-watch-access>${icon("play")}${episode.progress.started?"继续观看":"开始观看"}</button>`:""}</div>`}
    <div><span>共创门槛</span><strong>${tokenNumber(editMinimum)} $${symbol}</strong></div>
    ${balance === null ? "" : canEdit
      ? `<div class="access-ready"><span>${icon("check")}持仓达标</span><a ${routeLink("studio-detail", film)}>进入共创${icon("right")}</a></div>`
      : `<div><span>还差 ${tokenNumber(gap)} $${symbol}</span><button type="button" data-fill-gap>补齐差额</button></div>`}`;
  if (episode) panel.querySelector("[data-watch-access]").onclick=()=>playEpisode(episode);
  if (balance !== null && !canEdit) panel.querySelector("[data-fill-gap]").onclick = () => fill(gap);
}

function tradeBox({symbol,price}) {
  return `
  <section class="token-panel token-quote" aria-labelledby="token-quote-title">
    <h3 id="token-quote-title">开盘交易 · $${symbol}</h3>
    <div class="sale-price">参考价 <strong>${cashAmount(price)}</strong> / 枚</div>
    <div class="quote-access" data-quote-access></div>
    <div class="token-segments token-sides" role="group" aria-label="交易方向">
      <button type="button" data-token-side="buy" aria-pressed="true">买入</button>
      <button type="button" data-token-side="sell" aria-pressed="false">卖出</button>
    </div>
    <div class="token-quote-box">
      <div class="token-quote-line"><label for="token-amount" data-token-amount-label>你支付</label><span data-token-balance>余额 —</span></div>
      <div class="token-quote-amount">
        <input id="token-amount" type="number" min="0" step="any" inputmode="decimal" placeholder="0">
        <strong class="token-quote-unit" data-token-pay-unit>USD</strong>
      </div>
    </div>
    <div class="token-presets" aria-label="按余额填写金额">
      <button type="button" data-token-share=".25" disabled>25%</button>
      <button type="button" data-token-share=".5" disabled>50%</button>
      <button type="button" data-token-share=".75" disabled>75%</button>
      <button type="button" data-token-share="1" disabled>最大</button>
    </div>
    <dl class="token-quote-summary" aria-live="polite">
      <div><dt data-token-estimate-label>预计买入</dt><dd data-token-estimate>—</dd></div>
      <div><dt>手续费 · 1%</dt><dd data-token-fee>—</dd></div>
      <div><dt data-token-total-label>合计支付</dt><dd data-token-pay-summary>—</dd></div>
    </dl>
    <button class="button primary token-wallet" type="button" data-token-wallet>连接钱包</button>
    <p class="token-note" data-token-wallet-note aria-live="polite">连接演示钱包后可查看余额和估算报价。</p>
  </section>`;
}

function markPressed(buttons, selected) {
  for (const button of buttons) button.setAttribute("aria-pressed", String(button === selected));
}
function tradeQuote(side,value,price) {
  const buying=side==="buy";
  const quantity=buying?roundTo(value/price):value;
  const principal=roundTo(buying?value:value*price), fee=roundTo(principal*.01);
  return {side,quantity,principal,fee,payment:roundTo(principal+fee),net:roundTo(principal-fee)};
}

function bindTradeForm(host, data, { ledger, position, connected, confirmOrder, showAccess }) {
  const find = selector => host.querySelector(selector);
  const sideButtons = [...host.querySelectorAll("[data-token-side]")];
  const presets = [...host.querySelectorAll("[data-token-share]")];
  const amount = find("#token-amount");
  const wallet = find("[data-token-wallet]");
  let side = "buy";

  function availableBalance() {
    return side==="buy" ? ledger.cash/1.01 : liquidUnits(position);
  }
  function showQuote(){
    const buying=side==="buy";
    const value=Number(amount.value), balance=availableBalance();
    const {quantity,principal,fee,payment,net}=tradeQuote(side,value,data.price);
    const invalid=!Number.isFinite(payment)||!Number.isFinite(quantity)||quantity<=0||principal<=0||fee<=0;
    const over=buying?payment>ledger.cash:quantity>balance;
    const a=position;
    const supported=!buying && Object.values(a.support).some(Boolean);
    const unresolved=!buying && (supported || ((a.lots>1||a.cost===null)&&value!==a.units));
    const payUnit=buying?"USD":data.symbol;
    find("[data-token-amount-label]").textContent=buying?"买入本金":"卖出数量";
    find("[data-token-balance]").textContent=connected?"可用 "+tokenNumber(buying?ledger.cash:balance,8)+" "+payUnit:"未连接";
    find("[data-token-pay-unit]").textContent=payUnit;
    find("[data-token-estimate-label]").textContent=buying?"预计买入":"卖出成交额";
    find("[data-token-estimate]").textContent=invalid?"—":buying?tokenNumber(quantity,10)+" "+data.symbol:cashAmount(principal);
    find("[data-token-fee]").textContent=invalid?"—":cashAmount(fee);
    find("[data-token-total-label]").textContent=buying?"合计支付":"卖出实收";
    find("[data-token-pay-summary]").textContent=invalid?"—":cashAmount(buying?payment:net);
    const note=find("[data-token-wallet-note]");
    note.textContent=!connected?"连接演示钱包后可交易。":over?"超过可用余额。":invalid&&amount.value?"请输入有效的正数。":
      supported?"已用于剧集支持的剧币如何变更仍待定，仅展示报价。":
      unresolved?"多笔购入或成本待核对，部分卖出的成本规则待定，仅展示报价。":
      buying?"手续费不计入观影本金，买入不再收创作费。":"普通卖出不退预售创作费。锁仓和保证金暂不可卖出。";
    note.classList.toggle("trade-error",connected && (over || invalid && !!amount.value));
    wallet.textContent=!connected?"连接钱包":(buying?"模拟买入 $":"模拟卖出 $")+data.symbol;
    wallet.disabled=connected&&(over||invalid||unresolved);
    for(const b of presets)b.disabled=!connected||balance<=0;
    return {side,quantity,principal,fee,payment,net};
  }

  function setSide(value) {
    if (side !== value) amount.value = "";
    side = value;
    markPressed(sideButtons, sideButtons.find((button) => button.dataset.tokenSide === side));
    showQuote();
  }

  for (const button of sideButtons) button.onclick = () => setSide(button.dataset.tokenSide);
  amount.oninput = showQuote;
  wallet.onclick = () => {
    if (!connected) return connectForQuote("#token-amount",amount.value,side);
    const quote=showQuote();
    if(!wallet.disabled) confirmOrder(quote);
  };
  showAccess(gap=>{
    setSide("buy");
    amount.value=String(Math.ceil(gap*data.price*1e8)/1e8);
    showQuote();
  });
  showQuote();
  for (const button of presets) {
    button.onclick = () => {
      if (!connected) return;
      const share=Number(button.dataset.tokenShare);
      amount.value = String(side==="sell" && share===1 ? availableBalance() : Math.floor(availableBalance()*share*1e8)/1e8);
      showQuote();
    };
  }
}

function mountTokenDetail(main, film) {
  if(isPresale(film))return mountSale(main,film);
  const market = demoMarkets[film.id];
  if (!market) return;
  const data = tokenDetailData(film, market);
  const host = main.querySelector("[data-token-detail]");
  host.innerHTML = renderTokenDetail(data);
  const find = (selector) => host.querySelector(selector);
  const periodButtons = [...host.querySelectorAll("[data-token-period]")];
  const historyButtons = [...host.querySelectorAll("[data-token-history]")];
  const previous = find('[data-token-page="-1"]');
  const next = find('[data-token-page="1"]');
  let history = "trades";
  let page = 0;

  function showPeriod(button) {
    const period = tokenPeriods[button.dataset.tokenPeriod];
    markPressed(periodButtons, button);
    const start = tokenChartPriceAt(data.caps, period.minutes);
    const change = Number(((data.price / start - 1) * 100).toFixed(2));
    const changeLabel = find("[data-token-change]");
    changeLabel.dataset.direction = change > 0 ? "up" : change < 0 ? "down" : "flat";
    changeLabel.textContent = (change > 0 ? "+" : "") + change.toFixed(2) + "% · " + period.label;
    find("[data-token-plot]").innerHTML = renderTokenDetailChart(data.caps, period);
  }

  function showHistory() {
    const count = data[history].length;
    if(!count){
      find("[data-token-table]").innerHTML='<p class="sf-note">'+(history==="trades"?"暂无开盘后成交":"暂无持仓明细")+'</p>';
    }
    const pages = Math.max(1, Math.ceil(count / tokenHistoryPageSize));
    const first = page * tokenHistoryPageSize + 1;
    const last = Math.min(first + tokenHistoryPageSize - 1, count);
    if(count)find("[data-token-table]").innerHTML = tokenHistoryTable(data, history, page);
    find("[data-token-count]").textContent = !count?"":history==="holders"&&data.caps.units?"仅显示演示钱包持仓":"显示 " + first + "–" + last + (history === "trades" ? "，共 " + count + " 笔成交" : "，共 " + count + " 个持有地址");
    find("[data-token-page-status]").textContent = (page + 1) + " / " + pages;
    previous.disabled = page === 0;
    next.disabled = page === pages - 1;
  }

  function showAddress(address) {
    openSheet("演示地址", `<p class="dialog-intro">用于页面演示的模拟地址</p><code class="token-address-full">${htmlText(address)}</code>`);
  }

  host.onclick = async (event) => {
    const copy = event.target.closest("[data-copy-address]");
    if (copy) {
      const address = copy.dataset.copyAddress;
      try {
        await navigator.clipboard.writeText(address);
        if (host.isConnected) notify("已复制演示地址");
      } catch {
        if (host.isConnected) showAddress(address);
      }
      return;
    }
    const link = event.target.closest("[data-project-link]");
    if (link) {
      openSheet(link.dataset.projectLink, '<p class="dialog-intro">此演示项目暂无对应链接。</p>');
    }
  };

  find("[data-view-address]").onclick = () => showAddress(data.address);
  for (const button of periodButtons) button.onclick = () => showPeriod(button);
  for (const button of historyButtons) {
    button.onclick = () => {
      history = button.dataset.tokenHistory;
      page = 0;
      markPressed(historyButtons, button);
      showHistory();
    };
  }
  previous.onclick = () => {
    if (page === 0) return;
    page--;
    showHistory();
  };
  next.onclick = () => {
    if ((page + 1) * tokenHistoryPageSize >= data[history].length) return;
    page++;
    showHistory();
  };
  showPeriod(periodButtons.find((button) => button.dataset.tokenPeriod === "1h"));
  bindTradeForm(host, data, {
    ledger:book, position:account(film), connected:walletIsConnected(),
    confirmOrder:q=>confirmTrade(film,q),
    showAccess:fill=>showQuoteAccess(host,film,fill)
  });
  showHistory();
}
