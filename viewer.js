"use strict";

function episodeDuration(film, story) {
  function durationFrom(id) {
    const node = story[id];
    const duration = film.assets[node.asset]?.duration ?? 0;
    return duration + (node.options ? Math.max(...node.options.map((option) => durationFrom(option.target))) : 0);
  }
  return durationFrom("opening") + durationFrom("choice");
}

function renderWatchDetail(main, film, story, watched, start, routes) {
  const mediaAssets = film.assets;
  main.innerHTML = `
    <div class="watch-page page">
      ${detailBar("watch-list", "返回剧集列表", "剧集详情")}
      ${filmHero(film, `
        <div class="actions">
          <button class="button primary" id="start-film" type="button">${icon("play")}开始观看</button>
          <button class="button outline" id="story-routes" type="button">${icon("branch")}剧情路线</button>
        </div>`)}
      <section class="episodes" aria-labelledby="episode-heading">
        <div class="section-line compact">
          <h2 id="episode-heading">剧集</h2>
          <span class="section-meta"><span class="accent">${watched.length}</span> / ${storyEndingIds(story).length} 个结局</span>
        </div>
        <button class="episode" id="episode-link" type="button" aria-label="播放第 1 集 ${htmlText(story.opening.title)}">
          <img src="${mediaAssets[story.opening.asset].poster}" alt="">
          <span class="episode-index">01</span>
          <span class="episode-copy"><strong>${htmlText(story.opening.title)}</strong><span>${film.teaser}</span></span>
          <span class="episode-time">${mediaTime(episodeDuration(film, story))}</span>
          <span class="episode-play">${icon("play")}</span>
        </button>
      </section>
      <div data-extras></div>
      <div data-token-detail></div>
      <footer class="site-footer"><span>StoryFun</span><span>原创互动短片</span></footer>
    </div>`;
  mountTokenDetail(main, film);
  main.querySelector("#start-film").onclick = start;
  main.querySelector("#episode-link").onclick = start;
  main.querySelector("#story-routes").onclick = routes;
}

