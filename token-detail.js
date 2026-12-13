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
  return cap * 1e6 / demoEthInUsd / tokenSupply;
}

function tokenChartPriceAt(caps, minutesAgo) {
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
    label: index === 0 ? "绑定曲线" : index === 1 ? "创作者" : ""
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
    trades.unshift({ ...order, side: "buy", address: demoWallet.address, minutes });
  }
  const price = curvePriceAt(market.caps, 0);
  const valuation = price * tokenSupply;
  const reserves = valuation * .2;
  const threshold = market.graduated ? reserves : Math.ceil(reserves / .8);
  return {
    film, ...market, price, valuation, reserves, threshold,
    graduated: reserves >= threshold,
    progress: Math.min(100, reserves / threshold * 100),
    address: address(0x65), owner,
    creatorTax: 0, unsettledFees: 0, claimableFees: 0,
    trades, holders,
    volume: trades.reduce((total, trade) => total + trade.amount, 0)
  };
}

function renderTokenDetailChart(caps, period) {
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
  const ticks = [0, 1, 2, 3].map((i) => (high - (high - low) * i / 3).toExponential(2));
  return `
    <div class="token-detail-plot" role="img" aria-label="代币曲线价格走势图，周期 ${period.label}，单位 ETH">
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
    ? ["方向", "数量（" + data.symbol + "）", "地址", "金额（ETH）", "时间"]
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
          <td>${(row.balance / tokenSupply * 100).toFixed(2)}%</td>
          <td>${tokenQuantity(row.balance)}</td>
        </tr>`).join("")}</tbody>
    </table>`;
}

function renderTokenDetail(data) {
  const { film, symbol } = data;
  return `
    <section class="token-detail" aria-labelledby="token-detail-title">
      <div class="section-line compact">
        <h2 id="token-detail-title">代币详情</h2>
      </div>
      <div class="token-identity">
        <img src="${film.cover}" alt="" loading="lazy" width="76" height="76">
        <div class="token-identity-copy">
          <div class="token-name">
            <h3>${film.title}</h3>
            <span class="token-symbol">$${symbol}</span>
            <span class="token-status" data-graduated="${data.graduated}">${data.graduated ? "已毕业" : "未毕业"}</span>
          </div>
          <div class="token-contract">
            <span>合约地址 <code title="${data.address}">${shortTokenAddress(data.address)}</code></span>
            <button class="icon-button token-copy" type="button" data-copy-address="${data.address}" aria-label="复制合约地址">${icon("copyAddress")}</button>
            <button class="icon-button token-copy" type="button" data-view-address aria-label="查看完整合约地址">${icon("external")}</button>
            <span>创作者税率 <strong>${data.creatorTax}%</strong></span>
          </div>
          <p class="token-project-desc">${film.teaser}</p>
        </div>
        <div class="token-identity-links">
          <div class="token-links" role="group" aria-label="项目链接">
            <button type="button" data-project-link="项目官网">项目官网</button>
            <button type="button" data-project-link="X 主页">X 主页</button>
            <button type="button" data-project-link="Telegram 群组">Telegram 群组</button>
          </div>
          <span>配对资产 <strong>ETH</strong></span>
        </div>
      </div>

      <div class="token-detail-layout">
        <section class="token-panel token-detail-market" aria-label="曲线行情">
          <div class="token-price-heading">
            <div>
              <h3>曲线价格</h3>
              <div class="token-price">
                <strong>${data.price.toFixed(10).replace(/0+$/, "")}</strong><span>ETH</span>
                <span data-token-change></span>
              </div>
            </div>
            <div class="token-segments token-periods" role="group" aria-label="走势图周期">
              ${Object.entries(tokenPeriods).map(([id, period]) => `
                <button type="button" data-token-period="${id}" aria-pressed="${id === "1h"}">${period.label}</button>`).join("")}
            </div>
          </div>
          <dl class="token-metrics">
            <div><dt>曲线估值</dt><dd>${tokenNumber(data.valuation, 2)} <span>ETH</span></dd></div>
            <div><dt>净计价资产储备</dt><dd>${tokenNumber(data.reserves)} <span>ETH</span></dd></div>
            <div><dt>24 小时成交额</dt><dd>${tokenNumber(data.volume, 3)} <span>ETH</span></dd></div>
            <div><dt>持有人数</dt><dd>${data.holders.length}</dd></div>
          </dl>
          <div data-token-plot></div>
          <p class="token-note">曲线价格按扣费前的储备比展示，单位为 ETH。</p>
        </section>

        <aside class="token-detail-sidebar" aria-label="交易和费用">
          <section class="token-panel token-quote" aria-labelledby="token-quote-title">
            <h3 id="token-quote-title">Token 交易 · $${symbol}</h3>
            <div class="quote-access" data-quote-access></div>
            <div class="token-segments token-sides" role="group" aria-label="交易方向">
              <button type="button" data-token-side="buy" aria-pressed="true">买入</button>
              <button type="button" data-token-side="sell" aria-pressed="false">卖出</button>
            </div>
            <div class="token-quote-box">
              <div class="token-quote-line"><label for="token-amount" data-token-amount-label>你支付</label><span data-token-balance>余额 —</span></div>
              <div class="token-quote-amount">
                <input id="token-amount" type="number" min="0" step="any" inputmode="decimal" placeholder="0">
                <strong class="token-quote-unit" data-token-pay-unit>ETH</strong>
              </div>
            </div>
            <div class="token-presets" aria-label="按余额填写金额">
              <button type="button" data-token-share=".25" disabled>25%</button>
              <button type="button" data-token-share=".5" disabled>50%</button>
              <button type="button" data-token-share=".75" disabled>75%</button>
              <button type="button" data-token-share="1" disabled>最大</button>
              <button class="icon-button" type="button" data-token-swap aria-label="切换交易方向">${icon("swapVertical")}</button>
            </div>
            <div class="token-quote-box">
              <div class="token-quote-line">预计收到</div>
              <div class="token-quote-amount"><strong data-token-estimate>—</strong><strong class="token-quote-unit" data-token-receive-unit>${symbol}</strong></div>
            </div>
            <dl class="token-quote-summary">
              <div><dt>你支付</dt><dd data-token-pay-summary>— ETH</dd></div>
              <div><dt>你收到</dt><dd data-token-receive-summary>— ${symbol}</dd></div>
            </dl>
            <button class="button primary token-wallet" type="button" data-token-wallet>连接钱包</button>
            <p class="token-note" data-token-wallet-note aria-live="polite">连接演示钱包后可查看余额和估算报价。</p>
          </section>
          <section class="token-panel" aria-labelledby="token-graduation-title">
            <div class="token-card-heading">
              <h3 id="token-graduation-title">毕业进度</h3>
              <strong>${data.progress.toFixed(2)}%</strong>
            </div>
            <progress class="token-graduation" aria-label="毕业进度" value="${data.progress}" max="100"></progress>
            <p class="token-graduation-amount">${tokenNumber(data.reserves, 2)} / ${tokenNumber(data.threshold, 2)} ETH</p>
            <p class="token-note">按净计价资产储备与毕业门槛计算。</p>
          </section>
          <section class="token-panel" aria-labelledby="token-fees-title">
            <h3 id="token-fees-title">创作者费用</h3>
            <dl class="token-fees">
              <div><dt>未结算曲线费用</dt><dd>${tokenNumber(data.unsettledFees)} ETH <button class="button outline" type="button" disabled title="暂无未结算费用">领取</button></dd></div>
              <div><dt>当前可领取</dt><dd>${tokenNumber(data.claimableFees)} ETH</dd></div>
            </dl>
            <p class="token-note">统计同一费用接收地址下的全部发行项目。</p>
            <dl class="token-recipient">
              <div><dt>费用接收方</dt><dd><code title="${data.owner}">${shortTokenAddress(data.owner)}</code>
              <button class="button outline" type="button" disabled aria-label="转移费用接收方" title="须由当前接收方操作">转移</button></dd></div>
            </dl>
            <p class="token-note">领取或转移需由费用接收方钱包操作。</p>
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
  const gap = editMinimum - balance;
  const panel = host.querySelector("[data-quote-access]");
  panel.innerHTML = `<div><span>当前持仓</span><strong>${balance === null ? "—" : tokenNumber(balance)} $${symbol}</strong></div>
    <div><span>共创门槛</span><strong>${tokenNumber(editMinimum)} $${symbol}</strong></div>
    ${balance === null ? "" : canEdit
      ? `<div class="access-ready"><span>${icon("check")}持仓达标</span><a ${routeLink("studio-detail", film)}>进入共创${icon("right")}</a></div>`
      : `<div><span>还差 ${tokenNumber(gap)} $${symbol}</span><button type="button" data-fill-gap>补齐差额</button></div>`}
    ${voteLink(filmStates.get(film.id))}`;
  if (balance !== null && !canEdit) panel.querySelector("[data-fill-gap]").onclick = () => fill(gap);
}

