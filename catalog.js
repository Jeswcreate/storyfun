"use strict";

function formatMarketCap(cap) {
  return cap >= 1 ? "$" + cap.toFixed(2) + "M" : "$" + (cap * 1000).toFixed(2) + "K";
}

function renderTokenMarket(film) {
  const market = demoMarkets[film.id];
  if (!market) return "";
  if(isPresale(film))return saleCard(film);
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
      <span class="token-symbol">剧币 $${market.symbol}</span>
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

function catalogShortcut(film,featured=false) {
  if (film.localProject) return "";
  if (isPresale(film)) {
    const label = {announced:"定档详情",presale:"参与预售",refund:"退款详情"}[saleStage(film)];
    return `<a class="catalog-shortcut" ${storySectionLink(film,"trade")}>${label}${icon("right")}</a>`;
  }
  if (!routes.has(routeHash("player",film))) return "";
  const recent = latestEpisode(film);
  const resume = recent.progress.started;
  const series = htmlText(editionName(recent));
  const action = resume ? "继续观看" : "开始观看";
  return `<button type="button" class="${featured?"button primary featured-link":"catalog-shortcut"}" data-quick-play="${film.id}" aria-label="${action}，${series}">${icon("play")}${action}${featured?" · "+series:""}</button>`;
}

function seriesLine(film) {
  return `<div class="series-line"><span>同题剧集</span><div>${editionNames(film).map(name=>`<span>《${htmlText(name)}》</span>`).join("")}</div></div>`;
}

function newsContext({news}) {
  return `<div class="news-context">
    <p>${htmlText(news.fact)}</p>
    <a href="${htmlText(news.url)}" target="_blank" rel="noopener noreferrer">来源 · ${htmlText(news.publisher)} <time datetime="${news.date}">${news.date}</time> ↗</a>
  </div>`;
}

function renderFeaturedFilm(film) {
  return `
    <section class="feature featured-film" aria-labelledby="featured-title">
      <img class="feature-art" src="${film.cover}" alt="" fetchpriority="high">
      <div class="feature-copy">
        <p class="featured-label">首推命题 · ${film.topic.news.date} 公告 · AI 配图</p>
        <h1 id="featured-title">${film.title}</h1>
        <p class="featured-teaser">${htmlText(film.topic.brief)}</p>
        ${seriesLine(film)}
        ${renderTokenMarket(film)}
        <div class="featured-actions">
          ${catalogShortcut(film,true)}
          <a class="button outline featured-link" ${routeLink("watch-detail", film)}>命题详情</a>
        </div>
      </div>
    </section>`;
}

function renderFilmCard(film, state) {
  const title = htmlText(film.title);
  const local = film.localProject;
  const teaser = local ? film.synopsis.slice(0, 60) + (film.synopsis.length > 60 ? "…" : "") : "";
  const market = local ? `<span class="token-symbol">$${htmlText(demoMarkets[film.id].symbol)}</span>` : renderTokenMarket(film);
  let meta;
  if (saleStage(film)==="refund") meta="本金和创作费已退回";
  else if (isPresale(film)) meta="统一预售价 "+cashAmount(salePrice(film))+" / 枚";
  else if (local) {
    meta = `${publishedExtras(state).length} 个已发布节点`;
  } else if (film.id === "ninth-window") {
    meta = `剧情路线 · 已解锁 ${ninthWindowRoute.progress.watched.length} / ${storyEndingIds(ninthWindowRoute.story).length} 个结局`;
  } else if (state && !film.preproduction) {
    const list = editions.get(film.id);
    const format = list.length === 1 ? `<span>1 集 · ${mediaTime(episodeDuration(film, state.saved))}</span>` : "";
    const watched = list.reduce((n, item) => n + item.watched.length, 0);
    const total = list.reduce((n, item) => n + storyEndingIds(item.saved).length, 0);
    meta = `${format}<span>已解锁 ${watched} / ${total} 个结局</span>`;
  } else {
    meta = state && hasPublicNodes(state) ? "社区共创" : "封面预览";
  }
  return `
    <article class="catalog-card film-card">
      <div class="catalog-art"><img src="${htmlText(film.cover)}" alt="" loading="lazy" decoding="async">
        ${local?"":`<span class="market-badge" data-stage="${saleStage(film)}">${phaseNames[saleStage(film)]}</span>`}
      </div>
      <div class="catalog-copy">
        <div class="film-heading">
          ${local?"":'<span class="topic-key">命题</span>'}
          <h3><a class="card-open" ${routeLink("watch-detail", film)} aria-label="查看命题，${title}">${title}</a></h3>
          ${local?`<span>${htmlText(film.genre)} · 社区共创</span>`:""}
          ${icon("right")}
        </div>
        ${local ? `<p>${htmlText(teaser)}</p>` : seriesLine(film)}
        ${market}
        <div class="catalog-meta">${meta}${catalogShortcut(film)}</div>
      </div>
    </article>`;
}

function renderWatchList(main, catalog, filmStates) {
  const rank = film => film.id === trainId ? 0 : film.id === "ftx-verdict" ? 1 : 2;
  const films = [...catalog].sort((a,b) => rank(a)-rank(b));
  const featured = films.find((film) => film.id === trainId);
  const stages = {all:"全部", announced:phaseNames.announced, presale:phaseNames.presale, open:phaseNames.open, refund:phaseNames.refund};
  const filters = `<div class="release-filters" role="group" aria-label="按发行阶段筛选命题">
    ${Object.entries(stages).map(([key, name]) =>
      `<button type="button" data-stage-filter="${key}" aria-pressed="${key==="all"}">${name}</button>`).join("")}
  </div>`;
  renderCatalog(main, {
    heading: "新闻命题",
    count: films.length + " 个命题 · 剧情虚构",
    layout: "film-grid", filters,
    featured: featured ? renderFeaturedFilm(featured) : "",
    cards: films.map((film) => renderFilmCard(film, filmStates.get(film.id))),
    footer: "原创互动短片"
  });
  for (const b of main.querySelectorAll("[data-quick-play]")) {
    b.onclick=()=>playEpisode(latestEpisode(filmStates.get(b.dataset.quickPlay).film));
  }
  const buttons = main.querySelectorAll("[data-stage-filter]");
  const rows = main.querySelectorAll(".film-grid > li");
  function filterList(key) {
    let count = 0;
    for (const b of buttons) b.setAttribute("aria-pressed",String(key===b.dataset.stageFilter));
    rows.forEach((row, index)=>{
      row.hidden = key!=="all" && (films[index].localProject || saleStage(films[index])!==key);
      if (!row.hidden) count++;
    });
    main.querySelector(".catalog-entries .section-meta").textContent = count + " 个命题 · 剧情虚构";
  }
  if (history.state?.filmStage in stages) filterList(history.state.filmStage);
  for (const b of buttons) b.onclick=()=>{
    filterList(b.dataset.stageFilter);
    history.replaceState({...history.state, filmStage:b.dataset.stageFilter},"");
  };
}

function renderStudioList(main, films, filmStates) {
  const projects = films.map((film) => {
    const state = filmStates.get(film.id);
    const access = projectEditAccess(film);
    return { film, state, access, status: crewStatus(state, access) };
  });
  // Keep both multi-series cases together, without displacing local drafts.
  const ftxIndex=projects.findIndex(x=>x.film.id===ftxId);
  const featureIndex=projects.findIndex(x=>x.film.id===trainId);
  if(ftxIndex>featureIndex+1&&featureIndex>=0) projects.splice(featureIndex+1,0,projects.splice(ftxIndex,1)[0]);
  const connected = walletIsConnected();
  const groups = { all: "全部项目", unassigned: unassignedCrewLabel, early: "首期制作", paused: "暂未开放",
    joined: "已加入", short: "持仓不足", empty: "未持仓" };
  const counts = { all: projects.length };
  for (const { status } of projects) counts[status.group] = (counts[status.group] || 0) + 1;
  const options = Object.entries(groups).filter(([key]) => counts[key]);
  const selector = connected ? `<select id="project-filter" aria-label="按参与状态筛选项目">
    ${options.map(([key, label]) => `<option value="${key}">${label}（${counts[key]}）</option>`).join("")}
  </select>` : "";
  const filters = connected ? `<div class="project-filters" role="group" aria-label="按参与状态筛选项目">
    ${options.map(([key, label]) =>
      `<button type="button" data-project-filter="${key}" aria-pressed="${key === "all"}">${label}<span>${counts[key]}</span></button>`).join("")}
  </div>` : `<p class="project-login"><button type="button" class="text-button" id="project-connect">连接钱包</button>后查看持仓、岗位和节点收入。</p>`;
  renderCatalog(main, {
    heading: "项目列表",
    count: films.length + " 个项目",
    layout: "project-list", filters, selector,
    cards: projects.map(({ film, state, access, status }) => {
      const works = editions.get(film.id);
      const edited = access.canEdit && works.some(s=>JSON.stringify(s.draft)!==JSON.stringify(s.draftBase));
      const role = activeCrewRole(state);
      const action = !access.canEdit ? "查看门槛" : role ? "继续共创" : "进入工作区";
      const stage = hasPublicNodes(state) ? "已在首页展示" : film.localProject ? "项目草稿" : "剧情草稿";
      return `
        <article class="catalog-card project-card" data-project-id="${film.id}">
          <div class="catalog-art"><img src="${htmlText(film.cover)}" alt="" loading="lazy" decoding="async"></div>
          <div class="catalog-copy">
            <div class="project-title"><h2>${htmlText(film.title)}</h2>
              ${access.balance !== null ? `<span class="crew-badge" data-state="${status.group}">${status.label}</span>` : ""}
            </div>
            ${film.id===ftxId ? `<p class="project-series ftx-roles">${editionNames(film).map((name,i)=>`<span>《${htmlText(name)}》 · ${ftxCrews[i]?.name||"待定"}</span>`).join("")}</p>` : film.topic ? `<p class="project-series">剧集 ${editionNames(film).map(name=>`《${htmlText(name)}》`).join("")}</p>` : ""}
            ${renderProjectAccess(access, false)}
            <div class="catalog-meta">
              ${access.canEdit ? `<span>${icon("branch")}${works.reduce((n,s)=>n+Object.keys(s.draft).length,0)} 个节点 · ${works.reduce((n,s)=>n+storyEndingIds(s.saved).length,0)} 个结局</span>
                ${film.localProject || film.preproduction ? `<span>${stage}</span>` : ""}
                ${edited ? `<span class="project-status pending">${icon("film")}有待保存的更改</span>` : ""}` : ""}
              ${status.note ? `<span class="participation-note">${status.note}</span>` : ""}
            </div>
            ${renderProjectEarnings(film, state, access)}
          </div>
          <div class="project-actions">
            ${access.balance !== null && !access.canEdit ? buyTokenLink(film) : ""}
            ${voteLink(state)}
            ${ftxTry(film,"studio-detail")}
            <a class="catalog-action card-open" ${routeLink("studio-detail", film)} aria-label="${action}，${htmlText(film.title)}">${action}${icon("right")}</a>
          </div>
        </article>`;
    }),
    footer: "互动短片编辑台"
  });
  if (!connected) {
    main.querySelector("#project-connect").onclick = () => showWalletConnect();
    return;
  }
  const buttons = main.querySelectorAll("[data-project-filter]");
  const filter = main.querySelector("#project-filter");
  const rows = main.querySelectorAll(".project-list > li");
  function applyFilter(key) {
    filter.value = key;
    history.replaceState({...history.state, projectFilter:key},"");
    for (const tab of buttons) tab.setAttribute("aria-pressed", String(tab.dataset.projectFilter === key));
    rows.forEach((row, index) => { row.hidden = key !== "all" && projects[index].status.group !== key; });
    main.querySelector(".catalog-entries .section-meta").textContent = counts[key] + " 个项目";
  }
  for (const button of buttons) button.onclick = () => applyFilter(button.dataset.projectFilter);
  filter.onchange = () => applyFilter(filter.value);
  if (counts[history.state?.projectFilter]) applyFilter(history.state.projectFilter);
}

function renderProjectEarnings(film, state, { balance, canEdit }) {
  if (balance === null) return "";
  const nodes=editions.get(film.id).flatMap(item=>walletStoryNodes(film.id,item).map(row=>({
    ...row,edition:item.edition,title:(editions.get(film.id).length>1?editionName(item)+" · ":"")+row.title
  })));
  if (!nodes.length) return "";
  const total = nodes.reduce((sum, { income }) => sum + income, 0);
  return `
    <details class="project-earnings">
      <summary class="project-earnings-header">
        <span>我的节点 · ${nodes.length} ${icon("right")}</span>
        <span>累计收入 <strong>${total?money(total):"正在统计"}</strong></span>
      </summary>
      <dl>${nodes.map(({ id, edition, title, income, isDraft, plays }) => `
        <div>
          <dt>${canEdit?workNodeButton(film,edition,id,title):htmlText(title)}${isDraft ? '<span class="project-node-draft">草稿</span>' : ""}</dt>
          <dd>${income?money(income):"正在统计"}${plays.length ? "<small>新增播放待结算</small>" : ""}</dd>
        </div>`).join("")}</dl>
    </details>`;
}

function renderProjectAccess({ symbol, balance, editMinimum, canEdit, early, stage }, showStatus = true) {
  if(early)return `<div class="project-access"><span class="project-token">$${symbol}</span><span>${stage==="refund"?"未开盘，预售款已退回":stage==="announced"?"定档公示中":canEdit?"首期剧组已获批":"预售期仅获批首期剧组可制作"}</span></div>`;
  const status = balance === null ? "待连接钱包" : canEdit ? "持仓达标" : balance === 0 ? "未持仓" : "持仓不足";
  return `
    <div class="project-access">
      <span class="project-token">$${symbol}</span>
      <dl>
        ${balance === null ? "" : `<div><dt>当前持仓</dt><dd>${tokenNumber(balance)}</dd></div>`}
        <div><dt>共创持币门槛</dt><dd>${tokenNumber(editMinimum)}</dd></div>
      </dl>
      ${showStatus ? `<span class="project-access-status" data-eligible="${canEdit}">${icon(canEdit ? "check" : "lock")}${status}</span>` : ""}
    </div>`;
}

function renderCatalog(main, { heading, count, layout, featured = "", filters = "", selector = "", cards, footer }) {
  const studio=layout==="project-list";
  const headingTag = featured||studio ? "h2" : "h1";
  main.innerHTML = `
    <div class="catalog-page page${featured ? " watch-catalog" : ""}">
      ${studio?studioSectionTabs(false):featured}
      <section class="catalog-entries" aria-labelledby="catalog-heading">
        <div class="section-line">
          <${headingTag} id="catalog-heading"${studio?' class="visually-hidden"':""}>${heading}</${headingTag}>
          ${selector?'<label for="project-filter" class="project-filter-label">按参与状态筛选</label>':""}
          <span class="section-meta${studio ? " visually-hidden" : ""}" aria-live="polite">${count}</span>
          ${layout==="film-grid" ? `<a class="demo-entry" ${routeLink("release-demo")}>${icon("play")}发行演示</a>` : ""}
          ${selector}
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
      <span class="visually-hidden">${section}</span>
    </div>`;
}

function topicRules(film, {application=false, includeNews=false}={}) {
  if(!film.topic)return "";
  const {rules}=film.topic;
  const labels=["事件背景","创作角度","事实边界"];
  const apply=!application&&!isPresale(film);
  return `<div class="topic-guide">
    <details class="topic-rules">
      <summary>命题规则 ${icon("right")}</summary>
      ${application||includeNews?newsContext(film.topic):""}
      <dl>${rules.map((rule,i)=>`<div><dt>${labels[i]}</dt><dd>${htmlText(rule)}</dd></div>`).join("")}</dl>
      <p>剧集中的角色和情节由剧组创作。同题剧集共用 $${demoMarkets[film.id].symbol}。</p>
    </details>
    ${apply?`<a class="text-button" href="#edition/${film.id}" data-route>申请创作剧集 ${icon("right")}</a>`:""}
  </div>`;
}

function filmHero(film, actions = "", format = film.localProject ? "社区共创" : film.story ? "互动剧情" : "封面预览") {
  return `
    <section class="feature${film.story ? "" : " cover-feature"}" aria-labelledby="feature-title">
      <img class="feature-art" src="${htmlText(film.cover)}" alt="">
      <div class="feature-copy">
        ${film.topic ? `<p class="featured-label">新闻命题 · ${htmlText(film.genre)} · AI 配图</p>` : ""}
        <h1 id="feature-title">${htmlText(film.title)}</h1>
        ${film.topic ? newsContext(film.topic) : `<p class="feature-genre">${htmlText(film.genre)} <span>·</span> ${format}</p>
        <p class="feature-desc">${htmlText(film.synopsis)}</p>`}
        ${actions}
      </div>
    </section>`;
}

function renderCoverDetail(main, film, studio) {
  const exhibit = !studio && film.id === "ninth-window";
  const actions = studio ? renderProjectAccess(projectEditAccess(film)) : releaseLink(film);
  main.innerHTML = `
    <div class="watch-page page">
      ${studio ? detailBar("studio-list", "返回项目列表", "项目详情") : detailBar("watch-list", "返回命题列表", "命题详情")}
      ${filmHero(film, actions)}
      ${topicRules(film)}
      <section class="episodes" aria-labelledby="episode-heading">
        <div class="section-line compact episode-heading"><h2 id="episode-heading">同题剧集<small>1 部 · 剧情虚构</small></h2></div>
        <article class="series-preview">
          <img src="${htmlText(film.seriesCover)}" alt="">
          <div><h3>${htmlText(film.seriesTitle)}</h3><p>${htmlText(film.synopsis)}</p></div>
          ${exhibit ? `<button class="button outline" id="story-routes" type="button" aria-haspopup="dialog">${icon("branch")}剧情路线</button>` :
            `<span class="section-meta">封面预览</span>`}
        </article>
      </section>
      ${studio ? "" : '<div data-extras></div><div data-token-detail></div>'}
    </div>`;
  if (exhibit) main.querySelector("#story-routes").onclick = () =>
    showRoutes({...film,title:film.seriesTitle}, ninthWindowRoute.story, ninthWindowRoute.progress);
  if (!studio) mountTokenDetail(main, film);
}
