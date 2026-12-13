"use strict";

function formatMarketCap(cap) {
  return cap >= 1 ? "$" + cap.toFixed(2) + "M" : "$" + (cap * 1000).toFixed(2) + "K";
}

function renderTokenMarket(film) {
  const market = demoMarkets[film.id];
  if (!market) return "";
  const { caps } = market;
  const first = caps[0];
  const last = caps[caps.length - 1];
  const change = Number(((last / first - 1) * 100).toFixed(2));
  const delta = change > 0 ? "+" + change.toFixed(2) : change.toFixed(2);
  const direction = change > 0 ? "up" : change < 0 ? "down" : "flat";
  const low = Math.min(...caps);
  const high = Math.max(...caps);
  const span = high - low;
  const points = caps.map((cap, i) => {
    const x = 4 + i * 292 / (caps.length - 1);
    const y = span ? 39 - (cap - low) * 33 / span : 22;
    return [x.toFixed(2), y.toFixed(2)];
  });
  const line = points.map(([x, y]) => x + "," + y).join(" ");
  const [endX, endY] = points[points.length - 1];
  return `
    <div class="token-market" data-direction="${direction}">
      <span class="token-symbol">$${market.symbol}</span>
      <div class="token-market-values">
        <span><small>市值</small><strong>${formatMarketCap(last)}</strong></span>
        <span class="token-change"><small>24h</small><strong>${delta}%</strong></span>
      </div>
      <svg class="token-chart" viewBox="0 0 300 44" preserveAspectRatio="none" role="img" aria-label="24 小时市值走势，从 ${formatMarketCap(first)} 到 ${formatMarketCap(last)}">
        <polygon points="4,44 ${line} ${endX},44" fill="currentColor" opacity=".08"/>
        <polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        <circle cx="${endX}" cy="${endY}" r="2.8" fill="currentColor"/>
      </svg>
    </div>`;
}

function renderFeaturedFilm(film) {
  return `
    <section class="feature featured-film" aria-labelledby="featured-title">
      <img class="feature-art" src="${film.cover}" alt="" fetchpriority="high">
      <div class="feature-copy">
        <p class="featured-label">首推剧集 <span>· 模拟行情</span></p>
        <h1 id="featured-title">${film.title}</h1>
        ${renderTokenMarket(film)}
        <p class="featured-teaser">${film.teaser}</p>
        <div class="featured-actions">
          <a class="button primary featured-link" ${routeLink("watch-detail", film)}>查看剧集${icon("right")}</a>
          ${voteLink(filmStates.get(film.id))}
        </div>
      </div>
    </section>`;
}

function renderWatchList(main, films, filmStates) {
  const featured = films.find((film) => film.id === "after-last-train");
  renderCatalog(main, {
    heading: "剧集列表",
    count: films.length + " 部作品 · 模拟行情",
    layout: "film-grid",
    featured: featured ? renderFeaturedFilm(featured) : "",
    cards: films.map((film) => {
      const state = filmStates.get(film.id);
      if (film.localProject) {
        const voting = openVoteIds(state).length;
        return `<article class="catalog-card film-card">
          <div class="catalog-art"><img src="${htmlText(film.cover)}" alt="" loading="lazy"></div>
          <div class="catalog-copy">
            <span class="catalog-category">${htmlText(film.genre)} · 社区共创</span>
            <h3>${htmlText(film.title)}</h3>
            <span class="token-symbol">$${htmlText(demoMarkets[film.id].symbol)}</span>
            <p>${htmlText(film.synopsis.slice(0, 60))}${film.synopsis.length > 60 ? "…" : ""}</p>
            <div class="catalog-meta">${publishedExtras(state).length} 个当选节点 · ${voting} 个投票中</div>
            <div class="watch-card-actions">
              <a class="catalog-action card-open" ${routeLink("watch-detail", film)}>查看剧集${icon("right")}</a>
              ${voteLink(state)}
            </div>
          </div>
        </article>`;
      }
      return `
        <article class="catalog-card film-card">
          <div class="catalog-art"><img src="${film.cover}" alt="" loading="lazy" decoding="async"></div>
          <div class="catalog-copy">
            <span class="catalog-category">${film.genre}</span>
            <h3>${film.title}</h3>
            ${renderTokenMarket(film)}
            <p>${film.teaser}</p>
            <div class="catalog-meta">
              ${state && !film.preproduction ? `<span>1 集 · ${mediaTime(episodeDuration(film, state.saved))}</span>
                <span>已解锁 ${state.watched.length} / ${storyEndingIds(state.saved).length} 个结局</span>` : `<span>${state && hasPublicNodes(state) ? "社区共创" : "封面预览"}</span>`}
            </div>
            <div class="watch-card-actions">
              <a class="catalog-action card-open" ${routeLink("watch-detail", film)} aria-label="查看剧集，${htmlText(film.title)}">查看剧集${icon("right")}</a>
              ${voteLink(state)}
            </div>
          </div>
        </article>`;
    }),
    footer: "原创互动短片"
  });
}

