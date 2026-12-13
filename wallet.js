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

function confirmDemoBuy(film, amount, quantity) {
  const { balance, editMinimum, symbol } = projectEditAccess(film);
  const valid = () => walletIsConnected() && Number.isFinite(amount) && (film.localProject ? amount === 0 : amount > 0) &&
    amount <= demoWallet.ethBalance && Number.isFinite(quantity) && quantity > 0 && Number.isSafeInteger(Math.trunc(quantity + balance));
  if (!valid()) return;
  const nextBalance = Number((balance + quantity).toFixed(4));
  openSheet("确认模拟买入", `<p class="dialog-intro">《${htmlText(film.title)}》 · 仅更新本地演示钱包，不发起链上交易。</p>
    <dl class="purchase-summary">
      <div><dt>买入数量</dt><dd>${tokenNumber(quantity)} $${symbol}</dd></div>
      <div><dt>支付金额</dt><dd>${film.localProject ? "草稿未报价，不扣款" : tokenNumber(amount, 12) + " ETH"}</dd></div>
      <div><dt>买入后持仓</dt><dd>${tokenNumber(nextBalance)} $${symbol}</dd></div>
      <div><dt>共创资格</dt><dd>${nextBalance >= editMinimum ? "持仓达标" : `还差 ${tokenNumber(editMinimum - nextBalance)} $${symbol}`}</dd></div>
    </dl><div class="crew-actions"><button id="cancel-purchase" class="button outline" type="button">取消</button>
    <button id="confirm-purchase" class="button primary" type="button">确认模拟买入</button></div>`);
  sheet.querySelector("#cancel-purchase").onclick = () => sheet.close();
  const confirm = sheet.querySelector("#confirm-purchase");
  confirm.onclick = () => {
    if (confirm.disabled || !sheet.open || !valid() || projectEditAccess(film).balance !== balance) return;
    confirm.disabled = true;
    const order = { filmId: film.id, amount, quantity, time: Date.now() };
    if (readLocal(purchaseKey, []).length !== demoPurchases.length || !writeLocal(purchaseKey, [...demoPurchases, order])) {
      sheet.close();
      notify("演示钱包未能同步，请刷新后重试");
      return;
    }
    demoPurchases.push(order);
    applyDemoPurchase(order);
    renderPage(activePage);
    if (activePage.section !== "trade") focusStorySection({ section: "trade" });
    notify(`已模拟买入 ${tokenNumber(quantity)} $${symbol}${nextBalance >= editMinimum ? "，共创持仓已达标" : ""}`);
  };
}
const demoNodeIncome = {
  "after-last-train": { opening: 36_000, "train-choice": 88_500, c: 24_600 },
  "fog-harbor": { opening: 18_400, b: 32_600 },
  "sunday-lost-and-found": { choice: 12_800, a: 7_200 }
};
const usdFormatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
let walletConnected = readLocal(walletSessionKey, false) === true;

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
    const valueUsd = caps ? balance * caps[caps.length - 1] * 1e6 / tokenSupply : null;
    assets.push({ symbol, name: film.title, quantity: balance, valueUsd, film });
  }
  assets.sort((left, right) => right.valueUsd - left.valueUsd);
  return { assets, totalUsd: assets.reduce((total, asset) => total + asset.valueUsd, 0) };
}

function walletStoryNodes(filmId, state) {
  const incomeByNode = demoNodeIncome[filmId] ?? {};
  return Object.entries(state?.draft ?? {}).flatMap(([id, node]) => {
    const data = state.production[id];
    const roles = new Set();
    if (node.creator === demoWallet.address || (!node.creator && node.parent === "a")) roles.add("节点创建");
    if (Object.hasOwn(incomeByNode, id)) roles.add("镜头制作");
    if (node.writer === "self" || data?.writer === "self") roles.add("编剧");
    if (Object.values(data?.sources ?? {}).includes("self")) roles.add("素材编辑");
    function collect(credits) {
      for (const credit of credits ?? []) if (credit.member === "self") roles.add(credit.role);
    }
    for (const version of data?.versions ?? []) collect(version.credits);
    collect(state.elections[id]?.current?.credits);
    const plays = Object.values(state.plays).filter((item) => item.node === id && item.credits.some((credit) => credit.member === "self"));
    for (const row of plays) collect(row.credits);
    if (!roles.size) return [];
    return [{ id, title: node.title || "未命名节点", income: incomeByNode[id] ?? 0,
      isDraft: !Object.hasOwn(state.saved, id), roles: [...roles], plays }];
  });
}

