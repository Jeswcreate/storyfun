"use strict";

// Two independent portfolios, deliberately not enrolled in any narrative.
const studioExamples=[
  {id:"workshop-notes",name:"慢帧剧组",createdBy:"self",members:{self:["script","lead"],producer:["video"],reviewer:["review"]}},
  {id:"workshop-cut",name:"侧写剧组",createdBy:"self",members:{self:["lead","video"],writer:["script"],reviewer:["review"]}}
];
function privateSamples(g){
  if(g.id==="workshop-notes"){
    const b=blankBoard(g,"凌晨两点的汇款单","first-notes");
    return [{...b,art:"assets/s-books.webp",image:"cover",kind:"分镜草稿",
      script:"凌晨两点，手机连续响了三声。同一个尾号，同一笔金额，三条入账通知。\n阿岚翻出母亲寄来的纸质汇款单。落款日期竟然是明天。",
      prompt:"从桌上的纸质汇款单推向手机，保留窗外雨声。最后一秒再让两处日期同时入画。"}];
  }
  if(g.id==="g-snow-beyond-the-hill-0-0"){
    const s=editions.get("snow-beyond-the-hill")?.[0],node=s?.saved.choice;
    const review=s?.team.data.nodes?.choice;
    if(review?.stage!=="review"||!node||review.crewId&&review.crewId!==g.id)return [];
    return [{...blankBoard(g,node.title,"choice-script"),kind:"剧本复核",topic:s.film.id,art:s.film.seriesCover,image:"cover",
      script:[node.title,node.script,node.prompt,...(node.options||[]).map(o=>o.label)].filter(Boolean).join("\n"),
      prompt:review.notes?.[0]?.note||""}];
  }
  if(g.id!=="workshop-cut")return [];
  const assets=editions.get(ftxId)[0].film.assets;
  return [
    ["opening","收款人不详","柜台刚关门，许冬收到一条陌生人的还款通知。"],
    ["a","原路退回","他把钱退了回去。半分钟后，第二条通知亮了起来。"],
    ["b","先打电话","接电话的是父亲。他终于承认，那张旧卡一直在自己手里。"]
  ].map(([asset,title,script],i)=>{
    const clip=clipForLine(assets[asset],title,[script]);
    return {...blankBoard(g,title,"rough-"+i),script,image:"poster:own-0",video:"clip:own-0",
      versions:[{crewId:g.id,author:"self",clip,stage:"accepted",seconds:clip.duration}]};
  });
}
function roughSeries(g){
  const parts=[{title:"收到一笔钱",nodes:privateSamples(g).map((board,i)=>({
    id:["opening","a","b"][i],title:board.name,parentId:i?"opening":undefined,key:board.id+":0",
    prompt:i?"":"许冬要先做什么？",summary:i?board.script:"",label:["","退回这笔钱","拨通预留电话"][i]
  }))}];
  return {...newSeriesDraft(g.id),id:"return-slip",title:"陌生的尾号",parts,
    synopsis:"一个被注销三年的账户突然还了钱。许冬要在银行开门前，找出是谁发起了这笔转账。"};
}

