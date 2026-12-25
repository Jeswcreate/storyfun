"use strict";

const teamMembers = {
  self: { name: "我", role: null, color: "#c5ef63" },
  artist: { name: "叶青", role: "art", color: "#72dace" },
  producer: { name: "陈遇", role: "video", color: "#79d9a1" },
  writer: { name: "许宁", role: "script", color: "#78b9ff" },
  reviewer: { name: "周岚", role: "review", color: "#e7a2ff" },
  lead: { name: "林一", role: "lead", color: "#f1c478" }
};

Object.assign(teamMembers,{
  alex:{name:"Alex",role:"lead",color:"#efc07c"},
  david:{name:"David",role:"video",color:"#74cacf"},
  bob:{name:"Bob",role:"video",color:"#80abed"},
  lily:{name:"Lily",role:"review",color:"#dca1ff"}
});
const teamRoles = {
  script: { label: "编剧", icon: "text", description: "设计剧情分支，编写对白、镜头描述和观众选项。" },
  art: { label: "素材编辑", icon: "image", description: "提供角色、场景和参考片段，整理节点素材。" },
  video: { label:"制作",icon:"film",description:"制作镜头、引用作品并交付候选片。" },
  review:{label:"监制",icon:"check",description:"组织内部验收，确认内容与署名。" },
  lead:{label:"导演",icon:"people",description:"统筹拍摄、登记和公示分配表。"},
  manager:{label:"制片人",icon:"people",description:"协调人员、进度和约定。"}
};

const nodeStages = {
  script: { label: "剧本编写", role: "script", actions: { production: "交给制作" } },
  production: { label: "镜头制作", role: "video", actions: {} },
  review: { label: "剧本复核", role: "review", actions: { approved: "确认剧本", revision: "退回编剧" } },
  revision: { label: "待修改", role: "script", actions: { production: "交给制作" } },
  approved: { label: "剧本已确认", role: "video", actions: {} }
};

function initialTeamData(film) {
  // These defaults only apply if the project has no saved crew data.
  if (film.id === "sunday-lost-and-found") return { grants: {}, nodes: {}, approvedRoles: ["lead"] };
  if (film.id === "paper-moon") return { grants: { self: "script" }, nodes: { choice: { stage: "script" } } };
  if (film.id === "silent-bronze-bell") return { grants: {}, nodes: {}, application: "review" };
  if (film.id === "snow-beyond-the-hill") return {
    grants: { self: "review" }, approvedRoles: ["review"],
    nodes: { choice: { stage: "review", submittedBy: "writer", notes: [
      { name: "许宁", action: "提交剧本复核", note: "请核对两个选项是否都能接上基金对账单这条线索。" }
    ] } }
  };
  const nodes = film.id === "after-last-train" ? {
    "train-choice": { stage: "script", notes: [] },
    a: { stage: "review", submittedBy: "producer", notes: [{ name: "陈遇", action: "提交审核", note: "第一版已绑定，待核对前后镜头衔接。" }] }
  } : {};
  return { grants: {}, nodes };
}

function projectMember(team,id=team.memberId) {
  const group=currentCrew(team),roles=group?.members[id]||[];
  const person=teamMembers[id]||{name:id.slice(0,6)+"…"+id.slice(-4),color:"#72dace"};
  return {...person,id,name:group?.names?.[id]||person.name,role:roles[0]||null,roles};
}
function teamPermission(film,team,...roles){
  return projectEditAccess(film).canEdit&&projectMember(team).roles.some(r=>roles.includes(r));
}
function nodeStage(team, id, node) {
  return team.data.nodes[id]?.stage ?? (node.parent || node.standalone ? "script" : "production");
}

function teamCommit(state, changes) {
  const next = { ...state.team.data, ...changes };
  if (!writeLocal(state.storage.team, next)) {
    notify("无法保存协作更改，请检查浏览器存储空间");
    return false;
  }
  state.team.data = next;
  return true;
}

function renderTeamWorkflow(state, id) {
  const node = state.draft[id];
  const stage = nodeStage(state.team, id, node);
  const { label, role, actions } = nodeStages[stage];
  const assignees = Object.keys(currentCrew(state.team).members).map(id=>projectMember(state.team,id)).filter(person=>person.roles.includes(role));
  const notes = state.team.data.nodes[id]?.notes ?? [];
  const ownSubmission = stage === "review" && state.team.data.nodes[id]?.submittedBy === state.team.memberId;
  const canAct = teamPermission(state.film, state.team, role) && !ownSubmission;
  return `<section class="node-workflow" aria-label="节点交接">
    <div class="node-workflow-heading"><strong>剧本交接</strong><span class="stage-label" data-stage="${stage}">${label}</span></div>
    <p>监制内部验收，平台独立审核。开盘后由 ve 票权选片。</p>
    ${role ? `<p>负责角色 ${teamRoles[role].label} · ${assignees.map(person=>htmlText(person.name)).join("、") || "暂无成员"}</p>` : ""}
    ${ownSubmission && projectMember(state.team).role === "review" ? "<p>此节点由你提交，请交给另一位审核成员。</p>" : ""}
    ${notes.slice(-3).reverse().map(({ name, action, note }) => `<p><strong>${htmlText(name)} · ${htmlText(action)}</strong>${note ? `<br>${htmlText(note)}` : ""}</p>`).join("")}
    ${canAct && Object.keys(actions).length ? `${stage === "review" ? '<label class="field"><span>审核意见</span><textarea name="reviewNote" rows="2" maxlength="160" placeholder="退回时填写修改意见"></textarea></label>' : ""}
      <div class="node-workflow-actions">${Object.entries(actions).map(([next, text]) => `<button type="button" data-team-stage="${next}" class="button ${next === "revision" ? "outline" : "primary"}">${text}</button>`).join("")}</div>` : ""}
  </section>`;
}