function mountPlayer(main, { film, story, preview, draftPreview, onBack, onVisit, progress, initialNode, onPlay, onExtra }) {
  const { watched } = progress;
  const abort = new AbortController();
  const mediaAssets = film.assets;
  const sound = { muted: false, subtitles: true };
  const endings = storyEndingIds(story);
  const layered = storyChoiceIds(story).length > 1;
  let scene = "opening";
  let choosing = false;
  let lastChoice = "choice";
  let video = null;

  main.innerHTML = `
    <div class="player-page page">
      <div class="player-heading">
        <button class="text-button" id="player-back" type="button">${icon("left")}${preview ? "返回项目详情" : "返回剧集详情"}</button>
        <h1>${htmlText(story.opening.title)}</h1>
        <span class="player-type">${draftPreview ? "草稿预览" : preview ? "只读预览" : "第 1 集"}</span>
      </div>
      <section class="player-frame" aria-label="互动影片">
        <div id="scene" class="scene"></div>
        <div id="controls" class="controls"></div>
      </section>
      <div class="player-below">
        <button class="text-button" id="player-routes" type="button">${icon("branch")}剧情路线</button>
        <ol id="steps" class="stepper" aria-label="剧情进度"></ol>
        <button class="text-button skip-choice" id="skip-choice" type="button">跳到选择${icon("right")}</button>
      </div>
    </div>`;
  const frame = main.querySelector(".player-frame");
  const area = main.querySelector("#scene");
  const controls = main.querySelector("#controls");
  const skip = main.querySelector("#skip-choice");
  const steps = main.querySelector("#steps");
  main.querySelector("#player-back").onclick = onBack;
  main.querySelector("#player-routes").onclick = () => {
    video?.pause();
    showRoutes(film, story, { ...progress, current: scene }, jumpTo);
  };
  skip.onclick = () => showChoice(scene === "opening" ? "choice" : scene, true);

  function updateProgress() {
    const labels = layered ? ["开场", "第一次选择", "第二次选择", "结局"] : ["开场", "选择", "结局"];
    const index = scene === "opening" ? 0 : scene === "choice" ? 1 : story[scene].options ? 2 : labels.length - 1;
    steps.style.setProperty("--step-count", labels.length);
    steps.innerHTML = labels.map((label, i) => `
      <li ${i === index ? 'aria-current="step"' : ""} class="${i < index ? "done" : ""}">
        <span class="step-dot">${i < index ? icon("check") : ""}</span><span>${label}</span>
      </li>`).join("");
    skip.hidden = choosing || (scene !== "opening" && !story[scene].options);
  }

  function drawControls(asset) {
    controls.innerHTML = `
      <button class="icon-button" type="button" data-control="play" aria-label="播放" ${video ? "" : "disabled"}>${icon("play")}</button>
      <span class="time-readout"><span id="played">00:00</span><span class="slash"> / </span><span id="duration">${mediaTime(asset.duration)}</span></span>
      <input type="range" class="seek" aria-label="播放进度" min="0" max="${asset.duration}" value="0" step="0.1" ${video ? "" : "disabled"}>
      <button class="icon-button" type="button" data-control="captions" aria-label="字幕" aria-pressed="${sound.subtitles}">${icon("captions")}</button>
      <button class="icon-button" type="button" data-control="mute" aria-label="${sound.muted ? "取消静音" : "静音"}">${icon(sound.muted ? "mute" : "volume")}</button>
      <button class="icon-button" type="button" data-control="fullscreen" aria-label="切换全屏">${icon("fullscreen")}</button>`;
    const volume = controls.querySelector('[data-control="mute"]');
    volume.onclick = () => {
      sound.muted = !sound.muted;
      if (video) video.muted = sound.muted;
      volume.innerHTML = icon(sound.muted ? "mute" : "volume");
      volume.setAttribute("aria-label", sound.muted ? "取消静音" : "静音");
    };
    const captions = controls.querySelector('[data-control="captions"]');
    captions.onclick = () => {
      sound.subtitles = !sound.subtitles;
      captions.setAttribute("aria-pressed", String(sound.subtitles));
      const caption = area.querySelector(".caption");
      if (caption) caption.hidden = !sound.subtitles || !caption.textContent;
    };
    controls.querySelector('[data-control="fullscreen"]').onclick = async () => {
      if (document.fullscreenElement === frame) {
        await document.exitFullscreen();
      } else if (frame.classList.contains("expanded")) {
        frame.classList.remove("expanded");
      } else {
        try {
          await frame.requestFullscreen();
        } catch {
          frame.classList.add("expanded");
        }
      }
    };
  }

  function drawCompletedControls(asset) {
    drawControls(asset);
    controls.querySelector("#played").textContent = mediaTime(asset.duration);
    controls.querySelector(".seek").value = asset.duration;
    controls.querySelector(".seek").style.setProperty("--played", "100%");
  }

  function showChoice(id, focus) {
    video?.pause();
    video = null;
    choosing = true;
    scene = id;
    lastChoice = id;
    onVisit(id);
    const node = story[id];
    const asset = mediaAssets[node.asset ?? story.opening.asset];
    area.innerHTML = `
      <img class="scene-art" src="${node.asset ? asset.poster : film.cover}" alt="">
      <div class="decision scene-overlay">
        <div class="scene-label">${icon("branch")}${layered ? (id === "choice" ? "第一次选择" : "第二次选择") : "剧情选择"}</div>
        <h2 id="choice-title" tabindex="-1">${htmlText(node.prompt)}</h2>
        <div class="choice-buttons">
          ${node.options.map((option, i) => `
            <button class="choice-button" type="button" data-target="${option.target}">
              <span class="choice-letter">${optionLetter(i)}</span>
              <span>${htmlText(option.label)}</span>${icon("right")}
            </button>`).join("")}
        </div>
      </div>`;
    for (const button of area.querySelectorAll("[data-target]")) {
      button.onclick = () => playScene(button.dataset.target, true);
    }
    drawCompletedControls(asset);
    updateProgress();
    if (focus) area.querySelector("#choice-title").focus({ preventScroll: true });
  }

  function showEnding() {
    video?.pause();
    choosing = false;
    if (!watched.includes(scene)) watched.push(scene);
    onVisit(scene);
    const ending = story[scene];
    const extras = publishedExtras(filmStates.get(film.id)).filter((id) => story[id]?.parent === scene);
    const asset = mediaAssets[ending.asset];
    const reached = watched.length;
    video = null;
    area.innerHTML = `
      <img class="scene-art" src="${asset.poster}" alt="">
      <div class="ending scene-overlay">
        <div class="scene-label">${icon("flag")}结局 ${endLetter(scene)} · 已解锁 ${reached} / ${endings.length}</div>
        <h2 id="ending-title" tabindex="-1">${htmlText(ending.title)}</h2>
        <p>${htmlText(ending.summary)}</p>
        ${extras.length ? `<div class="actions">${extras.map((id) => `<button class="button outline" type="button" data-extra="${id}">${icon("play")}继续观看 · ${htmlText(story[id].title)}</button>`).join("")}</div>` : ""}
        <div class="actions">
          <button class="button primary" id="again-choice" type="button">${icon("redo")}回到选择</button>
          <button class="button outline" id="replay-ending" type="button">${icon("play")}重看结局</button>
          ${lastChoice === "choice" ? "" : '<button class="button outline" id="first-choice" type="button">重选路线</button>'}
        </div>
      </div>`;
    for (const button of area.querySelectorAll("[data-extra]")) button.onclick = () => onExtra(button.dataset.extra);
    area.querySelector("#again-choice").onclick = () => showChoice(lastChoice, true);
    area.querySelector("#replay-ending").onclick = () => playScene(scene, true);
    const restart = area.querySelector("#first-choice");
    if (restart) restart.onclick = () => showChoice("choice", true);
    drawCompletedControls(asset);
    updateProgress();
    area.querySelector("#ending-title").focus({ preventScroll: true });
  }

  function playScene(id, autoplay) {
    video?.pause();
    scene = id;
    choosing = false;
    const node = story[id];
    const asset = mediaAssets[node.asset];
    area.innerHTML = `
      <video class="scene-video" preload="auto" playsinline src="${asset.file}" poster="${asset.poster}" aria-label="${htmlText(node.title)}"></video>
      ${preview ? "" : '<span class="current-branch-label playback-current-branch">当前分支视频</span>'}
      <div class="caption" hidden></div>
      <div class="scene-error" role="status" hidden>片段暂时无法加载。请选择「${id === "opening" || node.options ? "跳到选择" : "查看结局"}」继续。</div>
      ${id === "opening" || node.options ? "" : '<button class="button outline scene-skip" type="button">查看结局</button>'}`;
    const current = area.querySelector("video");
    video = current;
    current.muted = sound.muted;
    const caption = area.querySelector(".caption");
    drawControls(asset);
    const playButton = controls.querySelector('[data-control="play"]');
    const seek = controls.querySelector(".seek");
    const time = controls.querySelector("#played");
    const runtime = controls.querySelector("#duration");

    function syncTime() {
      const duration = Number.isFinite(current.duration) ? current.duration : asset.duration;
      seek.max = duration;
      seek.value = current.currentTime;
      seek.style.setProperty("--played", `${current.currentTime / duration * 100}%`);
      time.textContent = mediaTime(current.currentTime);
      runtime.textContent = mediaTime(Math.round(duration));
      const cue = asset.captions.find(([start, end]) => start <= current.currentTime && current.currentTime < end);
      caption.textContent = cue ? cue[2] : "";
      caption.hidden = !sound.subtitles || !cue;
    }

    function syncPlay() {
      playButton.innerHTML = icon(current.paused ? "play" : "pause");
      playButton.setAttribute("aria-label", current.paused ? "播放" : "暂停");
    }

    function tryPlay() {
      current.play().catch(() => syncPlay());
    }

    function togglePlay() {
      if (current.paused) tryPlay();
      else current.pause();
    }

    playButton.onclick = togglePlay;
    current.onclick = togglePlay;
    seek.oninput = () => {
      if (Number.isFinite(current.duration)) current.currentTime = Number(seek.value);
      syncTime();
    };
    current.addEventListener("loadedmetadata", syncTime);
    current.addEventListener("timeupdate", syncTime);
    current.addEventListener("play", syncPlay);
    if (!preview) current.addEventListener("playing", () => {
      if (video !== current) return;
      onVisit(id);
    }, { once: true });
    current.addEventListener("pause", syncPlay);
    current.addEventListener("ended", () => {
      if (video !== current) return;
      if(!preview) onPlay(id,current);
      if (id === "opening" && mediaAssets[story.choice.asset]) playScene("choice", true);
      else if (id === "opening" || node.options) showChoice(id === "opening" ? "choice" : id, true);
      else showEnding();
    });
    current.addEventListener("error", () => {
      if (video !== current) return;
      area.querySelector(".scene-error").hidden = false;
    });
    if (id !== "opening" && !node.options) area.querySelector(".scene-skip").onclick = showEnding;
    updateProgress();
    if (autoplay) {
      playButton.focus({ preventScroll: true });
      tryPlay();
    }
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.querySelector("#sheet").open) frame.classList.remove("expanded");
  }, { signal: abort.signal });
  function jumpTo(id) {
    if (endings.includes(id)) {
      if (!preview && !watched.includes(id) && !progress.seen.includes(id) && scene !== id) return;
      lastChoice = storyChoiceIds(story).find((key) => story[key].options.some((o) => o.target === id)) ?? "choice";
    }
    if (story[id].options && !mediaAssets[story[id].asset]) showChoice(id, true);
    else playScene(id, true);
  }
  jumpTo(initialNode ?? "opening");

  return () => {
    video?.pause();
    abort.abort();
    if (document.fullscreenElement === frame) document.exitFullscreen().catch(() => {});
  };
}