function mountDraftQuote(main, film) {
  const host = main.querySelector("[data-token-detail]");
  host.innerHTML = `<section class="token-detail draft-quote">
    <div class="token-panel token-quote" aria-labelledby="token-quote-title">
      <h3 id="token-quote-title">Token 交易 · $${demoMarkets[film.id].symbol}</h3>
      <div class="quote-access" data-quote-access></div>
      <label class="field">模拟买入数量<input type="number" inputmode="decimal" id="token-amount" min="0" step="any" placeholder="0"></label>
      <button class="button primary token-wallet" type="button" data-token-wallet></button>
      <p class="token-note">本地项目暂无报价，按数量模拟买入，不扣除演示钱包余额。</p>
    </div></section>`;
  const input = host.querySelector("#token-amount");
  const buy = host.querySelector("[data-token-wallet]");
  function refresh() {
    const value = Number(input.value);
    buy.textContent = walletIsConnected() ? "模拟买入" : "连接钱包";
    buy.disabled = walletIsConnected() && !(value > 0 && value <= Number.MAX_SAFE_INTEGER && Number(value.toFixed(4)) > 0);
  }
  function update() {
    showQuoteAccess(host, film, (gap) => { input.value = String(gap); refresh(); });
    refresh();
  }
  input.oninput = refresh;
  buy.onclick = () => {
    if (!walletIsConnected()) showWalletConnect();
    else confirmDemoBuy(film, 0, Number(Number(input.value).toFixed(4)));
  };
  host.addEventListener("walletchange", update);
  update();
}