function renderStudioList(main, films, filmStates) {
  const projects = films.map((film) => {
    const state = filmStates.get(film.id);
    const access = projectEditAccess(film);
    return { film, state, access, status: crewStatus(state, access) };
  });
  const groups = { all: "全部项目", unassigned: "达标未选岗", pending: "待授权", invited: "已授权待上岗",
    joined: "已加入", short: "持仓不足", empty: "未持仓" };
  const count = (key) => key === "all" ? projects.length : projects.filter(({ status }) => status.group === key).length;
  const filters = walletIsConnected() ? `<div class="project-filters" role="group" aria-label="按参与状态筛选项目">
    ${Object.entries(groups).filter(([key]) => count(key)).map(([key, label]) =>
      `<button type="button" data-project-filter="${key}" aria-pressed="${key === "all"}">${label}<span>${count(key)}</span></button>`).join("")}
  </div>` : `<div class="project-login">
    <span>连接钱包后可查看各项目的持仓达标情况、岗位和授权进度。</span>
    <button type="button" class="button outline" id="project-connect">${icon("wallet")}连接钱包</button>
  </div>`;
  renderCatalog(main, {
    heading: "项目列表",
    count: films.length + " 个项目",
    layout: "project-list", filters,
    cards: projects.map(({ film, state, access, status }) => {
      const edited = access.canEdit && JSON.stringify(state.draft) !== JSON.stringify(state.saved);
      const role = activeCrewRole(state);
      const action = access.balance === null ? "连接钱包" : !access.canEdit ? "查看门槛" : role ? "继续共创" : "进入工作区";
      const stage = hasPublicNodes(state) ? "已在首页展示" : film.localProject ? "项目草稿" : "剧情草稿";
      return `
        <article class="catalog-card project-card" data-project-id="${film.id}">
          <div class="catalog-art"><img src="${htmlText(film.cover)}" alt="" loading="lazy" decoding="async"></div>
          <div class="catalog-copy">
            <div class="project-title"><h2>${htmlText(film.title)}</h2>
              ${access.balance !== null ? `<span class="crew-badge" data-state="${status.group}">${status.label}</span>` : ""}
            </div>
            ${renderProjectAccess(access, access.balance === null)}
            <div class="catalog-meta">
              ${access.canEdit ? `<span>${icon("branch")}${Object.keys(state.saved).length} 个节点 · ${storyEndingIds(state.saved).length} 个结局</span>
                ${film.localProject || film.preproduction ? `<span>${stage}</span>` : ""}
                ${edited ? `<span class="project-status pending">${icon("film")}有待保存的更改</span>` : ""}` : `<span>${htmlText(film.genre)}</span>`}
              ${status.note ? `<span class="participation-note">${status.note}</span>` : ""}
            </div>
            ${renderProjectEarnings(film, state, access)}
          </div>
          <div class="project-actions">
            ${access.balance !== null && !access.canEdit ? buyTokenLink(film) : ""}
            ${voteLink(state)}
            <a class="catalog-action card-open" ${routeLink("studio-detail", film)} aria-label="${action}，${htmlText(film.title)}">${action}${icon("right")}</a>
          </div>
        </article>`;
    }),
    footer: "互动短片编辑台"
  });
  const buttons = main.querySelectorAll("[data-project-filter]");
  if (!walletIsConnected()) main.querySelector("#project-connect").onclick = showWalletConnect;
  const rows = main.querySelectorAll(".project-list > li");
  for (const button of buttons) button.onclick = () => {
    const key = button.dataset.projectFilter;
    for (const tab of buttons) tab.setAttribute("aria-pressed", String(tab === button));
    rows.forEach((row, index) => { row.hidden = key !== "all" && projects[index].status.group !== key; });
    main.querySelector(".catalog-entries .section-meta").textContent = count(key) + " 个项目";
  };
}

