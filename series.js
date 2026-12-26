"use strict";

// Public audience counters are independent of the valid plays used for settlement.
// Use the permanent edition index, never the position in the sorted list.
const audienceSamples = {
  bid:[[68352,3621]], bybit:[[82410,4218]], treasury:[[26348,1804]], listing:[[39108,2575]],
  "after-last-train": [[182436,8360],[63457,2458],[115809,5126]],
  "ftx-verdict": [[97960,4862],[153284,7210],[51820,2396]],
  "fog-harbor": [[37286,1557]],
  "sunday-lost-and-found": [[28962,968]]
};
const audienceKey = "storyfun-audience-v1";
const audience = readLocal(audienceKey,{});

function seriesKey(item) {
  return item.entryId || item.film.id + ":" + (item.head??item.edition);
}

function seriesStats(item) {
  const local = audience[seriesKey(item)] || {};
  const [plays, hearts] = (!item.publication && marketDramas[item.film.id]?.[item.head]?.plays) || audienceSamples[item.film.id]?.[item.head??item.edition] || [0,0];
  return { plays: plays + (local.viewers?.length || 0), hearts: hearts + Number(!!local.liked),
    liked: !!local.liked, favorite: !!local.favorite };
}

function updateAudience(item, patch) {
  const key = seriesKey(item);
  audience[key] = {...audience[key], ...patch};
  if(!writeLocal(audienceKey,audience)) notify("本次操作仅保留到刷新前");
}

function compactCount(count) {
  return count < 10000 ? count.toLocaleString("zh-CN") : +(count/10000).toFixed(1) + "万";
}

function seriesInteractions(item) {
  const {plays, hearts, liked, favorite} = seriesStats(item);
  return `<span class="series-plays" aria-label="${plays} 次播放" title="${plays.toLocaleString("zh-CN")} 次播放">${icon("views")}${plays.toLocaleString("zh-CN")} 播放</span>
    <button type="button" data-social="liked" aria-label="${liked?"取消点赞":"点赞"}，${hearts} 赞" aria-pressed="${liked}" title="${liked?"取消点赞":"点赞"}">${icon("heart")}<span>${compactCount(hearts)}</span></button>
    <button type="button" data-social="favorite" aria-label="${favorite?"取消收藏":"收藏"}" aria-pressed="${favorite}">${icon("bookmark")}<span>${favorite?"已收藏":"收藏"}</span></button>`;
}

function bindInteractions(row, item) {
  const controls=row.querySelector(".series-social");
  controls.onclick=event=>{
    const button=event.target.closest("[data-social]");
    if(!button)return;
    const key=button.dataset.social;
    updateAudience(item,{[key]:!seriesStats(item)[key]});
    controls.innerHTML=seriesInteractions(item);
    controls.querySelector(`[data-social="${key}"]`).focus({preventScroll:true});
  };
}

function savedSeries() {
  return films.flatMap(seriesList).filter(item=>seriesStats(item).favorite);
}

function favoritesEntry() {
  if (!savedSeries().length) return "";
  return `<button type="button" class="text-button" id="favorites" aria-haspopup="dialog">${icon("bookmark")}我的收藏</button>`;
}

function showFavorites() {
  const saved=savedSeries();
  openSheet("我的收藏",`<div class="saved-series">${saved.map((item,i)=>`
    <button type="button" data-favorite="${i}">
      <img src="${htmlText(item.film.seriesCover||item.film.cover)}" alt="">
      <span><strong>${htmlText(seriesName(item))}</strong><small>${htmlText(item.film.title)}</small></span>${icon("right")}
    </button>`).join("")}</div>`);
  for(const b of sheet.querySelectorAll("[data-favorite]")) b.onclick=()=>{
    const item=saved[b.dataset.favorite];
    navigate(routes.get(routeHash("watch-detail",item.film)));
    locateSeries(seriesKey(item));
  };
}

// Public support uses one slot per series, even as new chapters are released.
function publicSeries(film) {
  return editions.get(film.id).filter(s=>!s.part);
}

function countSeriesPlay(item) {
  if(!walletIsConnected() || !mayWatch(item.film))return;
  const viewers=audience[seriesKey(item)]?.viewers || [];
  if(!viewers.includes(demoWallet.address))updateAudience(item,{viewers:[...viewers,demoWallet.address]});
}

function locateSeries(key) {
  const row=main.querySelector(`[data-series-key="${key}"]`);
  row?.scrollIntoView({block:"center"});
  row?.querySelector("button")?.focus({preventScroll:true});
}

function seriesName(item) {
  return item.film.seriesTitle||editionNames(item.film)[item.head??item.edition]||"原版";
}