function advanceNodeWorkflow(state, id, next, note) {
  const node = state.draft[id];
  const previous = state.team.data.nodes[id];
  const stage = nodeStage(state.team, id, node);
  const current = nodeStages[stage];
  if (!Object.hasOwn(current.actions, next) || !teamPermission(state.film, state.team, current.role)) return false;
  if (stage === "review" && previous?.submittedBy === state.team.memberId) return false;
  if (JSON.stringify(state.saved[id]) !== JSON.stringify(node)) {
    notify("请先保存该节点的更改");
    return false;
  }
  if (next === "production" && !node.title.trim()) {
    notify("请先填写节点名称");
    return false;
  }
  if (next === "review" && !Object.hasOwn(state.film.assets, node.asset)) {
    notify("请先绑定视频片段");
    return false;
  }
  if (next === "revision" && !note) {
    notify("请填写退回原因");
    return false;
  }
  const { name } = projectMember(state.team);
  const notes = [...(previous?.notes ?? []), { name, action: current.actions[next], note }];
  const submittedBy = next === "review" ? state.team.memberId : previous?.submittedBy;
  return teamCommit(state, { nodes: { ...state.team.data.nodes, [id]: { stage: next, notes, submittedBy,crewId:currentCrew(state.team).id } } });
}

function renderTeamPresence(team) {
  const actor = projectMember(team);
  const members=Object.keys(currentCrew(team).members);
  return `<div class="team-presence">
    <div class="team-presence-members" aria-label="项目成员">${members.map((id) => {
      const person = projectMember(team, id);
      if (!person.role) return "";
      return `<span class="team-avatar" style="--member-color:${person.color}" title="${htmlText(person.name)} · ${roleNames(person.roles)}" aria-label="${htmlText(person.name)}，${roleNames(person.roles)}">${htmlText(person.name[0])}</span>`;
    }).join("")}</div>
    <p class="team-presence-role">${htmlText(actor.name)}<span>${teamRoles[actor.role]?.label ?? "只读浏览"}</span></p>
    <button type="button" class="team-demo-button" id="team-demo-toggle" aria-pressed="true" ${members.some(id=>id!==team.memberId&&projectMember(team,id).role)?"":"hidden"}>协作演示</button>
  </div>`;
}

function mountTeamCursors(workspace, canvas, graph, team, examples, toggle) {
  const overlay = workspace.querySelector(".team-cursors");
  const ids = [...new Set(["writer","reviewer",...Object.keys(currentCrew(team).members)])].filter(id=>id!==team.memberId&&projectMember(team,id).role).slice(0,2);
  const people = ids.map((id) => projectMember(team, id));
  overlay.innerHTML = people.map((person, index) => `<span class="team-cursor" data-team-cursor="${index}" style="--member-color:${person.color}">
    <svg aria-hidden="true" viewBox="0 0 26 29" width="24" height="27"><path d="M3 2l20 12-10 1.6-3.2 9.1Z"/></svg>
    <span class="team-cursor-label"><strong>${htmlText(person.name)}</strong><small></small></span></span>`).join("");
  const cursors = people.map((_, index) => overlay.querySelector(`[data-team-cursor="${index}"]`));
  const messages = cursors.map((cursor) => cursor.querySelector("small"));
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let running = true;
  let step = 0;
  let timer;
  let marked = [];

  function position() {
    for (const card of marked) card.style.removeProperty("--presence-color");
    marked = [];
    const box = canvas.getBoundingClientRect();
    const parent = workspace.getBoundingClientRect();
    overlay.hidden = !running;
    if (!running || !box.width || !box.height) return;
    const clamp = (value, max) => Math.max(8, Math.min(value, Math.max(8, max)));
    people.forEach((person, index) => {
      const steps = examples[person.role] || examples[teamMembers[person.id]?.role] || examples[index?"review":"script"];
      const [target, action] = steps[step % steps.length];
      const card = graph.querySelector(`[data-node="${target}"]`);
      const rect = card?.getBoundingClientRect();
      const visible = rect && rect.right > box.left && rect.left < box.right && rect.bottom > box.top && rect.top < box.bottom;
      const gallery = graph.classList.contains("has-versions");
      const heading = gallery && target === "output";
      const x = visible ? rect.right - parent.left - (gallery ? 95 : index ? 45 : 20) : box.width * (index ? 0.54 : 0.16);
      const y = visible ? rect.top - parent.top + (heading ? -29 : index ? 35 : 12) : (gallery ? 78 : index ? 178 : 82);
      if (visible) {
        card.style.setProperty("--presence-color", person.color);
        marked.push(card);
      }
      cursors[index].style.transform = `translate3d(${clamp(x, box.width - 148)}px, ${clamp(y, box.height - 60)}px, 0)`;
      messages[index].textContent = action;
    });
  }

  function start() {
    if (!reduced&&people.length) timer = setInterval(() => { step++; position(); }, 3200);
  }
  toggle.onclick = () => {
    running = !running;
    toggle.setAttribute("aria-pressed", String(running));
    clearInterval(timer);
    if (running) start();
    position();
  };
  const refresh = () => position();
  canvas.addEventListener("scroll", refresh, { passive: true });
  position();
  start();
  return { refresh, cleanup() { clearInterval(timer); canvas.removeEventListener("scroll", refresh); } };
}