function mountTokenDetail(main, film) {
  const market = demoMarkets[film.id];
  if (!market) return;
  const data = tokenDetailData(film, market);
  const host = main.querySelector("[data-token-detail]");
  host.innerHTML = renderTokenDetail(data);
  const find = (selector) => host.querySelector(selector);
  const periodButtons = [...host.querySelectorAll("[data-token-period]")];
  const sideButtons = [...host.querySelectorAll("[data-token-side]")];
  const presets = [...host.querySelectorAll("[data-token-share]")];
  const historyButtons = [...host.querySelectorAll("[data-token-history]")];
  const amount = find("#token-amount");
  const wallet = find("[data-token-wallet]");
  const previous = find('[data-token-page="-1"]');
  const next = find('[data-token-page="1"]');
  let side = "buy";
  let history = "trades";
  let page = 0;

  function markPressed(buttons, selected) {
    for (const button of buttons) button.setAttribute("aria-pressed", String(button === selected));
  }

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

  function availableBalance() {
    return side === "buy" ? demoWallet.ethBalance : data.balance;
  }

  function showQuote() {
    const connected = walletIsConnected();
    const buying = side === "buy";
    const payUnit = buying ? "ETH" : data.symbol;
    const receiveUnit = buying ? data.symbol : "ETH";
    const balance = availableBalance();
    const value = Number(amount.value);
    const exceedsBalance = connected && value > balance;
    const valid = connected && Number.isFinite(value) && value > 0 && !exceedsBalance;
    const estimate = valid ? (buying ? value / data.price : value * data.price) * (1 - data.creatorTax / 100) : 0;
    const quantity = Number(estimate.toFixed(4));
    const estimatedText = valid ? tokenNumber(estimate, buying ? 4 : 10) : "—";
    find("[data-token-amount-label]").textContent = buying ? "你支付" : "你卖出";
    find("[data-token-balance]").textContent = connected ? "余额 " + tokenNumber(balance, buying ? 10 : 4) + " " + payUnit : "余额 —";
    find("[data-token-pay-unit]").textContent = payUnit;
    find("[data-token-receive-unit]").textContent = receiveUnit;
    find("[data-token-estimate]").textContent = estimatedText;
    find("[data-token-pay-summary]").textContent = (valid ? tokenNumber(value, 12) : "—") + " " + payUnit;
    find("[data-token-receive-summary]").textContent = estimatedText + " " + receiveUnit;
    find("[data-token-wallet-note]").textContent = exceedsBalance
      ? "输入金额超过演示余额。"
      : !connected ? "连接演示钱包后可查看余额和估算报价。"
      : !buying ? "卖出仅展示估算报价。"
      : valid && quantity <= 0 ? "输入金额过小，请增加买入金额。"
      : "仅使用本地演示余额。持有任意数量即可投票，共创需达到门槛。";
    amount.setAttribute("aria-invalid", String(exceedsBalance));
    wallet.textContent = !connected ? "连接钱包" : buying ? "模拟买入 $" + data.symbol : "查看我的资产";
    wallet.disabled = connected && buying && (!valid || quantity <= 0);
    for (const button of presets) button.disabled = !connected || balance === 0;
    return { value, quantity };
  }

  function setSide(value) {
    if (side !== value) amount.value = "";
    side = value;
    markPressed(sideButtons, sideButtons.find((button) => button.dataset.tokenSide === side));
    showQuote();
  }

  function showHistory() {
    const count = data[history].length;
    const pages = Math.ceil(count / tokenHistoryPageSize);
    const first = page * tokenHistoryPageSize + 1;
    const last = Math.min(first + tokenHistoryPageSize - 1, count);
    find("[data-token-table]").innerHTML = tokenHistoryTable(data, history, page);
    find("[data-token-count]").textContent = "显示 " + first + "–" + last + (history === "trades" ? "，共 " + count + " 笔成交" : "，共 " + count + " 个持有地址");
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
  for (const button of sideButtons) button.onclick = () => setSide(button.dataset.tokenSide);
  find("[data-token-swap]").onclick = () => setSide(side === "buy" ? "sell" : "buy");
  amount.oninput = showQuote;
  wallet.onclick = () => {
    if (!walletIsConnected()) { showWalletConnect(); return; }
    if (side === "sell") { navigate(routes.get("#wallet")); return; }
    const { value, quantity } = showQuote();
    if (!wallet.disabled) confirmDemoBuy(film, value, quantity);
  };
  function refreshQuote() {
    showQuoteAccess(host, film, (gap) => {
      setSide("buy");
      amount.value = String(Number((gap * data.price / (1 - data.creatorTax / 100)).toFixed(12)));
      showQuote();
    });
    showQuote();
  }
  host.addEventListener("walletchange", refreshQuote);
  for (const button of presets) {
    button.onclick = () => {
      if (!walletIsConnected()) return;
      amount.value = String(availableBalance() * Number(button.dataset.tokenShare));
      showQuote();
    };
  }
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
  refreshQuote();
  showHistory();
}