function seriesList(film) {
  return publicSeries(film).sort((a,b)=>seriesStats(b).plays-seriesStats(a).plays);
}

function seriesCrew({film,edition,head,publication}) {
  edition=head??edition;
  if(publication)return publication.group;
  if(hasChapterBallots(film))return sampleDirector(film,edition)?.name;
  return film.id===trainId ? [crewHistory.light.name,crewHistory.ticket.name,"星野剧组"][edition] : "";
}

function seriesRow(item) {
  const { film, edition, saved, progress }=item;
  const name=seriesName(item);
  const crew=seriesCrew(item);
  const playable=!film.preproduction;
  const exhibit=!item.entryId && film.id==="ninth-window";
  const sale=saleFor(film);
  const delivery=sale?.status==="refund" && sale.complete!=null && publicSeries(film).length===1
    ? (sale.complete?"已按时审核上架":"未按时审核上架") : "";
  const byline=[film.perspective,crew,delivery].filter(Boolean).join(" · ");
  const parts=chapterList(item),recent=recentChapter(parts);
  const resume=playable && recent.progress.started ? (parts.length>1?"第 "+episodeNo(recent)+" 集 · ":"")+playbackLabel(recent) : "";
  const art=`<span class="episode-art">
      <img src="${htmlText(film.seriesCover || film.cover)}" alt="">
      ${playable?`<span class="episode-time">${parts.length>1?"全 "+parts.length+" 集":mediaTime(episodeDuration(film,saved))}</span>`:""}
    </span>`;
  const copy=`<span class="episode-copy">
      <strong>${htmlText(name)}</strong>
      ${byline?`<span class="episode-title">${htmlText(byline)}</span>`:""}
      <span class="episode-description">${htmlText(film.teaser || film.synopsis)}</span>
      ${resume?`<span class="episode-resume">${htmlText(resume)}</span>`:""}
    </span>`;
  return `<article class="series-row" data-series-key="${seriesKey(item)}" aria-label="${htmlText(name)}">
    ${playable ? `<button type="button" class="episode" data-play-edition="${edition}" aria-label="${resume?"继续观看":"开始观看"}，${htmlText(name)}">
      ${art}${copy}<span class="episode-play">${icon("play")}</span></button>`:
      `<div class="episode cover-only">${art}${copy}</div>`}
    <div class="series-tools">
      <div class="series-social">${seriesInteractions(item)}</div>
      ${playable || exhibit ? `<button type="button" class="text-button" data-map="${edition}" aria-haspopup="dialog" aria-label="${htmlText(name)}，剧情路线">${icon("branch")}剧情路线</button>`:""}
    </div>
  </article>`;
}

function renderWatchDetail(main, state) {
  const film=editions.get(state.film.id)[0].film;
  const list = seriesList(film);
  const submit = canSubmitSeries(film)
    ? `<a class="button primary submit-series" data-route href="#edition/${film.id}">${icon("plus")}提交剧集</a>` : "";
  main.innerHTML = `
    <div class="watch-page page">
      ${detailBar("watch-list", "返回叙事列表", "叙事详情", releaseLink(film))}
      ${filmHero(film)}
      <section class="episodes" aria-labelledby="episode-heading">
        <div class="section-line compact episode-heading">
          <h2 id="episode-heading">剧集${list.length>1?"<small>按播放量排序</small>":""}</h2>
          ${list.some(item=>!item.film.preproduction) ? `<button type="button" class="text-button" id="public-share" aria-haspopup="dialog">${icon("people")}署名与分配</button>`:""}
          ${submit}
        </div>
        ${list.map(seriesRow).join("")}
      </section>
      <div data-extras></div>
      <div data-token-detail></div>
    </div>`;
  if(earlyPhase(film))mountPlans(main.querySelector(".episodes"),film);
  mountTokenDetail(main, film);
  main.querySelectorAll(".series-row").forEach((row,i)=>{
    const item=list[i];
    bindInteractions(row,item);
    const play=row.querySelector("[data-play-edition]");
    if(play) play.onclick=()=>playEpisode(recentChapter(chapterList(item)));
    const map=row.querySelector("[data-map]");
    if(map) map.onclick=()=>film.id==="ninth-window"
      ? showRoutes({...film,title:film.seriesTitle}, ninthWindowRoute.story, ninthWindowRoute.progress)
      : showEpisodeRoutes(recentChapter(chapterList(item)));
  });
  const credits=main.querySelector("#public-share");
  if(credits)credits.onclick=()=>publishedSplits(list.find(item=>!item.film.preproduction));
}