function renderWalletStoryNodes(filmStates) {
  const rows = Array.from(filmStates.values(), (state) => {
    const { film } = state;
    const { symbol } = demoMarkets[film.id];
    return walletStoryNodes(film.id, state).map(({ title, income, isDraft, roles, plays }) => `
      <tr>
        <th scope="row">${htmlText(title)}${isDraft ? '<span class="project-node-draft">草稿</span>' : ""}
          <small>${roles.join(" · ")}</small>
          ${plays.map((item) => `<small>${item.version === undefined ? "原片" : branchVersionLabel(item.version)} · 正片播放 ${tokenNumber(item.count)} 次</small>`).join("")}</th>
        <td><a ${routeLink("studio-detail", film)}>${htmlText(film.title)}</a></td>
        <td>${tokenNumber(income)} $${symbol}${plays.length ? "<small>新增播放待结算</small>" : ""}</td>
      </tr>`).join("");
  }).join("");
  if (!rows) return '<p class="wallet-nodes-empty">暂无参与共创的节点</p>';
  return `
    <p class="dialog-intro">正片播放后按贡献记录项目 Token 激励。下方为历史收益，新增播放待结算，分配规则待定。</p>
    <div class="holdings-table-wrap">
      <table class="holdings-table wallet-nodes-table">
        <thead><tr><th scope="col">故事节点</th><th scope="col">所属故事</th><th scope="col">Token 收益</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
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
  main.innerHTML = `
    <div class="page wallet-page">
      ${heading}
      <section class="wallet-overview" aria-label="资产总览">
        <div>
          <h2>总资产折合</h2>
          <strong class="wallet-total">${usdFormatter.format(totalUsd)}</strong>
          <p>演示钱包 <span class="wallet-address" title="${demoWallet.address}">${demoWallet.address.slice(0, 6)}…${demoWallet.address.slice(-4)}</span></p>
        </div>
        <button class="button outline" id="wallet-disconnect" type="button">断开钱包</button>
      </section>
      <div class="wallet-tabs" role="tablist" aria-label="资产明细">
        <button type="button" role="tab" id="wallet-positions-tab" aria-controls="wallet-positions" aria-selected="true">持仓明细</button>
        <button type="button" role="tab" id="wallet-nodes-tab" aria-controls="wallet-nodes" aria-selected="false" tabindex="-1">我的故事节点</button>
      </div>
      <section id="wallet-positions" role="tabpanel" aria-labelledby="wallet-positions-tab" tabindex="0">
        <div class="holdings-table-wrap">
          <table class="holdings-table">
            <thead><tr><th scope="col">资产</th><th scope="col">持仓数量</th><th scope="col">美元估值</th></tr></thead>
            <tbody>${assets.map((asset) => {
              const label = `
                ${asset.film ? `<img src="${htmlText(asset.film.cover)}" width="38" height="38" alt="" loading="lazy">` : '<span class="native-asset-mark" aria-hidden="true">ETH</span>'}
                <span class="holding-label"><strong>${asset.film ? "$" : ""}${htmlText(asset.symbol)}</strong><small>${htmlText(asset.name)}</small></span>`;
              return `<tr>
                <th scope="row">${asset.film ? `<a class="holding-asset" ${asset.film.localProject ? storySectionLink(asset.film, "trade") : routeLink("watch-detail", asset.film)}>${label}</a>` : `<span class="holding-asset">${label}</span>`}</th>
                <td>${tokenNumber(asset.quantity)}</td>
                <td>${asset.valueUsd === null ? "暂无报价" : usdFormatter.format(asset.valueUsd)}</td>
              </tr>`;
            }).join("")}</tbody>
          </table>
        </div>
      </section>
      <section id="wallet-nodes" role="tabpanel" aria-labelledby="wallet-nodes-tab" tabindex="0" hidden>
        ${renderWalletStoryNodes(filmStates)}
      </section>
    </div>`;
  main.querySelector("#wallet-disconnect").onclick = onDisconnect;

  const tabs = ["wallet-positions", "wallet-nodes"].map((id) => ({
    button: main.querySelector("#" + id + "-tab"),
    panel: main.querySelector("#" + id)
  }));
  function showTab(index) {
    tabs.forEach(({ button, panel }, tabIndex) => {
      const selected = tabIndex === index;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    });
  }
  tabs.forEach(({ button }, index) => {
    button.onclick = () => showTab(index);
    button.onkeydown = (event) => {
      const destination = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 }[event.key];
      if (destination === undefined) return;
      event.preventDefault();
      showTab(destination);
      tabs[destination].button.focus();
    };
  });
}
