"use strict";

const localProjectsKey = "storyfun-project-drafts-v1";
const localProjectDrafts = readLocal(localProjectsKey, []);
const graduationThresholds = { ETH: "4.2 ETH", AMD: "16.665504 AMD", USDG: "10,000 USDG" };
const launchFee = "0.0005 ETH";
const walletAddressPattern = /^0x[0-9a-fA-F]{40}$/;

function localProjectFilm(project) {
  demoMarkets[project.id] = { symbol: project.token.symbol, balance: project.demoHolding ?? 1, editMinimum: project.minimum ?? 1 };
  return {
    id: project.id,
    title: project.title,
    genre: project.genre || "未分类",
    synopsis: project.synopsis,
    cover: project.cover || project.token.image || "assets/storyfun-logo.png",
    story: {}, assets: { sample: { ...trainAssets.opening, title: "示例片段 · 零点来电" } }, comments: [], localProject: true
  };
}

async function readProjectImage(file) {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 800 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.8);
  } finally {
    image.close();
  }
}

function renderCreateProject(main, saveProject) {
  function imageField(name, label) {
    return `<label class="launch-field launch-image-field">
      <span>${label} <small>选填</small></span>
      <input name="${name}" type="file" accept="image/png,image/jpeg,image/webp">
      <span class="launch-upload">${icon("plus")}<span>上传图片<small>PNG、JPG、WebP · 最大 5 MB</small></span></span>
      <span data-file-status="${name}" role="status"></span>
    </label>`;
  }

  main.innerHTML = `
    <div class="create-page page">
      ${detailBar("studio-list", "返回项目列表", "")}
      <h1>创建项目</h1>
      <div class="launch-layout">
        <form id="create-project-form" class="launch-form">
          <section class="launch-section" aria-labelledby="launch-project-title">
            <h2 id="launch-project-title">故事信息</h2>
            <div class="launch-fields-pair">
              <label class="launch-field"><span>项目名称</span><input name="title" maxlength="40" placeholder="输入故事名称" required></label>
              <label class="launch-field"><span>题材 <small>选填</small></span><input name="genre" maxlength="20" placeholder="例如：都市悬疑"></label>
            </div>
            <label class="launch-field"><span>故事简介</span><textarea name="synopsis" rows="3" maxlength="500" placeholder="简要介绍故事和核心冲突" required></textarea></label>
            ${imageField("cover", "故事封面")}
            <div class="launch-fields-pair">
              <label class="launch-field"><span>共创持币门槛</span><input type="number" name="minimum" min="1" step="1" value="1" required></label>
              <label class="launch-field"><span>我的演示持仓</span><input type="number" name="demoHolding" min="0" step="1" value="1" required><small>仅用于本地演示岗位准入与投票</small></label>
            </div>
          </section>
          <section class="launch-section" aria-labelledby="launch-token-title">
            <h2 id="launch-token-title">Token 信息</h2>
            <div class="launch-fields-pair">
              <label class="launch-field"><span>Token 名称</span><input name="tokenName" maxlength="32" placeholder="输入 Token 名称" required><small data-name-count>0 / 32</small></label>
              <label class="launch-field"><span>Token 代码（Symbol）</span><input name="symbol" maxlength="10" pattern="[A-Za-z0-9]{1,10}" title="使用 1–10 个字母或数字" placeholder="例如：STORY" required><small data-symbol-count>0 / 10</small></label>
            </div>
            <label class="launch-field"><span>Token 描述</span><textarea name="description" rows="4" maxlength="500" placeholder="简要介绍 Token 和社区" required></textarea></label>
            ${imageField("tokenImage", "Token 图片")}
            <div class="launch-fields-pair">
              <label class="launch-field"><span>X 主页 <small>选填</small></span><input name="x" type="url" placeholder="https://x.com/handle"></label>
              <label class="launch-field"><span>Telegram <small>选填</small></span><input name="telegram" type="url" placeholder="https://t.me/community"></label>
            </div>
          </section>
          <section class="launch-section" aria-labelledby="launch-settings-title">
            <h2 id="launch-settings-title">发行设置</h2>
            <div class="launch-fields-pair">
              <label class="launch-field"><span>配对资产</span><select name="pair">${Object.keys(graduationThresholds).map((pair) => `<option value="${pair}">${pair}</option>`).join("")}</select><small data-pair-threshold>毕业门槛 4.2 ETH</small></label>
              <div class="launch-field"><label for="launch-buy">开发者买入 <small>选填</small></label><div class="launch-inline-field"><input id="launch-buy" name="buy" type="number" min="0" step="any" placeholder="0"><span data-buy-unit>ETH</span><button type="button" class="button outline" id="launch-max" disabled>最大</button></div><small data-buy-balance></small></div>
            </div>
          </section>
          <details class="launch-section launch-advanced" open>
            <summary>高级设置</summary>
            <div class="launch-fields-pair">
              <label class="launch-field"><span>创作者钱包 <small>选填</small></span><input name="creator" placeholder="0x…" pattern="0x[0-9a-fA-F]{40}" title="输入有效的钱包地址"><small>留空时使用当前钱包接收创作者手续费</small></label>
              <label class="launch-field"><span>创作者税（%）</span><input name="tax" type="number" min="0" max="10" step="0.1" value="0"><small>总交易费 1.00%</small></label>
            </div>
            <div class="launch-field">
              <label for="launch-exemption">狙击税豁免地址 <small>选填</small></label>
              <div class="launch-inline-field"><input id="launch-exemption" name="exemption" placeholder="0x 钱包地址"><button type="button" class="button outline" id="launch-add-exemption" disabled>添加</button></div>
              <div class="launch-exemptions" data-exemptions hidden></div>
              <small>开盘狙击税从 99% 起，在 3 秒内降至 0</small>
            </div>
          </details>
          <div class="launch-submit">
            <div><strong>发行费 ${launchFee}</strong><p>保存为本地草稿</p></div>
            <button type="submit" class="button primary" id="save-project-draft">${icon("save")}保存项目草稿</button>
            <p class="launch-error" data-project-error role="alert" hidden></p>
          </div>
        </form>
        <aside class="launch-preview" aria-labelledby="launch-preview-title">
          <p id="launch-preview-title">Token 预览</p>
          <div class="launch-preview-image">
            <div data-preview-placeholder>${icon("image")}<span>暂无图片</span></div>
            <img data-preview-photo alt="Token 图片" hidden>
          </div>
          <h2 data-preview-name>你的 Token 名称</h2>
          <p data-preview-symbol>$TOKEN</p>
          <p data-preview-description hidden></p>
          <h3>发行详情</h3>
          <dl>
            <div><dt>发行费</dt><dd>${launchFee}</dd></div>
            <div><dt>配对资产</dt><dd data-preview-pair>ETH</dd></div>
            <div><dt>交易费</dt><dd>1.00%</dd></div>
            <div><dt>开盘保护</dt><dd>99% 狙击税 · 3 秒</dd></div>
            <div><dt>毕业门槛</dt><dd data-preview-threshold>4.2 ETH</dd></div>
            <div><dt>流动性</dt><dd>毕业后锁定</dd></div>
            <div><dt>手续费接收方</dt><dd data-preview-creator>创作者</dd></div>
          </dl>
        </aside>
      </div>
    </div>`;

  const form = main.querySelector("#create-project-form");
  const fields = form.elements;
  const find = (selector) => main.querySelector(selector);
  const maxBuy = find("#launch-max");
  const addExemption = find("#launch-add-exemption");
  const exemptAddresses = [];
  const imageReads = new Map();
  const save = find("#save-project-draft");
  const error = find("[data-project-error]");
  const availableBuy = () => fields.pair.value === "ETH" && walletIsConnected() ? demoWallet.ethBalance : 0;

  function updatePreview() {
    const pair = fields.pair.value;
    const description = fields.description.value.trim();
    const creator = fields.creator.value.trim();
    find("[data-preview-name]").textContent = fields.tokenName.value.trim() || "你的 Token 名称";
    find("[data-preview-symbol]").textContent = "$" + (fields.symbol.value.trim().toUpperCase() || "TOKEN");
    find("[data-preview-description]").textContent = description;
    find("[data-preview-description]").hidden = !description;
    find("[data-name-count]").textContent = fields.tokenName.value.length + " / 32";
    find("[data-symbol-count]").textContent = fields.symbol.value.length + " / 10";
    find("[data-buy-unit]").textContent = pair;
    find("[data-buy-balance]").textContent = `可用 ${walletIsConnected() ? availableBuy() : "—"} ${pair}`;
    find("[data-pair-threshold]").textContent = "毕业门槛 " + graduationThresholds[pair];
    find("[data-preview-pair]").textContent = pair;
    find("[data-preview-threshold]").textContent = graduationThresholds[pair];
    find("[data-preview-creator]").textContent = creator.length > 18 ? creator.slice(0, 8) + "…" + creator.slice(-4) : creator || "创作者";
    maxBuy.disabled = !availableBuy();
    addExemption.disabled = !fields.exemption.value.trim();
  }

  function exemptionList() {
    const list = find("[data-exemptions]");
    list.hidden = !exemptAddresses.length;
    list.innerHTML = exemptAddresses.map((address, index) => `<span>${address}<button type="button" data-remove-exemption="${index}" aria-label="移除 ${address}">${icon("close")}</button></span>`).join("");
    list.onclick = (event) => {
      const button = event.target.closest("[data-remove-exemption]");
      if (!button) return;
      exemptAddresses.splice(Number(button.dataset.removeExemption), 1);
      exemptionList();
      fields.exemption.focus();
    };
  }

  function addExemptAddress() {
    const address = fields.exemption.value.trim();
    if (!walletAddressPattern.test(address)) {
      fields.exemption.setCustomValidity("请输入有效的钱包地址");
      fields.exemption.reportValidity();
      return false;
    }
    if (!exemptAddresses.some((existing) => existing.toLowerCase() === address.toLowerCase())) exemptAddresses.push(address);
    fields.exemption.value = "";
    exemptionList();
    updatePreview();
    return true;
  }

  for (const name of ["cover", "tokenImage"]) {
    const input = fields[name];
    const fileStatus = find(`[data-file-status="${name}"]`);
    input.onchange = () => {
      const file = input.files[0];
      const valid = !file || (/^image\/(png|jpeg|webp)$/.test(file.type) && file.size <= 5 * 1024 * 1024);
      input.setCustomValidity(valid ? "" : "请上传 5 MB 以内的 PNG、JPG 或 WebP 图片");
      const pending = file && valid ? readProjectImage(file).catch(() => "") : Promise.resolve("");
      imageReads.set(name, pending);
      pending.then((image) => {
        if (imageReads.get(name) !== pending) return;
        fileStatus.textContent = image ? file.name : file ? "图片读取失败，请重新选择。" : "";
        if (file && valid && !image) input.setCustomValidity("无法读取这张图片，请重新选择");
        if (name !== "tokenImage") return;
        const photo = find("[data-preview-photo]");
        if (photo && form.isConnected) {
          if (image) photo.src = image;
          else photo.removeAttribute("src");
          photo.hidden = !image;
          find("[data-preview-placeholder]").hidden = Boolean(image);
        }
      });
    };
  }

  form.oninput = (event) => {
    event.target.setCustomValidity("");
    if (event.target === fields.symbol) fields.symbol.value = fields.symbol.value.toUpperCase();
    error.hidden = true;
    updatePreview();
  };
  form.addEventListener("walletchange", updatePreview);
  maxBuy.onclick = () => { fields.buy.value = availableBuy(); };
  addExemption.onclick = () => { addExemptAddress(); fields.exemption.focus(); };
  fields.exemption.onkeydown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (!addExemption.disabled) addExemptAddress();
  };

  form.onsubmit = async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    const value = (name) => fields[name].value.trim();
    for (const name of ["title", "synopsis", "tokenName", "description"]) {
      if (value(name)) continue;
      fields[name].setCustomValidity("请填写此项");
      fields[name].reportValidity();
      return;
    }
    if (value("exemption") && !addExemptAddress()) return;
    if (!walletIsConnected()) {
      showWalletConnect(() => save.focus());
      return;
    }
    const project = {
      minimum: Number(value("minimum")), demoHolding: Number(value("demoHolding")),
      id: "project-" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)),
      title: value("title"), genre: value("genre"), synopsis: value("synopsis"),
      token: {
        name: value("tokenName"), symbol: value("symbol").toUpperCase(), description: value("description"),
        x: value("x"), telegram: value("telegram"), pair: value("pair"), buy: Number(value("buy")),
        creator: value("creator"), tax: Number(value("tax")), exemptions: [...exemptAddresses]
      }
    };
    save.disabled = true;
    const images = ["cover", "tokenImage"].map((name) => imageReads.get(name));
    const [cover = "", image = ""] = await Promise.all(images);
    if (!form.isConnected) return;
    save.disabled = false;
    if (images[0] !== imageReads.get("cover") || images[1] !== imageReads.get("tokenImage")) return;
    if (!form.reportValidity()) return;
    if (saveProject({ ...project, cover, token: { ...project.token, image } })) return;
    error.textContent = "无法保存项目草稿，请检查浏览器存储空间后重试。";
    error.hidden = false;
  };
  updatePreview();
}