function renderProjectEarnings(film, state, { symbol, balance }) {
  const heading = '<h3>我参与的节点</h3>';
  if (balance === null) {
    return `<div class="project-earnings">${heading}<p>连接钱包后查看节点及收入</p></div>`;
  }

  const nodes = walletStoryNodes(film.id, state);
  const total = nodes.reduce((sum, { income }) => sum + income, 0);
  return `
    <div class="project-earnings">
      <div class="project-earnings-header">
        ${heading}
        <span>累计收入 <strong>${tokenNumber(total)} $${symbol}</strong></span>
      </div>
      ${nodes.length ? `<dl>${nodes.map(({ title, income, isDraft, plays }) => `
        <div>
          <dt>${htmlText(title)}${isDraft ? '<span class="project-node-draft">草稿</span>' : ""}</dt>
          <dd>${tokenNumber(income)} $${symbol}${plays.length ? "<small>新增播放待结算</small>" : ""}</dd>
        </div>`).join("")}</dl>` : "<p>暂无我参与的节点</p>"}
    </div>`;
}

function renderProjectAccess({ symbol, balance, editMinimum, canEdit }, showStatus = true) {
  const status = balance === null ? "待连接钱包" : canEdit ? "持仓达标" : balance === 0 ? "未持仓" : "持仓不足";
  return `
    <div class="project-access">
      <span class="project-token">$${symbol}</span>
      <dl>
        <div><dt>当前持仓</dt><dd>${balance === null ? "—" : tokenNumber(balance)}</dd></div>
        <div><dt>共创持币门槛</dt><dd>${tokenNumber(editMinimum)}</dd></div>
      </dl>
      ${showStatus ? `<span class="project-access-status" data-eligible="${canEdit}">${icon(canEdit ? "check" : "lock")}${status}</span>` : ""}
    </div>`;
}

function renderCatalog(main, { heading, count, layout, featured = "", filters = "", cards, footer }) {
  const headingTag = featured ? "h2" : "h1";
  main.innerHTML = `
    <div class="catalog-page page${featured ? " watch-catalog" : ""}">
      ${featured}
      <section class="catalog-entries" aria-labelledby="catalog-heading">
        <div class="section-line">
          <${headingTag} id="catalog-heading">${heading}</${headingTag}>
          <span class="section-meta" aria-live="polite">${count}</span>
        </div>
        ${filters}
        <ul class="catalog-items ${layout}">${cards.map((card) => "<li>" + card + "</li>").join("")}</ul>
      </section>
      <footer class="site-footer"><span>StoryFun</span><span>${footer}</span></footer>
    </div>`;
}

function detailBar(listView, label, section) {
  return `
    <div class="detail-bar">
      <a class="text-button" ${routeLink(listView, null, true)}>${icon("left")}${label}</a>
      <span class="section-meta">${section}</span>
    </div>`;
}

function filmHero(film, actions = "") {
  return `
    <section class="feature${film.story ? "" : " cover-feature"}" aria-labelledby="feature-title">
      <img class="feature-art" src="${htmlText(film.cover)}" alt="">
      <div class="feature-copy">
        <h1 id="feature-title">${htmlText(film.title)}</h1>
        <p class="feature-genre">${htmlText(film.genre)} <span>·</span> ${film.localProject ? "社区共创" : film.story ? "互动剧情" : "封面预览"}</p>
        <p class="feature-desc">${htmlText(film.synopsis)}</p>
        ${actions}
      </div>
    </section>`;
}

function renderCoverDetail(main, film, studio) {
  main.innerHTML = `
    <div class="watch-page page">
      ${studio ? detailBar("studio-list", "返回项目列表", "项目详情") : detailBar("watch-list", "返回剧集列表", "剧集详情")}
      ${filmHero(film, studio ? renderProjectAccess(projectEditAccess(film)) : voteLink(filmStates.get(film.id)))}
      ${studio ? "" : '<div data-extras></div><div data-watch-elections hidden></div><div data-token-detail></div>'}
    </div>`;
  if (!studio) mountTokenDetail(main, film);
}