// Project the crew's own sources into the three views. Selecting a crew, editing a
// node or opening a workspace isn't a submission. No copies of other crews' drafts.
function crewLibrary(group){
  const boards=savedBoards(group),byId=new Map(boards.map(b=>[b.id,b]));
  const videoCount=draftClips(group,boards).length;
  const items=new Map(),records=[],links=new Map();
  const owns=r=>r.crewId===group.id;
  const drafts=(book.dramaDrafts||[]).filter(owns);
  if(group.id==="workshop-cut"&&!drafts.some(d=>d.id==="return-slip"))drafts.push(roughSeries(group));
  const submitted=book.requests.filter(r=>owns(r)&&r.entryId&&r.status!=="草稿");
  function item(key,title,film,cover,lead){
    if(!items.has(key))items.set(key,{key,title,film,cover,lead,boards:new Set(),records:[]});
    return items.get(key);
  }
  function fromState(s){
    const head=s.head??s.edition;
    const lead=s.publication?.crewId??(hasChapterBallots(s.film)?sampleDirector(s.film,head)?.id:
      s.film.id===trainId?["light","ticket"][head]:undefined);
    const row=item(seriesKey(s),seriesName(s),s.film,s.film.seriesCover,lead===group.id);
    row.state??=s;
    return row;
  }
  function link(row,b){
    if(!b)return;
    if(!byId.has(b.id)){byId.set(b.id,b);boards.push(b);}
    row.boards.add(b.id);
    if(!links.has(b.id))links.set(b.id,row.title);
  }
  function log(row,kind,status,props={}){
    const rec={row,kind,status,...props};
    row.records.push(rec);records.push(rec);
    link(row,rec.board);
    return rec;
  }
  function textBoard(row,id,name,kind,script,prompt=""){
    return byId.get(id)||{...blankBoard(group,name,id),kind,script,prompt,topic:row.film?.id,edition:row.state?.edition,art:row.cover,image:row.cover?"cover":""};
  }
  function planEntry(p,s){
    const film=s?.film||filmStates.get(p.film)?.film;
    if(!film)return;
    const id=s?"initial-"+film.id:p.id;
    const row=item(s?seriesKey(s):"series-"+id,p.title,film,p.cover,true);
    row.plan=p;row.state=s;
    const state=p.approved?"已获批":applicationsOpen(film)?"待审核":"申请已截止";
    const board=textBoard(row,"plan-"+id,p.title+" · 创作构想","创作构想",p.synopsis,p.note);
    log(row,"参与申请",state,{board,description:p.note});
    if(!p.approved)row.status="意向剧集 · "+state;
    else row.status="参与剧集 · 制作中";
    if(!s)return;
    // Built-in first releases have an illustrated script, not private video files.
    const lines=Object.values(s.film.story).map(n=>[n.title,n.script||n.prompt||n.summary].filter(Boolean).join("　"));
    const storyboard=textBoard(row,"story-"+id,p.title+" · 第一集","分镜脚本",lines.join("\n\n"),p.note);
    link(row,storyboard);
    const status=sampleApproved(film)?"已审核上架":saleFor(film).sampleReview?"平台审核中":"";
    if(status){row.status=status;log(row,"整剧投稿",status,{board:storyboard,description:lines.join("\n")});}
  }
  for(const p of book.plans||[])if(owns(p))planEntry(p);
  for(const list of editions.values()){
    const s=list[0];
    if(s.team.data.groups[0]?.id!==group.id||!saleFor(s.film)?.approved)continue;
    const p=plansFor(s.film).find(p=>p.initial&&p.approved);
    if(p)planEntry(p,s);
  }
  for(const d of drafts){
    const film=filmStates.get(d.film)?.film;
    const row=item("series-"+d.id,d.title||"未命名剧集",film,d.cover,true);
    row.draft=d;
    for(const n of d.parts.flatMap(p=>p.nodes))if(n.key)link(row,byId.get(n.key.split(":")[0]));
    if(byId.has("script-"+d.id)||(!row.boards.size&&d.status==="draft"&&(d.title||d.synopsis))){
      link(row,textBoard(row,"script-"+d.id,row.title+" · 剧本","剧本草稿",d.synopsis||d.title));
    }
    row.status??="编排中";
    row.cover||=d.cover||byId.get([...row.boards][0])?.versions.at(-1)?.clip?.poster||film?.seriesCover;
  }
  for(const r of submitted){
    const row=item(r.entryId,r.title,filmStates.get(r.film)?.film,r.cover,true);
    row.cover=r.cover||row.cover;row.status=r.status;
    for(const b of boards)if(b.versions.some(v=>v.entryId===r.entryId))link(row,b);
    if(!row.boards.size)link(row,textBoard(row,"script-"+r.entryId,r.title,"整剧脚本",r.synopsis));
    log(row,"整剧投稿",r.status,{request:r,board:byId.get([...row.boards][0])});
  }
  // Index the private side first. Once the platform admits a cut the public
  // election carries the same asset id. It updates that record instead of adding one.
  const clips=new Map();
  const clipKey=(s,id,asset)=>[s.film.id,s.edition,id,asset].join("/");
  for(const board of boards){
    for(const v of board.versions){
      if(!["published","platform","revision"].includes(v.stage)||!v.target)continue;
      const s=targetState(v.target),id=v.target.node;
      if(!s||v.crewId&&v.crewId!==group.id)continue;
      const rec=log(fromState(s),"节点成片",cutProgress(v).label,{s,id,board,v});
      clips.set(clipKey(s,id,v.cutId||v.asset),rec);
    }
  }
  for(const list of editions.values())for(const s of list){
    const film=s.film;
    const keys=new Set([...Object.keys(s.elections),...Object.keys(s.production),...Object.keys(s.saved)]);
    for(const id of keys){
      const e=s.elections[id]||{};
      const key=film.id+"-"+s.edition+"-"+id;
      // Preserve earlier submissions on a new round. Never infer authorship from a crew name.
      const ideas=Object.values(e.history||{}).filter(h=>h.kind==="剧情提案"&&h.crewId===group.id&&h.number!==e.proposal?.number)
        .map(h=>({...h,phase:"closed",title:h.branch}));
      if(e.proposal?.crewId===group.id)ideas.unshift(e.proposal);
      for(const p of ideas){
        const row=fromState(s),description=pitchText(s,p);
        const board=textBoard(row,"idea-"+key+"-"+p.number,p.title,"剧情提案",description||p.title);
        log(row,"剧情提案",pitchStatus(p),{s,id,board,description,proposal:p});
      }
      const bill=crewActor==="self"?crewReceipt(s,id):null;
      let receipt=bill?.group.id===group.id?bill:null;
      function archive(v,paid){
        const row=fromState(s);
        const fallback=s.film.story[id]||(v?s.saved[id]:null);
        const asset=v?.asset||fallback?.asset;
        const clip=renderClip(v?.publishedCut||film.assets[asset]);
        const code=clipKey(s,id,asset);
        let rec=clips.get(code);
        if(!rec){
          const name=clip?.title||fallback?.title||row.title;
          const board=textBoard(row,"source-"+key+"-"+(v?s.production[id].versions.indexOf(v):"paid"),name,"分镜脚本",
            clip?.captions?.map(c=>c[2]).join("\n")||fallback?.script||fallback?.summary||name,v?.prompt);
          if(clip&&!byId.has(board.id)){
            board.video="clip:own-0";board.image="poster:own-0";
            board.versions=[{clip,crewId:group.id,stage:"published",asset,seconds:clip.duration,
              sheet:v?.sheet,target:{filmId:film.id,edition:s.edition,node:id}}];
          }
          const version=board.versions.find(c=>c.asset===asset);
          const status=version?cutProgress(version).label:"已投稿";
          rec=log(row,"节点成片",status,{s,id,board,v:version});
          clips.set(code,rec);
        }
        if(paid)rec.receipt=paid;
      }
      (s.production[id]?.versions||[]).forEach((v,i)=>{
        if(s.publication&&v.initialScene)return; // already listed as one whole-series submission
        if(crewForVersion(s,v)!==group.id||[v.crewId,v.sheet?.crewId,s.team.data.groups[v.owner]?.id].some(id=>id&&id!==group.id))return;
        if(!v.initialScene&&!v.publishedCut&&!v.ftxSample&&e.current?.version!==i&&!e.results?.[i]&&
          ![e.round,e.nextRound].some(r=>r?.candidates?.[i]))return;
        const paid=receipt&&(receipt.version===v||!receipt.version&&v.asset===film.story[id]?.asset);
        archive(v,paid?receipt:null);
        if(paid)receipt=null;
      });
      if(receipt)archive(null,receipt);
    }
  }
  const series=[...items.values()].sort((a,b)=>Number(b.lead)-Number(a.lead));
  for(const row of series){
    row.status??=row.lead?"已上架":"参与";
    row.cover||=row.film?.cover;
  }
  return {group,series,boards,videoCount,links,records,created:group.createdBy===crewActor};
}
