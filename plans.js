"use strict";

// A public plan contains no private graph, review notes, or source material.
const planExamples={
  ...Object.fromEntries(earlyReleases.map(({id,plans})=>[id,plans])),
  "celsius-freeze":[
    ["取不出的房租","青禾剧组","租客","账户里有钱，她却连一半房租都转不出去。","陈禾在楼道里拨了第三遍客服电话，房东的脚步声已经到了楼下。室友把自己的那份房租交给了她，却不知道钱还在平台里。","同一通电话，从房门内外听到的说辞完全不同。让观众选择先向谁开口，再看她能不能把两笔钱说清楚。","s-home",true],
    ["第 47 张工单","岸线剧组","客服","四十六张模板回复之后，一个熟悉的名字跳了出来。","林舟在夜班队列里看见父亲的工单。对方只问了一句，什么时候能把那笔钱取出来。","交替展示客服屏幕和父亲的手机。观众要决定哪些信息可以确认，哪些承诺必须收回。","s-call",true]
  ],
  "quadriga-ledger":[
    ["钥匙还在吗","寻迹剧组","遗产清点员","最早的求助信比传闻早了半年。","黎安收到一封旧邮件，附件是客户连续几个月未能提现的记录。她手边还有一份平台账单，两份材料的最后一行对不上。","让时间戳成为线索。先查邮件能找到第一个求助者，先查账单则会发现另一笔没有收据的转账。","s-books",true]
  ],
  "circle-weekend":[
    ["周一发薪","时针剧组","财务主管","离发薪还有半小时，银行只发来一张受理单。","员工群里有人等着交学费，有人等着还房贷。许洁盯着刚收到的回单，犹豫要不要按下群发通知。","用三个时区的挂钟串起这一集。公告的发布时间、银行开门的时间和员工收到工资的时间各不相同。","s-wages",true]
  ],
  "borrowed-wind":[
    ["披萨送到了，币呢？","远路剧组","外送员","门开了，两个披萨递了出去，客人却说钱已经付给了网上的人。","2010 年，宋原第一次听说有人用一万枚比特币买晚饭。送餐单上是一个地址，付款人却在另一个城市。现在顾客举着一串数字，问他能不能证明钱到了。","跟着外送员在楼道里等一通电话。每次选择都会多拼出一段账，最后看清餐费和比特币分别进了谁的口袋。","s-pizza",true],
    ["等回帖的晚上","夜读剧组","论坛版主","一张求购帖，为什么有两个自称卖家的人？","版主收到两条私信。一位说自己买了披萨，另一位说自己把披萨送到了。论坛里的围观者都在等他给这笔交易画上句号。","用时间戳串起论坛、店铺和门口的三段对话。观众选出的第一位证人，决定帖子里先出现哪一种说法。","s-posts",true],
    ["我先垫，行吗？","月台剧组","论坛网友","他能买得起两张披萨，却不确定屏幕那头的人会不会守约。","宿舍熄灯后，阿哲翻到了论坛里那张求购帖。他给披萨店拨了电话，店员报完价，室友递过来一张纸，上面写着这周剩下的饭钱。","从回帖到接通电话，观众可以先问清怎么确认收货，也可以先下单。两条路线都让他亲口向室友解释为什么愿意垫钱。","s-order",false],
    ["小票留给谁","归途剧组","披萨店店长","一单披萨，两个顾客都说小票得留给自己。","店长阿芸已经把披萨送进了烤炉。付钱的人想拿小票证明自己下了单，收餐的人也想留作纪念。他们约好交换的那一万枚币，店里一枚也没收过。","故事只发生在出餐台前。决定留给谁、要不要再打电话，都会改变这桩交易留下来的证据。","s-oven",false]
  ],
  "paper-moon":[
    ["谁卖了我的画","首期剧组","画师","买家捧着手机来到灯铺，老师傅却从没卖过这张画。","头像售罄当晚，网站消失了。灯铺门前排起队，老师傅认出了图案，也认出了右下角那道只有他和徒弟才知道的折痕。你会先去找徒弟，还是向买家出示原稿？","让纸上的折痕贯穿每一次选择。跟随画师从灯铺出发，逐张对照草图和交易截图。","s-nft",true],
    ["最后一条置顶","回声剧组","社群管理员","群里还剩下一个能发公告的人。","客服小栩的权限将在午夜失效。群主留下的最后一段话是「明天见」，而数百条退款请求还没有人回答。","让观众在真实时间长度的沉默里决定，哪些未经核实的话可以发出去。","s-wire",true],
    ["一号买家","象素剧组","收藏者","第一个下单的人，手里还有原来的承诺。","买家把销售页面存成了长图。另一个人却拿出同一页面的不同版本，他们得先弄清承诺是哪天改的。","把两份不同的页面并排放在观众面前，让人自己找出被删掉的那一行。","n-nft",false],
    ["备份里的雪人","双帧剧组","网页设计师","网页关了，本地还留着一个旧版本。","美术阿妍被买家问起一张宣传图。她打开电脑，发现客户在上线前的最后一封邮件里，要求藏起一整页说明。","全片从两版设计稿中寻找差异。观众要选择先核对邮件，还是请画师把原稿找回来。","s-stream",false]
  ],
  "dune-post-office":[
    ["少了一千美元","南岸剧组","卖家","币一枚不少，货款却差了一千美元。","老板看了三次到账通知。货车已经发动，仓库门口的工人等着放行。合同只写了一个数字，两个人却对它有完全不同的理解。","用装货到关门之间的十分钟讲完这次交涉。每一个选择都落到一张不同的签收单上。","s-peg",true],
    ["星期一再说","时差剧组","买家","对方问能不能补差价，此时银行已经下班。","周五傍晚，林曼把最后一笔货款汇出。星期六，卖家发来一张报价截图。她可以先垫付差额，也可以把这笔生意押到周一。","从买家手机里的三条未接来电开场。合同、回执和报价各有一个时间，先看哪张会左右你的判断。","s-call",true],
    ["出纳的星期天","砚台剧组","出纳","只差一行字，这份账就能交了。","实习出纳第一次独自关账。主管要她按到账币数登记，老板却想知道明天能换回多少美元。","用两本账讲述同一笔钱。镜头始终不离开桌面，人物只通过语音和批注出现。","s-books",false],
    ["放行之前","北港剧组","货车司机","运费按美元结，等车的钱谁来付？","司机接到两条相反的指令。老板催他发车，仓库却说货款还差一截。等到天亮，车里的冷机就要加油了。","从驾驶座看完整场争执。电话打给谁，下一幕就换谁来解释合同里那一行模糊的字。","s-harbor",false]
  ]
};
function applicationsOpen(film){return ["announced","presale"].includes(saleStage(film));}
function earlyPhase(film){return applicationsOpen(film)||saleStage(film)==="verification";}
function sampleApproved(film){
  const sale=saleFor(film);
  return sale.sampleComplete??sale.complete;
}
function plansFor(film){
  const mine=(book.plans||[]).filter(p=>p.film===film.id);
  return [...mine,...(planExamples[film.id]||[]).map(([title,group,angle,hook,synopsis,note,art,approved],i)=>({
    title,group,angle,hook,synopsis,note,cover:"assets/"+art+".webp",approved,
    initial:!i&&(film.id==="paper-moon"||!!saleFor(film)?.sampleCrew)
  }))];
}
function seriesPath(crewId,draftId){return "#studio/crews/"+crewId+"/series/"+draftId;}
function saveBookFields(fields){
  if(!writeLocal(modelKey,{...book,...fields})){notify("保存失败，请检查浏览器存储空间");return false;}
  Object.assign(book,fields);
  return true;
}
function applicationForm(film,group,proposal){
  if(!applicationsOpen(film))return;
  if(!walletIsConnected())return showWalletConnect(()=>applicationForm(film));
  const directs=g=>g.members[crewActor].includes("lead");
  const crews=memberCrews().filter(g=>directs(g)||crewOwner(g)).sort((a,b)=>directs(b)-directs(a));
  const plans=book.plans||[];
  openSheet("申请参与",`<form class="sf-stack" id="apply-early">
    <h3>${htmlText(film.title)}</h3>
    ${crews.length?`<label>申请剧组<select class="sf-input" name="crew">${crews.map(g=>`<option value="${g.id}" ${g.id===group?.id?"selected":""}>${htmlText(g.name)}</option>`).join("")}</select></label>
    <div id="plan-roles" hidden><div class="sf-head"><p>申请需担任导演。</p><button type="button" class="text-button" id="plan-assign">分配岗位</button></div></div>
    <label>剧集名称<input class="sf-input" name="title" required maxlength="36" placeholder="给剧集取个名字"></label>
    <label>故事简介<textarea class="sf-input" name="synopsis" required rows="4" maxlength="600" placeholder="谁正在经历什么？观众将替谁做选择？"></textarea></label>
    <label>创作构想<textarea class="sf-input" name="note" rows="3" maxlength="350" required placeholder="你打算怎样讲述这个故事？"></textarea></label>
    <p>提交后公开列为意向剧集，平台通过后进入首期制作。</p>`:"<p>由剧组导演代表本组申请。</p>"}
    <div class="sf-foot"><button type="button" class="text-button" id="new-plan-group">创建剧组</button>
    ${crews.length?'<button class="button primary">提交申请</button>':""}</div></form>`);
  const form=sheet.querySelector("form"),fields=form.elements;
  if(fields.crew){
    if(proposal)for(const k of ["title","synopsis","note"])fields[k].value=proposal[k]||"";
    const selected=()=>crews.find(g=>g.id===fields.crew.value);
    const syncRole=()=>{
      const ready=directs(selected());
      form.querySelector("#plan-roles").hidden=ready;
      form.querySelector(".primary").disabled=!ready;
    };
    fields.crew.onchange=syncRole;
    syncRole();
    form.querySelector("#plan-assign").onclick=()=>{
      const g=selected(),data=Object.fromEntries(new FormData(form));
      crewRosterDialog(g,()=>applicationForm(film,g,data));
    };
  }
  form.querySelector("#new-plan-group").onclick=()=>{
    const data=Object.fromEntries(new FormData(form));
    createCrewDialog(g=>applicationForm(film,g,data));
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const g=boardMember(fields.crew?.value);
    if(!applicationsOpen(film)){
      renderPage(activePage,false);
      return notify("预售已结束，申请已截止");
    }
    if(!g||!directs(g))return;
    const [title,synopsis,note]=["title","synopsis","note"].map(k=>fields[k].value.trim());
    if(!title||!synopsis||!note)return notify("请填写名称、简介和创作构想");
    if(plansFor(film).some(p=>p.title===title))return notify("本叙事已有同名剧集");
    const p={id:crypto.randomUUID(),film:film.id,crewId:g.id,group:g.name,title,synopsis,note,cover:film.seriesCover};
    if(saveBookFields({plans:[p,...plans]}))refreshPlan(p.id,"已列入意向剧集");
  };
}
function refreshPlan(id,msg){
  renderPage(activePage,false);
  main.querySelector('[data-plan="'+id+'"]')?.scrollIntoView({block:"center"});
  notify(msg);
}
function reviewPlan(p){
  if(p.approved||!applicationsOpen({id:p.film})||!boardMember(p.crewId))return;
  openSheet("参与申请 · 平台审核",`<div class="sf-stack"><h3>${htmlText(p.title)} · ${htmlText(p.group)}</h3>
    <p>${htmlText(p.synopsis)}</p><p>${htmlText(p.note)}</p>
    <p>通过后可制作整剧，完成后仍需单独送审。</p><button class="button primary" id="approve-plan">模拟平台审核通过</button></div>`);
  sheet.querySelector("#approve-plan").onclick=()=>{
    if(!applicationsOpen({id:p.film})||!boardMember(p.crewId)||p.approved)return;
    const plans=book.plans.map(r=>r.id===p.id?{...r,approved:true}:r);
    const draft={...newSeriesDraft(p.crewId,p.film),id:p.id,planId:p.id,title:p.title,synopsis:p.synopsis};
    if(saveBookFields({plans,dramaDrafts:[draft,...(book.dramaDrafts||[])]}))refreshPlan(p.id,"已转入参与剧集");
  };
}
function mountPlans(host,film){
  const items=plansFor(film);
  host.removeAttribute("aria-labelledby");
  host.setAttribute("aria-label","首期剧集");
  const accepting=applicationsOpen(film);
  const groups=(!accepting?[true]:saleStage(film)==="announced"?[false,true]:[true,false]).map(approved=>({
    title:approved?"参与剧集":"意向剧集", id:approved?"participating":"intended", approved,
    cards:items.filter(p=>!!p.approved===approved)
  }));
  host.innerHTML=groups.map(({title,id,approved,cards},index)=>{
    const other=groups[1-index];
    return `<div class="plan-section" id="plans-${id}">
    <div class="section-line compact episode-heading">
      <div class="plan-links"><h2 tabindex="-1">${title}<span class="plan-count">${cards.length}</span></h2>
        ${other?`<button class="text-button" type="button" data-plan-jump="plans-${other.id}">${other.title} ${other.cards.length} ${index?"↑":"↓"}</button>`:""}</div>
     ${!accepting||index?"":`<button class="button primary" id="apply-plan">${icon("plus")}申请参与</button>`}</div>
    ${accepting?"":'<p class="sf-note">预售已结束，停止认购和新剧组申请。获批剧组可继续制作并提交整剧，由平台审核。</p>'}
    ${cards.map(p=>{
      const mine=p.id&&boardMember(p.crewId);
      const ownDraft=mine&&book.dramaDrafts?.find(d=>d.planId===p.id);
      const ready=p.initial&&sampleApproved(film)||ownDraft?.status==="approved"||p.complete;
      const reviewing=(p.initial&&saleFor(film).sampleReview)||ownDraft?.status==="review";
      return `<article class="plan-card" data-plan="${p.id||""}">
        <img src="${htmlText(p.cover)}" alt="">
        <div><span class="plan-byline">${htmlText([p.group,p.angle,ready?"已审核上架":reviewing?"平台审核中":approved?"制作中":""].filter(Boolean).join(" · "))}</span>
        <h3>${htmlText(p.title)}</h3>
        ${p.hook?`<strong>${htmlText(p.hook)}</strong>`:""}
        <p>${htmlText(p.synopsis)}</p>
        <div class="director-note"><b>创作构想</b>${htmlText(p.note)}</div>
        ${mine?approved?`<a class="text-button" href="${seriesPath(p.crewId,p.id)}" data-route>${ready?"查看剧集":"进入剧组编排"}${icon("right")}</a>`:`<button class="text-button" data-review-plan="${p.id}">模拟平台审核 ${icon("right")}</button>`:
        p.initial&&projectEditAccess(film).canEdit?`<a class="text-button" data-route href="#studio/${film.id}">首期制作 ${icon("right")}</a>`:""}</div></article>`;
    }).join("")||'<p class="sf-note">暂无剧集</p>'}
    </div>`;
  }).join("");
  for(const b of host.querySelectorAll("[data-plan-jump]"))b.onclick=()=>{
    const section=host.querySelector("#"+b.dataset.planJump);
    section.querySelector("h2").focus({preventScroll:true});
    section.scrollIntoView({block:"start"});
  };
  if(accepting)host.querySelector("#apply-plan").onclick=()=>applicationForm(film);
  for(const b of host.querySelectorAll("[data-review-plan]"))b.onclick=()=>reviewPlan(items.find(p=>p.id===b.dataset.reviewPlan));
}
