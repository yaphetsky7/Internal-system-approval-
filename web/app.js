// ===== router & shell =====
const VIEWS = {};
const view = (name, def) => { VIEWS[name] = def; };
let UI = { reqFilter: 'all', myTab: 'open', mySel: null, apSel: null, execDept: null, board: {}, raise: null };
const go = n => { if (location.hash.slice(1) === n) render(); else location.hash = n; };
addEventListener('hashchange', () => { if (UI.skipHash) { UI.skipHash = false; return; } document.body.classList.remove('drawer'); render(); });
// Old page names from when each style belonged to one department
const LEGACY_ROUTES = { 'design-board': ['board', 'Design'], 'data-spaces': ['spaces', 'Data'], 'data-sprint': ['cu-board', 'Data'], 'data-triage': ['triage', 'Data'], 'data-planning': ['planning', 'Data'], 'it-sprint': ['sprint-board', 'IT'], 'it-sprints': ['sprints', 'IT'], 'it-backlog': ['backlog', 'IT'] };
function setStyle(d, k) {
  if (!d || !STYLES[k]) return;
  (S.styles[S.session] = S.styles[S.session] || {})[d] = k; save();
  document.body.classList.remove('drawer');
  go(STYLES[k].home);
  toast(`${d} now opens in ${STYLES[k].label} style for you. Teammates keep their own choice.`);
}

function homeFor(u) { return 'home'; }
function render() {
  closeDrawer(); closeModal();
  const app = $('#app');
  if (!me()) { app.innerHTML = loginHTML(); mountLogin(); $('#aiwrap').innerHTML = ''; return; }
  if (me().mustChange) { app.innerHTML = changePwHTML(); mountChangePw(); $('#aiwrap').innerHTML = ''; return; }
  let name = location.hash.slice(1) || 'home';
  if (LEGACY_ROUTES[name]) { const [n, d] = LEGACY_ROUTES[name]; if (deptsOf().includes(d)) UI.ws = d; UI.skipHash = true; location.replace('#' + n); name = n; }
  let v = VIEWS[name];
  if (!v) { name = 'home'; v = VIEWS.home; }
  if (!v.dept) { const w = wsDept(v); if (w) UI.ws = w; }
  const blocked = (v.dept && !canDept(v.dept)) || (v.need && !v.need(me()));
  const body = blocked ? noAccessHTML(v) : v.render();
  app.innerHTML = shellHTML(name, v, blocked) + '';
  $('#content').innerHTML = `<div class="page ${v.wide ? 'wide' : ''}">${body}</div>`;
  if (!blocked && v.mount) v.mount($('#content'));
  $('#content').scrollTop = 0;
  renderAIButton();
  if (typeof renderDM === 'function') renderDM();
  save();
}
function rerender() { const c = $('#content'); const y = c ? c.scrollTop : 0; render(); const c2 = $('#content'); if (c2) c2.scrollTop = y; }

function navItem(name, label, icon, badge, active) {
  return `<a class="nav ${active ? 'on' : ''}" href="#${name}">${ic(icon, 18)}<span>${label}</span>${badge ? `<span class="nb">${badge}</span>` : ''}</a>`;
}
function wsDept(v) {
  const d = deptsOf(); if (!d.length) return null;
  if (v && v.dept && d.includes(v.dept)) return v.dept;
  if (UI.ws && d.includes(UI.ws)) return UI.ws;
  return d.includes(me().dept) ? me().dept : d[0];
}
const leadOf = (d, u = me()) => u.role === 'boss' || (u.role === 'director' && (u.branch || []).includes(d)) || u.hodOf === d;
function chatPeers(u = me()) {
  return S.users.filter(x => x.id !== u.id && x.status === 'active' && (x.dept === u.dept || x.to === u.id || u.to === x.id))
    .sort((a, b) => (a.dept === u.dept ? 0 : 1) - (b.dept === u.dept ? 0 : 1) || a.name.localeCompare(b.name));
}
const chatKey = id => id.startsWith('ch:') ? id : [S.session, id].sort().join('|');
function unreadCount(key) { const m = S.chats[key] || [], r = (S.reads[S.session] || {})[key] || 0; return m.slice(r).filter(x => x.by !== S.session).length; }
const isOnline = id => (id.charCodeAt(0) * 7 + id.charCodeAt(1) * 3 + new Date().getHours()) % 4 !== 0;
const teamName = d => d.toLowerCase() + '-team';
const brandHTML = (cls = '') => `<div class="brand ${cls}"><span class="brand-ic">${ic('Stamp', 16)}</span>Internal System</div>`;
function shellHTML(name, v, blocked) {
  const u = me(), depts = deptsOf(u), pend = pendingFor(u.id).length, ws = wsDept(v);
  if (ws) UI.ws = ws;
  const myOpen = S.requests.filter(r => r.from === u.id && (reqStatus(r)[0] === 'Your review')).length;
  let s = brandHTML();
  if (ws && depts.length > 1) s += `<button id="wsbtn" class="ws"><span class="dsq" style="background:${DEPTS[ws].c};width:30px;height:30px;border-radius:8px">${ic(DEPTS[ws].icon, 16)}</span><span style="min-width:0;flex:1;text-align:left"><small>Department</small><b>${esc(ws)}</b></span>${ic('ChevronsUpDown', 16)}</button>`;
  s += `<a class="raise" href="#raise">${ic('Plus', 17)}Raise Request</a>`;
  s += navItem('home', 'Home', 'House', 0, name === 'home') + navItem('approvals', 'Approvals', 'Inbox', pend, name === 'approvals') + navItem('my-requests', 'My Requests', 'Send', myOpen, name === 'my-requests') + navItem('my-tasks', 'My Tasks', 'ListTodo', 0, name === 'my-tasks');
  if (seesExec(u)) s += navItem('exec', 'Executive Dashboard', 'LayoutDashboard', 0, name === 'exec');
  if (ws) {
    const st = styleOf(ws, u);
    s += `<div class="ng">Workspace</div>`;
    s += navItem('dashboard', 'Dashboard', 'LayoutDashboard', 0, name === 'dashboard') + navItem('requests-in', isStaff(u) ? 'My assigned requests' : 'Requests', 'Inbox', isStaff(u) ? 0 : pendingTo(ws).length, name === 'requests-in');
    s += `<div class="ng" id="stylelab">Work style</div><div class="stylesw" role="group" aria-labelledby="stylelab">${Object.entries(STYLES).map(([k, x]) => `<button type="button" data-style="${k}" class="${k === st ? 'on' : ''}" aria-pressed="${k === st}" title="${esc(x.hint)}">${ic(x.icon, 13)}<span>${x.label}</span></button>`).join('')}</div>`;
    if (st === 'trello') {
      const cur = name === 'board' ? (curBoard(ws) || {}).id : null;
      s += `<div class="ng" style="display:flex;align-items:center;padding-top:6px">Workspaces${leadOf(ws, u) ? `<button class="ngadd" id="newws" title="New workspace" aria-label="New workspace">${ic('Plus', 14)}</button>` : ''}</div>`;
      s += boardsOf(ws).map(b => { const n = S.tasks.filter(t => t.dept === ws && (t.board || inboxBoard(ws).id) === b.id && t.status !== 'done').length; return `<a class="nav ${cur === b.id ? 'on' : ''}" href="#board" data-wsb="${b.id}"><span class="dsq" style="background:${b.c}">${ic(b.icon || 'SquareKanban', 13)}</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(b.name)}</span><span class="xs" style="color:var(--side-mute)">${n || ''}</span></a>`; }).join('');
    } else s += STYLES[st].pages.map(([k, l, i]) => navItem(k, l, i, 0, k === name)).join('');
    const tools = DEPTS[ws].sub.filter(([k]) => !VIEWS[k]?.need || VIEWS[k].need(u));
    if (tools.length) s += `<div class="ng">${esc(ws)} tools</div>` + tools.map(([k, l, i]) => navItem(k, l, i, 0, k === name)).join('');
  }
  const peers = chatPeers(u), chOn = name === 'chat';
  s += `<div class="dm"><div class="ng" style="display:flex;align-items:center">Direct messages</div>
   <a class="dmi ${chOn && UI.chatWith === 'ch:' + u.dept ? 'on' : ''}" href="#chat" data-chatwith="ch:${esc(u.dept)}"><span class="hash">${ic('Hash', 15)}</span><span class="nmx">${esc(teamName(u.dept))}</span>${unreadCount('ch:' + u.dept) ? `<span class="nb">${unreadCount('ch:' + u.dept)}</span>` : ''}</a>
   ${peers.map(p => { const k = chatKey(p.id), n = unreadCount(k); return `<a class="dmi ${chOn && UI.chatWith === p.id ? 'on' : ''}" href="#chat" data-chatwith="${p.id}"><span style="position:relative;display:inline-flex">${av(p.id, 24)}<i class="pres ${isOnline(p.id) ? 'on' : ''}"></i></span><span class="nmx">${esc(p.name)}</span>${n ? `<span class="nb">${n}</span>` : ''}</a>`; }).join('')}</div>`;
  s += `<div class="side-foot"><div class="lockn">${ic('Lock', 13)}<span>${u.role === 'boss' ? 'You see every workspace' : u.role === 'director' ? 'You see the workspaces in your branch' : 'You see your own workspace only'}</span></div></div>`;
  const notes = notifications().length;
  return `<div class="scrimside" onclick="document.body.classList.remove('drawer')"></div><nav class="side" aria-label="Main">${s}</nav>
  <div class="main"><header class="top"><button class="burger" aria-label="Open menu" onclick="document.body.classList.add('drawer')">${ic('Menu', 18)}</button>
   <div class="ttl"><div class="crumb">${esc((typeof v.crumb === 'function' ? v.crumb() : v.crumb) || v.dept || 'Workspace')}</div><h1>${esc(typeof v.title === 'function' ? v.title() : v.title)}</h1></div>
   <form class="search" id="search" role="search">${ic('Search', 16)}<input id="q" placeholder="Search tasks and requests" aria-label="Search"></form>
   <button class="iconbtn" id="bell" aria-label="Notifications">${ic('Bell', 18)}${notes ? '<span class="dot"></span>' : ''}</button>
   <button class="me" id="mebtn">${av(u.id, 36)}<span class="who-t"><b>${esc(u.name)}</b><small>${esc(u.title)}</small></span>${ic('ChevronDown', 16)}</button></header>
   <main class="content" id="content"></main></div>`;
}
document.addEventListener('click', e => {
  const wsb = e.target.closest('[data-wsb]'); if (wsb && e.button === 0) { e.preventDefault(); UI.curBoard = wsb.dataset.wsb; document.body.classList.remove('drawer'); go('board'); return; }
  if (e.target.closest('#newws')) { e.preventDefault(); workspaceModal(UI.ws); return; }
  const sw = e.target.closest('.stylesw [data-style]'); if (sw) { e.preventDefault(); setStyle(UI.ws, sw.dataset.style); return; }
  const cw = e.target.closest('[data-chatwith]'); if (cw && !cw.closest('#dmwrap')) { e.preventDefault(); document.body.classList.remove('drawer'); openDM(cw.dataset.chatwith); return; }
  const wb = e.target.closest('#wsbtn');
  if (wb) {
    const open = $('#wsmenu'); if (open) { open.remove(); return; }
    const m = document.createElement('div'); m.className = 'menu'; m.id = 'wsmenu'; m.style.cssText = 'left:14px;right:auto;top:64px;width:222px';
    m.innerHTML = `<div class="sec" style="padding:8px 10px">Switch workspace</div>` + deptsOf().map(d => `<button class="it" data-ws="${d}"><span class="dsq" style="background:${DEPTS[d].c}">${ic(DEPTS[d].icon, 13)}</span><span>${d}</span>${d === UI.ws ? `<span style="margin-left:auto;color:var(--teal)">${ic('Check', 15)}</span>` : ''}</button>`).join('');
    m.addEventListener('click', ev => { const b = ev.target.closest('[data-ws]'); if (b) { UI.ws = b.dataset.ws; m.remove(); go(STYLES[styleOf(UI.ws)].home); } });
    $('.side').appendChild(m); return;
  }
  if (!e.target.closest('#wsmenu')) $('#wsmenu')?.remove();
});

function notifications() {
  const u = me(), out = [];
  pendingFor(u.id).forEach(r => out.push({ icon: 'Inbox', text: `<b>${esc(r.title)}</b> needs your approval`, sub: `${nm(r.from)} · ${r.fromDept}`, go: () => { UI.apSel = r.id; go('approvals'); } }));
  S.requests.filter(r => r.from === u.id && reqStatus(r)[0] === 'Your review').forEach(r => out.push({ icon: 'Eye', text: `<b>${esc(r.title)}</b> is ready for your review`, sub: r.toDept, go: () => openRequest(r.id) }));
  S.requests.filter(r => r.from === u.id && r.status === 'rejected').slice(0, 2).forEach(r => out.push({ icon: 'CircleX', text: `<b>${esc(r.title)}</b> was rejected`, sub: r.toDept, go: () => openRequest(r.id) }));
  S.tasks.filter(t => t.assignee === u.id && overdue(t)).forEach(t => out.push({ icon: 'CircleAlert', text: `<b>${esc(t.title)}</b> is overdue`, sub: 'Due ' + fmtD(t.due), go: () => openTask(t.id) }));
  return out;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#bell, #mebtn');
  if (!b) { if (!e.target.closest('.menu')) $('.menu')?.remove(); }
  if (b?.id === 'bell') {
    const open = $('.menu'); open?.remove(); if (open?.dataset.k === 'bell') return;
    const list = notifications();
    const m = document.createElement('div'); m.className = 'menu'; m.dataset.k = 'bell';
    m.innerHTML = `<div class="sec" style="padding:8px 10px">Notifications</div>` + (list.length ? list.map((n, i) => `<button class="it" data-n="${i}"><span style="color:var(--accent)">${ic(n.icon, 16)}</span><span><span>${n.text}</span><br><span class="xs muted">${esc(n.sub)}</span></span></button>`).join('') : `<div class="empty small">${ic('BellOff', 22)}Nothing new</div>`);
    m.addEventListener('click', ev => { const it = ev.target.closest('[data-n]'); if (it) { m.remove(); list[+it.dataset.n].go(); } });
    $('.main').appendChild(m);
  }
  if (b?.id === 'mebtn') {
    const open = $('.menu'); open?.remove(); if (open?.dataset.k === 'me') return;
    const u = me(), th = document.documentElement.dataset.theme || 'system';
    const m = document.createElement('div'); m.className = 'menu'; m.dataset.k = 'me';
    m.innerHTML = `<div style="padding:10px;display:flex;gap:10px;align-items:center">${av(u.id, 40)}<div><b>${esc(u.name)}</b><div class="xs muted">${esc(u.empId)} · ${esc(u.title)}</div><div class="xs muted">${roleLabel(u.role)} · ${esc(u.dept)}</div></div></div>
     <div style="padding:4px 10px 8px"><div class="xs muted" style="margin-bottom:6px">Theme</div><div class="seg">${['system', 'light', 'dark'].map(t => `<button data-theme-set="${t}" class="${th === t ? 'on' : ''}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
     <a class="it" href="#org-chart">${ic('Network', 16)}Org chart</a>
     ${isLead(u) ? `<a class="it" href="#request-forms">${ic('SlidersHorizontal', 16)}Request forms</a>` : ''}
     <a class="it" href="#access">${ic('Eye', 16)}Who can see what</a>
     ${UI.ws && leadOf(UI.ws, u) ? `<a class="it" href="#card-design">${ic('PenTool', 16)}Card design</a>` : ''}
     ${hasPerm(u, 'sysadmin') || u.role === 'boss' ? `<a class="it" href="#admin-users">${ic('ShieldCheck', 16)}Users & roles</a>` : ''}
     <div style="height:1px;background:var(--line);margin:4px 6px"></div>
     <button class="it" data-m="pw">${ic('KeyRound', 16)}Change password</button>
     <button class="it" data-m="reset">${ic('RotateCcw', 16)}Reset demo data</button>
     <button class="it" data-m="out">${ic('LogOut', 16)}Sign out</button>`;
    m.addEventListener('click', ev => {
      const t = ev.target.closest('[data-theme-set]'); if (t) { setTheme(t.dataset.themeSet); m.remove(); return; }
      const a = ev.target.closest('[data-m]')?.dataset.m; if (!a) return; m.remove();
      if (a === 'out') { audit('Signed out'); S.session = null; save(); location.hash = ''; render(); }
      if (a === 'pw') { me().mustChange = true; me().voluntary = true; render(); }
      if (a === 'reset') modal(`<h2>Reset demo data?</h2><p class="muted">All requests, tasks and accounts you created in this browser go back to the starting sample data. You will be signed out.</p><div class="bar"><span class="r"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent" id="doreset">Reset</button></span></div>`, m2 => m2.querySelector('#doreset').onclick = () => { try { localStorage.removeItem(KEY); } catch (e) {} S = seed(); save(); location.hash = ''; render(); toast('Demo data reset'); });
    });
    $('.main').appendChild(m);
  }
  const g = e.target.closest('[data-req]'); if (g) { e.preventDefault(); openRequest(g.dataset.req); }
  const tk = e.target.closest('[data-task]'); if (tk && !e.target.closest('.no-open')) { e.preventDefault(); openTask(tk.dataset.task); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'search') return; e.preventDefault();
  const q = $('#q').value.trim().toLowerCase(); if (!q) return;
  const u = me(), dep = deptsOf(u);
  const tasks = S.tasks.filter(t => canSeeTask(t) && t.title.toLowerCase().includes(q)).slice(0, 8);
  const reqs = S.requests.filter(r => (r.from === u.id || r.steps.some(s => s.approver === u.id) || dep.includes(r.toDept)) && (r.title + r.id).toLowerCase().includes(q)).slice(0, 8);
  modal(`<h2>Results for “${esc(q)}”</h2><p class="xs muted">${ic('Lock', 12)} Only items you are allowed to see are searched.</p>
   <div class="sec">Tasks</div>${tasks.length ? tasks.map(t => `<button class="btn btn-ghost" style="justify-content:flex-start" data-task="${t.id}" data-close>${dpill(t.dept)} ${esc(t.title)}</button>`).join('') : '<span class="muted small">No tasks</span>'}
   <div class="sec">Requests</div>${reqs.length ? reqs.map(r => `<button class="btn btn-ghost" style="justify-content:flex-start" data-req="${r.id}" data-close>${esc(r.id)} · ${esc(r.title)}</button>`).join('') : '<span class="muted small">No requests</span>'}`);
});
function setTheme(t) { if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; try { localStorage.setItem(KEY + '-theme', t); } catch (e) {} }
function noAccessHTML(v) {
  return `<div class="card" style="padding:40px 24px;max-width:640px">${empty('Lock', 'You don’t have access to this page', `${esc(v.dept || 'This page')} is only visible to its own team and their director. To get work from them, use Raise Request.`)}<div style="display:flex;justify-content:center"><a class="btn btn-accent" href="#raise">${ic('Plus', 15)}Raise a request</a></div></div>`;
}

// ===== login =====
function loginHTML() {
  const list = S.users.filter(u => u.status !== 'inactive');
  const groups = DEPT_ORDER.concat([...new Set(list.map(u => u.dept))].filter(d => !DEPT_ORDER.includes(d))).map(d => [d, list.filter(u => u.dept === d)]).filter(g => g[1].length);
  return `<div class="login">
  <section class="login-art">${brandHTML('on-dark')}
   <div class="big" style="margin-top:auto">
    <div class="la-eyebrow">Requests · Approvals · Tasks</div>
    <div class="la-h">Every request routed, approved and tracked in one place.</div>
    <div class="la-card" aria-hidden="true">
     <div class="la-ref">${ic('Palette', 13)}<code>REQ-2041</code>· Design request</div>
     <b>Year-end sale banner</b>
     ${[['done', 'Submitted', 'Jerome Tang'], ['done', 'Your HOD', 'Victor Wan'], ['now', 'Design HOD', 'Stella Lum']].map(([k, l, w]) => `<div class="la-step ${k}"><span class="d">${k === 'done' ? ic('Check', 13) : ''}</span>${l}<small>${w}${k === 'now' ? ' · waiting' : ''}</small></div>`).join('')}
    </div>
    <div class="la-feat">
     ${[['ShieldCheck', 'Every request approved before work starts'], ['Send', 'Ask any department through one button'], ['Sparkles', 'An AI assistant that only sees what you may see']].map(([i, x]) => `<div>${ic(i, 17)}${x}</div>`).join('')}
    </div></div>
   <div class="big" style="margin-top:36px;font-size:12px;color:rgba(255,255,255,.62)">Accounts are created by HR during onboarding and approved before they work.</div>
  </section>
  <section class="login-form"><div class="login-card">
   <div><h2 style="font-size:26px;font-weight:800">Sign in</h2><div class="muted" style="margin-top:4px">Use the employee ID and password HR gave you. You land straight in your own department.</div></div>
   <form id="loginf" class="card" style="padding:20px;display:flex;flex-direction:column;gap:14px" autocomplete="off">
    ${field('emp', 'Employee ID', 'text', { ph: 'e.g. EMP-0018', req: 1 })}
    ${field('pw', 'Password', 'password', { req: 1 })}
    <div class="err" id="lerr" role="alert"></div>
    <button class="btn btn-primary" style="padding:11px">Sign in</button>
    <div class="xs muted" style="display:flex;gap:6px">${ic('Info', 14)}<span>Forgot your password? Ask HR or IT to reset it. Resets are logged. After 5 wrong tries the account locks until IT unlocks it.</span></div>
   </form>
   <div class="soft" style="padding:12px 14px;display:flex;gap:10px;align-items:flex-start">${ic('FlaskConical', 16)}<div class="small"><b>Prototype.</b> Every employee on the org chart has an account. Pick a name to sign in as that person, or type the employee ID with the sample password <code>${DEMO_PASSWORD}</code>. Nothing you type leaves this browser.</div></div>
   <div class="card" style="padding:12px;display:flex;flex-direction:column;gap:10px">
    <div class="ai-box" style="padding:8px 12px">${ic('Search', 15)}<input id="who" placeholder="Find a person (${list.length} accounts)" aria-label="Find a person"></div>
    <div id="wholist" style="max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:12px">${groups.map(([d, us]) => `<div data-grp><div class="sec" style="display:flex;align-items:center;gap:6px;margin-bottom:6px">${DEPTS[d] ? `<i style="width:8px;height:8px;border-radius:2px;background:${DEPTS[d].c}"></i>` : ''}${esc(d)} <span style="font-weight:500">${us.length}</span></div><div class="demo-grid">${us.map(u => `<button class="demo" data-demo="${u.id}" data-q="${esc((u.name + ' ' + u.title + ' ' + u.dept + ' ' + u.empId).toLowerCase())}">${av(u.id, 30)}<span style="min-width:0"><b>${esc(u.name)}</b><small>${esc(u.empId)} · ${esc(roleLabel(u.role))}${u.status === 'locked' ? ' · locked' : ''}</small></span></button>`).join('')}</div></div>`).join('')}</div>
   </div>
  </div></section></div>`;
}
function signIn(u) {
  u.fails = 0; u.lastLogin = Date.now(); S.session = u.id; audit('Signed in'); UI.ws = null;
  if (!u.mustChange) location.hash = 'home';
  render();
}
function mountLogin() {
  $('#loginf').addEventListener('submit', e => {
    e.preventDefault();
    const id = $('#emp').value.trim().toUpperCase(), pw = $('#pw').value, err = $('#lerr');
    const u = S.users.find(x => x.empId.toUpperCase() === id);
    if (!u) { err.textContent = 'No account with that employee ID. Check the ID on your login slip.'; return; }
    if (u.status === 'locked') { err.textContent = 'This account is locked after 5 wrong passwords. Ask IT to unlock it.'; return; }
    if (u.status === 'inactive') { err.textContent = 'This account has been switched off. Contact HR.'; return; }
    if (u.password !== pw) {
      u.fails = (u.fails || 0) + 1;
      if (u.fails >= 5) { u.status = 'locked'; audit(`Account ${u.empId} locked after 5 failed sign-ins`, u.id); err.textContent = 'Account locked. Ask IT to unlock it.'; }
      else err.textContent = `Wrong password. ${5 - u.fails} ${5 - u.fails === 1 ? 'try' : 'tries'} left before the account locks.`;
      save(); return;
    }
    signIn(u);
  });
  $$('[data-demo]').forEach(b => b.onclick = () => {
    const u = U(b.dataset.demo);
    if (u.password !== DEMO_PASSWORD || u.status === 'locked') { $('#emp').value = u.empId; $('#pw').value = ''; $('#pw').focus(); $('#lerr').textContent = u.status === 'locked' ? 'This account is locked. Ask IT to unlock it.' : `Enter the password for ${u.name} (from the login slip).`; return; }
    signIn(u);
  });
  $('#who').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); $$('#wholist [data-demo]').forEach(b => b.classList.toggle('hide', !!q && !b.dataset.q.includes(q))); $$('#wholist [data-grp]').forEach(g => g.classList.toggle('hide', !g.querySelector('[data-demo]:not(.hide)'))); });
}

function changePwHTML() {
  const u = me();
  return `<div style="height:100%;display:grid;place-items:center;padding:16px;overflow-y:auto"><form id="cpw" class="card" style="width:min(440px,100%);padding:24px;display:flex;flex-direction:column;gap:14px">
   ${brandHTML()}
   <div><h2 style="font-size:21px">${u.voluntary ? 'Change your password' : 'Set your own password'}</h2><div class="muted small" style="margin-top:4px">${u.voluntary ? 'Choose a new password.' : `Welcome, ${esc(u.name)}. This is your first sign-in, so replace the one-time password from HR.`}</div></div>
   ${field('np1', 'New password', 'password', { req: 1, hint: 'At least 8 characters, with a letter and a number.' })}
   ${field('np2', 'Repeat new password', 'password', { req: 1 })}
   <div class="err" id="cerr" role="alert"></div>
   <div class="bar"><button type="button" class="btn btn-ghost" id="cpwcancel">${u.voluntary ? 'Cancel' : 'Sign out'}</button><span class="r"><button class="btn btn-accent">Save password</button></span></div>
  </form></div>`;
}
function mountChangePw() {
  const u = me();
  $('#cpwcancel').onclick = () => { if (u.voluntary) { u.mustChange = false; delete u.voluntary; } else S.session = null; render(); };
  $('#cpw').addEventListener('submit', e => {
    e.preventDefault(); const a = $('#np1').value, b = $('#np2').value, err = $('#cerr');
    if (a.length < 8 || !/[A-Za-z]/.test(a) || !/\d/.test(a)) { err.textContent = 'Use at least 8 characters with a letter and a number.'; return; }
    if (a !== b) { err.textContent = 'The two passwords don’t match.'; return; }
    if (a === u.password) { err.textContent = 'Choose a password different from the current one.'; return; }
    u.password = a; u.mustChange = false; delete u.voluntary; audit('Changed own password'); location.hash = 'home'; render(); toast('Password saved');
  });
}

// ===== request detail (drawer) =====
function trackHTML(r) {
  const st = [{ l: 'Submitted', s: nm(r.from), k: 'done' }];
  r.steps.forEach(x => st.push({ l: stepLabel(r, x), s: x.status === 'skipped' ? 'Skipped' : nm(x.approver), k: x.status === 'approved' ? 'done' : x.status === 'rejected' ? 'bad' : x.status === 'skipped' ? 'done' : (curStep(r) === x ? 'now' : '') }));
  if (CAT[r.type].makes === 'task') { const t = T(r.taskId); st.push({ l: 'In progress', s: t ? nm(t.assignee) : '', k: t ? (t.status === 'review' || t.status === 'done' ? 'done' : 'now') : '' }); st.push({ l: 'Your review', s: '', k: t?.status === 'done' ? 'done' : t?.status === 'review' ? 'now' : '' }); }
  st.push({ l: 'Done', s: '', k: r.status === 'done' ? 'done' : '' });
  return `<div class="track">${st.map(x => `<div class="st ${x.k}"><span class="dotc">${x.k === 'done' ? ic('Check', 14) : x.k === 'bad' ? ic('X', 14) : ''}</span><b class="xs">${esc(x.l)}</b><span class="xs muted">${esc(x.s)}</span></div>`).join('')}</div>`;
}
function chainHTML(r) {
  const rows = [{ id: r.from, l: 'Submitted', s: nm(r.from) + ' · ' + r.fromDept, at: r.created, k: 'done' }].concat(r.steps.map(x => ({ id: x.approver, l: stepLabel(r, x), s: nm(x.approver) + (x.note ? ' · “' + x.note + '”' : ''), at: x.at, k: x.status === 'approved' || x.status === 'skipped' ? 'done' : x.status === 'rejected' ? 'bad' : curStep(r) === x ? 'now' : 'next', skip: x.status === 'skipped' })));
  return `<div class="chain">${rows.map((x, i) => `<div class="step" style="${x.k === 'next' ? 'opacity:.55' : ''}"><div class="rail"><span style="position:relative">${av(x.id, 32)}${x.k === 'done' ? `<span class="badge" style="background:var(--ok)">${ic('Check', 9)}</span>` : x.k === 'now' ? '<span class="badge" style="background:var(--warn)"></span>' : x.k === 'bad' ? `<span class="badge" style="background:var(--bad)">${ic('X', 9)}</span>` : ''}</span>${i < rows.length - 1 ? '<span class="l"></span>' : ''}</div>
   <div style="flex:1;padding-bottom:12px;min-width:0"><b>${esc(x.l)}</b>${x.skip ? ' ' + pill('Skipped', 'gray') : ''}<div class="xs muted">${esc(x.s)}</div></div><span class="xs muted">${x.k === 'now' ? pill('Waiting', 'amber') : x.at ? ago(x.at) : ''}</span></div>`).join('')}</div>`;
}
const LABELS = { vendor: 'Vendor', needed: 'Needed by', sizes: 'Sizes', priority: 'Priority', purpose: 'Purpose', range: 'Date range', format: 'Output', severity: 'Severity', device: 'Device', amount: 'Amount', method: 'Method', payee: 'Pay to', company: 'Company', etype: 'Expense type', invoice: 'Invoice', sheet: 'Sheet', field: 'Column', value: 'New value', reason: 'Reason', salary: 'Salary', from: 'From', until: 'Until', name: 'Name', dept: 'Department', jobTitle: 'Job title', role: 'Role', reportsTo: 'Reports to', start: 'Start date' };
function fieldsHTML(r) {
  const f = r.fields;
  const items = Object.entries(f).filter(([k, v]) => LABELS[k] && v !== '' && v != null && !Array.isArray(v)).map(([k, v]) => [LABELS[k], k === 'amount' ? rm(v) : (k === 'needed' || k === 'from' || k === 'until' || k === 'start') ? fmtD(v) : k === 'reportsTo' ? nm(v) : k === 'role' ? roleLabel(v) : v]);
  return `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">${items.map(([l, v]) => `<div class="soft" style="padding:9px 11px;min-width:0"><div class="xs muted">${esc(l)}</div><b class="small" style="overflow-wrap:anywhere">${esc(v)}</b></div>`).join('')}</div>${f.brief ? `<div class="soft small" style="padding:11px 13px;line-height:1.55;white-space:pre-wrap">${esc(f.brief)}</div>` : ''}`;
}
function approveBox(r) {
  const st = curStep(r); if (!st || st.approver !== S.session) return '';
  let assign = '';
  if (st.assign) {
    const ms = members(r.toDept).map(u => [u.id, openTasks(r.toDept, u.id).length]).sort((a, b) => a[1] - b[1]);
    const opts = ms.map(([id, n], i) => `<option value="${id}">${esc(nm(id))} · ${n} open task${n === 1 ? '' : 's'}${i === 0 ? ' (most free)' : ''}</option>`).join('');
    if (DEPTS[r.toDept]?.boards && boardsOf(r.toDept).length) {
      const [sb, why] = suggestBoard(r);
      assign = `<div class="form"><div class="fld"><label for="apws">Workspace</label><select class="inp" id="apws">${boardsOf(r.toDept).map(b => `<option value="${b.id}" ${b.id === sb ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select><span class="hint">${ic('Sparkles', 11)} Suggested: ${esc(why)}</span></div>
       <div class="fld"><label for="assignee">Put in</label><select class="inp" id="assignee"><option value="">To do · no one yet</option><optgroup label="Or assign to">${opts}</optgroup></select><span class="hint" id="aphint">Waits in To do until someone picks it up.</span></div></div>`;
    } else assign = `<div class="fld"><label for="assignee">Assign to</label><select class="inp" id="assignee">${opts}</select></div>`;
  }
  const acc = r.type === 'hr-account' && st.label.startsWith('System admin');
  return `<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:12px;border-color:color-mix(in srgb,var(--warn) 45%,var(--line))">
   <b>Your decision · ${esc(stepLabel(r, st))}</b>${assign}
   ${acc ? `<div class="soft small" style="padding:10px 12px">Activating creates the employee ID and a one-time password. HR hands it over on day one; the person must change it at first sign-in.</div>` : ''}
   <div class="fld"><label for="dnote">Comment ${'<span class="muted">(needed to reject)</span>'}</label><input class="inp" id="dnote" placeholder="Optional when approving"></div>
   <div class="err" id="derr"></div>
   <div class="bar"><button class="btn btn-teal" id="dok">${ic('Check', 15)}${acc ? 'Activate & generate login' : st.assign ? 'Approve & assign' : 'Approve'}</button><button class="btn btn-no" id="dno">Reject</button></div></div>`;
}
function mountApprove(root, r, after) {
  const ok = root.querySelector('#dok'); if (!ok) return;
  const ws = root.querySelector('#apws'), as = root.querySelector('#assignee'), hint = root.querySelector('#aphint');
  // To do = nobody yet; a person = straight into that person's In progress list in the chosen workspace.
  const target = () => { const b = S.boards.find(x => x.id === ws.value), a = as.value, todo = b.lists.find(l => l.role === 'todo') || b.lists[0];
    return a ? (b.lists.find(l => l.role === 'doing' && l.who === a) || b.lists.find(l => l.role === 'doing' && !l.who) || todo) : todo; };
  if (ws) {
    const sync = () => { const a = as.value; hint.textContent = a ? `Goes to ${target().name}${target().who ? ' (' + nm(target().who) + ')' : ''} in ${S.boards.find(x => x.id === ws.value).name}.` : 'Waits in To do until someone picks it up.'; ok.lastChild.textContent = a ? 'Approve & assign' : 'Approve to To do'; };
    ws.onchange = sync; as.onchange = sync; sync();
  }
  ok.onclick = () => { const a = as?.value; const extra = a ? { assignee: a } : {}; if (ws) { extra.board = ws.value; extra.list = target().id; } decide(r, 'approved', root.querySelector('#dnote').value.trim(), extra); save(); toast(ws ? `Approved · ${S.boards.find(b => b.id === extra.board).name} · ${a ? nm(a) : 'To do'}` : a ? `Approved and assigned to ${nm(a)}` : r.type === 'hr-account' && r.slip ? `Login ${r.slip.empId} created. HR can now print the slip.` : 'Approved'); after(); };
  root.querySelector('#dno').onclick = () => { const n = root.querySelector('#dnote').value.trim(); if (!n) { root.querySelector('#derr').textContent = 'Write a short reason so the requester knows what to fix.'; root.querySelector('#dnote').focus(); return; } decide(r, 'rejected', n); save(); toast('Rejected. The requester can see your reason.'); after(); };
}
function slipHTML(r) {
  if (!r.slip) return '';
  const u = me(); if (!(hasPerm(u, 'hr-accounts') || r.from === u.id)) return '';
  if (r.slip.shown) return `<div class="soft small" style="padding:12px 14px;display:flex;gap:8px">${ic('ShieldCheck', 16)}Login slip for <b>${esc(r.slip.empId)}</b> was already shown and handed over. If it was lost, IT can reset the password.</div>`;
  return `<div class="slip"><b>${ic('KeyRound', 16)} Login slip · shown once</b><div class="small muted">Give this to ${esc(r.fields.name)} on day one. After you close it, the password can’t be shown again.</div>
   <div class="row" style="gap:24px"><div><div class="xs muted">Employee ID</div><div class="cred">${esc(r.slip.empId)}</div></div><div><div class="xs muted">One-time password</div><div class="cred" id="tmpw">${esc(r.slip.temp)}</div></div></div>
   <div class="bar"><button class="btn btn-ghost btn-sm" id="cpslip">${ic('Copy', 14)}Copy</button><button class="btn btn-primary btn-sm" id="hideslip">Handed over, hide it</button></div></div>`;
}
function openRequest(id) {
  const r = R(id); if (!r) return;
  const u = me(), c = CAT[r.type];
  const allowed = r.from === u.id || r.steps.some(s => s.approver === u.id) || (canDept(r.toDept) && (!isStaff(u) || T(r.taskId)?.assignee === u.id)) || canDept(r.fromDept) && isLead(u) || (r.type.startsWith('hr-') && hasPerm(u, 'hr-accounts'));
  if (!allowed) { toast('You don’t have access to this request'); return; }
  const [st, tone] = reqStatus(r), t = T(r.taskId);
  const reviewMine = r.from === u.id && t && t.status === 'review';
  drawer(`<div class="drawer-h"><span class="xs muted" style="font-weight:600">${esc(r.id)}</span>${pill(st, tone, 1)}<span style="margin-left:auto"></span><button class="iconbtn" data-xd aria-label="Close">${ic('X', 16)}</button></div>
  <div class="drawer-b">
   <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${dpill(r.fromDept)}${ic('ArrowRight', 14)}${dpill(r.toDept)}<span class="xs muted">${esc(c.name)} · ${ago(r.created)}</span></div>
   <h2 style="font-size:21px">${esc(r.title)}</h2>
   ${trackHTML(r)}
   ${fieldsHTML(r)}
   ${slipHTML(r)}
   ${approveBox(r)}
   ${reviewMine ? `<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px"><b>${esc(nm(t.assignee))} sent this for your review</b><div class="bar"><button class="btn btn-teal" id="acc">${ic('CircleCheck', 15)}Accept & close</button><button class="btn btn-ghost" id="chg">${ic('RotateCcw', 15)}Ask for changes</button></div></div>` : ''}
   ${t ? `<div class="soft" style="padding:12px 14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap">${who(t.assignee, 'Handling this')}<span class="small">Due <b>${fmtD(t.due)}</b></span>${t.check.length ? `<span class="small">${t.check.filter(x => x[0]).length} of ${t.check.length} items done</span>` : ''}${canDept(t.dept) ? `<button class="link small" data-task="${t.id}">Open task</button>` : `<span class="xs muted">${ic('Lock', 12)} Their board stays private</span>`}</div>` : ''}
   <div><div class="sec" style="margin-bottom:10px">Approval chain</div>${chainHTML(r)}</div>
   <div><div class="sec" style="margin-bottom:10px">Messages</div>
    <div style="display:flex;flex-direction:column;gap:10px">${r.messages.length ? r.messages.map(m => `<div style="display:flex;gap:9px">${av(m.by, 28)}<div class="soft small" style="padding:9px 12px;flex:1"><b>${esc(nm(m.by))}</b> <span class="xs muted">${ago(m.t)}</span><div>${esc(m.text)}</div></div></div>`).join('') : '<span class="small muted">No messages yet.</span>'}</div>
    <form id="msgf" class="ai-box" style="margin-top:10px"><input id="msg" placeholder="Write a message about this request" aria-label="Message"><button class="ai-go" style="background:var(--ink);color:var(--surface)" aria-label="Send">${ic('Send', 14)}</button></form></div>
  </div>`, root => {
    mountApprove(root, r, () => { closeDrawer(); rerender(); });
    root.querySelector('#msgf').addEventListener('submit', e => { e.preventDefault(); const v = root.querySelector('#msg').value.trim(); if (!v) return; r.messages.push({ by: S.session, text: v, t: Date.now() }); save(); openRequest(r.id); });
    const a = root.querySelector('#acc'); if (a) { a.onclick = () => { moveTask(t, 'done'); r.status = 'done'; save(); toast('Accepted. The request is closed.'); closeDrawer(); rerender(); }; root.querySelector('#chg').onclick = () => { moveTask(t, 'doing'); r.messages.push({ by: S.session, text: 'Changes requested. Please see my comments.', t: Date.now() }); save(); toast(`Sent back to ${nm(t.assignee)}`); closeDrawer(); rerender(); }; }
    const cp = root.querySelector('#cpslip'); if (cp) { cp.onclick = () => { const txt = `Employee ID: ${r.slip.empId}\nOne-time password: ${r.slip.temp}`; navigator.clipboard?.writeText(txt).then(() => toast('Copied'), () => toast('Select the text to copy it')); }; root.querySelector('#hideslip').onclick = () => { r.slip.shown = true; audit(`Login slip for ${r.slip.empId} handed over`); save(); openRequest(r.id); }; }
  });
}

// ===== cards: cover, labels, custom fields, attachments =====
const tplOf = d => S.cardTpl[d] || (S.cardTpl[d] = { fields: [], labels: [['Urgent', '#DC2626'], ['Internal', '#64748B']] });
const lblColor = (d, n) => (tplOf(d).labels.find(l => l[0] === n) || [, 'var(--mute)'])[1];
const lblChip = (d, n) => `<span class="lbl" style="background:${lblColor(d, n)}">${esc(n)}</span>`;
function coverHTML(c, h = 92) {
  if (!c) return '';
  if (c.kind === 'img') return `<img src="${c.v}" alt="" style="width:100%;height:${h}px;object-fit:cover;border-radius:8px;display:block">`;
  const [a, b] = c.v.split(',');
  return `<div style="height:${h}px;border-radius:8px;background:linear-gradient(135deg,${a},${b});position:relative;overflow:hidden"><span style="position:absolute;right:-12%;top:-30%;width:55%;height:120%;border-radius:50%;background:rgba(255,255,255,.18)"></span><span style="position:absolute;left:10px;bottom:8px;color:#fff;font-weight:800;font-size:${h > 110 ? 20 : 14}px;letter-spacing:-.01em;text-shadow:0 1px 3px rgba(0,0,0,.25)">${esc(c.text || '')}</span></div>`;
}
function openTask(id) {
  const t = T(id); if (!t) return;
  const u = me(); if (!canSeeTask(t)) { toast(canDept(t.dept) ? 'This card belongs to a teammate. Only your HOD can open it.' : 'This task belongs to another department'); return; }
  const r = t.requestId && R(t.requestId), cols = BOARDS[t.dept] || BOARDS.HR, lead = isLead(u) && canDept(t.dept), tpl = tplOf(t.dept);
  t.labels = t.labels || []; t.cf = t.cf || {}; t.files = t.files || [];
  drawer(`<div class="drawer-h"><span class="xs muted" style="font-weight:600">${esc(t.id)}</span>${dpill(t.dept)}<span style="margin-left:auto"></span><button class="iconbtn" data-xd aria-label="Close">${ic('X', 16)}</button></div>
  <div class="drawer-b">
   ${t.cover ? (t.cover.kind === 'img' && (t.files || []).length ? `<button id="tcovimg" style="border:0;padding:0;background:none;display:block;width:100%;cursor:zoom-in" title="Open proofing">${coverHTML(t.cover, 170)}</button>` : coverHTML(t.cover, 150)) : ''}
   <div class="bar"><label class="btn btn-ghost btn-sm" for="tcov">${ic('ImagePlus', 14)}${t.cover ? 'Change cover' : 'Add cover photo'}</label><input type="file" id="tcov" accept="image/*" class="hide">
    <div style="display:flex;gap:5px">${COVERS.map((c, i) => `<button class="sw" data-cv="${i}" title="Colour cover" style="background:linear-gradient(135deg,${c})"></button>`).join('')}</div>${t.cover ? `<button class="btn btn-ghost btn-sm" id="tcovx">Remove cover</button>` : ''}</div>
   <h2 style="font-size:21px">${esc(t.title)}</h2>
   ${r ? `<button class="soft link" data-req="${r.id}" style="padding:10px 12px;display:flex;gap:8px;align-items:center;text-align:left">${ic('Link', 15)}<span>From request ${esc(r.id)} · raised by ${esc(nm(r.from))} (${esc(r.fromDept)})</span></button>` : ''}
   <div><div class="sec" style="margin-bottom:8px">Labels</div><div style="display:flex;gap:6px;flex-wrap:wrap">${tpl.labels.map(([n, c]) => `<button class="lbl ${t.labels.includes(n) ? '' : 'off'}" data-tl="${esc(n)}" style="--lc:${c};${t.labels.includes(n) ? `background:${c}` : ''}">${t.labels.includes(n) ? ic('Check', 11) : ''}${esc(n)}</button>`).join('')}</div></div>
   <div class="form">
    ${field('tst', 'Status', 'select', { value: t.status, options: cols.map(c => [c[0], c[1]]) })}
    ${field('tas', 'Assignee', 'select', { value: t.assignee || '', options: [['', 'Unassigned']].concat(members(t.dept).map(m => [m.id, m.name])) })}
    ${field('tdue', 'Due date', 'date', { value: t.due })}
    ${field('tpr', 'Priority', 'select', { value: t.prio, options: ['Low', 'Medium', 'High', 'Urgent'] })}
    ${tpl.fields.map(([k, l, ty, o]) => field('cf_' + k, l, ty === 'select' ? 'select' : ty, { value: t.cf[k] || '', options: ty === 'select' ? [''].concat(o || []) : undefined })).join('')}
   </div>
   ${!lead ? `<div class="xs muted">${ic('Info', 12)} Only the HOD can reassign tasks.</div>` : ''}
   <div class="small muted">Assigned by ${esc(nm(t.by))}${t.points ? ` · ${t.points} points` : ''}${t.sprint ? ` · ${esc(SP(t.sprint)?.name || 'Sprint ' + t.sprint)}` : ''}</div>
   ${t.desc ? `<div class="soft small" style="padding:11px 13px;white-space:pre-wrap">${esc(t.desc)}</div>` : ''}
   <div><div class="bar" style="margin-bottom:8px"><span class="sec">Website links</span><span class="r"><button class="btn btn-ghost btn-sm" id="addlink">${ic('Link', 14)}Add link</button></span></div>${(t.links || []).length ? `<div style="display:flex;flex-direction:column;gap:6px">${t.links.map((l, i) => `<div class="soft" style="display:flex;align-items:center;gap:10px;padding:8px 10px" data-ctxlink="${t.id}:${i}"><span class="kpi-ic" style="width:28px;height:28px">${ic('Globe', 14)}</span><span style="flex:1;min-width:0"><b class="small">${esc(l.label || l.url)}</b><br><a class="xs" href="${esc(l.url)}" target="_blank" rel="noopener" style="color:var(--info);word-break:break-all">${esc(l.url)}</a></span>${pill(l.state || 'Live', l.state === 'Draft' ? 'amber' : 'green')}<button class="link xs" data-lx="${i}" style="color:var(--bad)">Remove</button></div>`).join('')}</div>` : `<div class="xs muted">Add the page where this design is live or being built.</div>`}</div>
   <div><div class="bar" style="margin-bottom:8px"><span class="sec">Designs & photos</span><span class="xs muted">${t.files.length ? 'Click a photo to open proofing' : ''}</span><span class="r">${t.files.length ? `<button class="btn btn-ghost btn-sm" id="openproof">${ic('MessageSquareDot', 14)}Proofing</button>` : ''}<label class="btn btn-ghost btn-sm" for="tfile">${ic('Upload', 14)}Upload photos</label><input type="file" id="tfile" accept="image/*" multiple class="hide"></span></div>
    ${t.files.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px">${t.files.map((f, i) => `<div class="soft" style="overflow:hidden;padding:0"><button style="border:0;padding:0;display:block;width:100%;background:none;position:relative" data-fv="${i}" data-ctxfile="${t.id}:${i}" aria-label="Open ${esc(f.name)} in proofing"><img src="${f.v}" alt="" style="width:100%;height:84px;object-fit:cover;display:block"><span class="pill" style="position:absolute;left:6px;top:6px;--c:#161A2B;background:rgba(22,26,43,.78);color:#fff">v${i + 1}</span>${(f.comments || []).filter(c => !c.res).length ? `<span class="pill" style="position:absolute;right:6px;top:6px;--c:var(--accent);background:var(--accent);color:#fff">${ic('MessageCircle', 11)}${(f.comments || []).filter(c => !c.res).length}</span>` : ''}</button><div style="padding:6px 8px;display:flex;gap:6px;align-items:center"><span class="xs" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name)}</span><button class="link xs" data-fx="${i}" style="color:var(--bad)">Remove</button></div></div>`).join('')}</div>` : `<div class="xs muted">Drafts, references and final files. Older versions stay here.</div>`}</div>
   <div><div class="bar" style="margin-bottom:8px"><span class="sec">Checklist</span><span class="xs muted">${t.check.filter(x => x[0]).length} of ${t.check.length}</span></div>
    <div style="display:flex;flex-direction:column;gap:8px">${t.check.map((c, i) => chk(c[0], c[1], `data-ck="${i}"`)).join('')}</div>
    <form id="ckf" class="ai-box" style="margin-top:8px"><input id="ckin" placeholder="Add a checklist item" aria-label="Checklist item"><button class="ai-go" aria-label="Add">${ic('Plus', 15)}</button></form></div>
   <div><div class="sec" style="margin-bottom:8px">Comments</div>
    <div style="display:flex;flex-direction:column;gap:10px">${t.comments.map(m => `<div style="display:flex;gap:9px">${av(m.by, 28)}<div class="small"><b>${esc(nm(m.by))}</b> <span class="xs muted">${ago(m.t)}</span><div>${esc(m.text)}</div></div></div>`).join('') || '<span class="small muted">No comments yet.</span>'}</div>
    <form id="cmf" class="ai-box" style="margin-top:8px"><input id="cmin" placeholder="Comment, use @name to mention" aria-label="Comment"><button class="ai-go" style="background:var(--ink);color:var(--surface)" aria-label="Post">${ic('Send', 14)}</button></form></div>
  </div>`, root => {
    const again = () => { save(); rerender(); openTask(t.id); };
    if (isStaff(u) && t.assignee !== u.id) { root.querySelectorAll('.drawer-b input, .drawer-b select, .drawer-b textarea').forEach(x => x.disabled = true); root.querySelectorAll('.drawer-b form, label[for=tcov], label[for=tfile], [data-cv], #tcovx, #addlink, [data-lx], [data-fx]').forEach(x => x.classList.add('hide')); root.querySelectorAll('[data-tl], [data-ck]').forEach(x => x.disabled = true); root.querySelector('.drawer-b').insertAdjacentHTML('afterbegin', `<div class="soft small" style="padding:10px 12px;display:flex;gap:8px">${ic('Eye', 15)}This card belongs to ${esc(nm(t.assignee))}. You can view it; only they or your HOD can change it.</div>`); }
    root.querySelector('#tas').disabled = !lead;
    root.querySelector('#tst').onchange = e => { moveTask(t, e.target.value); again(); toast('Status updated'); };
    root.querySelector('#tas').onchange = e => { t.assignee = e.target.value || null; log(`assigned <b>${esc(t.title)}</b> to ${esc(nm(t.assignee))}`, t.dept); again(); toast('Reassigned'); };
    root.querySelector('#tdue').onchange = e => { t.due = e.target.value; again(); };
    root.querySelector('#tpr').onchange = e => { t.prio = e.target.value; again(); };
    tpl.fields.forEach(([k]) => { const el = root.querySelector('#cf_' + k); if (el) el.onchange = () => { t.cf[k] = el.value; again(); }; });
    root.querySelectorAll('[data-tl]').forEach(b => b.onclick = () => { const n = b.dataset.tl, i = t.labels.indexOf(n); i >= 0 ? t.labels.splice(i, 1) : t.labels.push(n); again(); });
    root.querySelectorAll('[data-cv]').forEach(b => b.onclick = () => { t.cover = { kind: 'grad', v: COVERS[+b.dataset.cv], text: t.cover?.text || t.title.split(/[–-]/)[0].trim().toUpperCase().slice(0, 18) }; again(); });
    const cx = root.querySelector('#tcovx'); if (cx) cx.onclick = () => { delete t.cover; again(); };
    root.querySelector('#tcov').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { t.cover = { kind: 'img', v: await readImage(f, 900) }; again(); toast('Cover photo added'); } catch (er) { toast('That file is not an image we can read'); } };
    root.querySelector('#tfile').onchange = async e => { for (const f of e.target.files) { try { t.files.push({ name: f.name, v: await readImage(f, 1200), by: S.session, t: Date.now(), comments: [] }); } catch (er) {} } log(`added photos to <b>${esc(t.title)}</b>`, t.dept); again(); toast('Photos uploaded'); };
    root.querySelectorAll('[data-fv]').forEach(b => b.onclick = () => openProof(t.id, +b.dataset.fv));
    const pc = root.querySelector('#tcovimg'); if (pc) pc.onclick = () => openProof(t.id);
    root.querySelector('#addlink').onclick = () => linkModal(t);
    root.querySelectorAll('[data-lx]').forEach(b => b.onclick = () => { t.links.splice(+b.dataset.lx, 1); again(); });
    const op = root.querySelector('#openproof'); if (op) op.onclick = () => openProof(t.id);
    root.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => { t.files.splice(+b.dataset.fx, 1); again(); });
    root.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { const c = t.check[+b.dataset.ck]; c[0] = c[0] ? 0 : 1; save(); openTask(t.id); });
    root.querySelector('#ckf').addEventListener('submit', e => { e.preventDefault(); const v = root.querySelector('#ckin').value.trim(); if (v) { t.check.push([0, v]); save(); openTask(t.id); } });
    root.querySelector('#cmf').addEventListener('submit', e => { e.preventDefault(); const v = root.querySelector('#cmin').value.trim(); if (v) { t.comments.push({ by: S.session, text: v, t: Date.now() }); save(); openTask(t.id); } });
  });
}

// ===== generic board =====
function tkCard(t) {
  const r = t.requestId && R(t.requestId), tpl = tplOf(t.dept);
  const tags = (t.tags || []).map(x => DEPTS[x] ? dpill(x) : pill(esc(x), 'gray')).join('');
  const cfs = tpl.fields.filter(([k]) => t.cf && t.cf[k]).slice(0, 2).map(([k, l]) => `<span>${esc(l.split(' /')[0])}: <b style="color:var(--ink2)">${esc(t.cf[k])}</b></span>`).join(' · ');
  return `<button class="tk" draggable="true" data-task="${t.id}" data-id="${t.id}">
   ${t.cover ? coverHTML(t.cover) : ''}
   ${(t.labels || []).length ? `<div class="tags">${t.labels.map(l => lblChip(t.dept, l)).join('')}</div>` : ''}
   ${t.type ? `<div style="display:flex;align-items:center;gap:7px" class="xs">${t.type === 'bug' ? `<span style="color:var(--bad)">${ic('Bug', 14)}</span>` : `<span style="color:var(--ok)">${ic('Bookmark', 14)}</span>`}<span class="muted" style="font-weight:600">${esc(t.id)}</span>${t.points ? `<span class="pill" style="margin-left:auto">${t.points} pts</span>` : ''}</div>` : ''}
   ${tags || r || overdue(t) ? `<div class="tags">${r ? pill('From ' + r.fromDept, 'blue') : ''}${tags}${overdue(t) ? pill('Overdue', 'red') : ''}</div>` : ''}
   <div class="tk-t"><span class="prio prio-${esc(t.prio)}"></span><span>${esc(t.title)}</span></div>
   ${cfs ? `<div class="xs muted">${cfs}</div>` : ''}
   ${(t.links || []).length ? `<div class="tags">${t.links.slice(0, 2).map(l => `<a class="pill no-open" href="${esc(l.url)}" target="_blank" rel="noopener" style="--c:var(--info);text-decoration:none" onclick="event.stopPropagation()">${ic('Globe', 11)}${esc((l.label || l.url).replace(/^https?:\/\//, '').slice(0, 26))}</a>`).join('')}</div>` : ''}
   ${t.qa ? `<div class="tags">${pill('QA: ' + nm(t.qa), 'teal')}</div>` : ''}
   <div class="tk-f"><div class="mts">${t.due ? `<span class="mt" style="${dueTone(t.due) ? `color:${TONE[dueTone(t.due)]};font-weight:600` : ''}">${ic('Calendar', 13)}${dueTxt(t.due)}</span>` : ''}${t.check.length ? `<span class="mt">${ic('ListChecks', 13)}${t.check.filter(x => x[0]).length}/${t.check.length}</span>` : ''}${t.comments.length ? `<span class="mt">${ic('MessageSquare', 13)}${t.comments.length}</span>` : ''}${(t.files || []).length ? `<span class="mt">${ic('Image', 13)}${t.files.length}</span>` : ''}${(t.files || []).reduce((a, f) => a + (f.comments || []).filter(c => !c.res).length, 0) ? `<span class="mt" style="color:var(--accent);font-weight:700">${ic('MessageSquareDot', 13)}${(t.files || []).reduce((a, f) => a + (f.comments || []).filter(c => !c.res).length, 0)}</span>` : ''}</div>${t.assignee ? av(t.assignee, 22) : `<span class="xs muted">Unassigned</span>`}</div>
  </button>`;
}
const LIST_ROLES = [['todo', 'To do'], ['doing', 'In progress'], ['hold', 'On hold'], ['review', 'Review'], ['done', 'Done']];
function boardCols(dept, opts = {}) {
  if (opts.board) return opts.board.lists.filter(l => !l.who || !isStaff() || staffBoards() || l.who === S.session).map(l => ({ key: l.id, label: l.name, color: l.who ? (U(l.who)?.c || l.c) : l.c, status: l.role, who: l.who, list: 1 }));
  return (opts.cols || BOARDS[dept]).map(c => ({ key: c[0], label: c[1], color: c[2], status: c[0] }));
}
function listOf(t, board) {
  const ls = board.lists, l = ls.find(x => x.id === t.list);
  if (l) return l.id;
  return (ls.find(x => x.role === t.status && x.who && x.who === t.assignee) || ls.find(x => x.role === t.status && !x.who) || ls.find(x => x.role === t.status) || ls[0] || {}).id;
}
function boardHTML(dept, tasks, opts = {}) {
  tasks = tasks.filter(t => canSeeTask(t));
  const cols = boardCols(dept, opts);
  const inCol = c => opts.board ? tasks.filter(t => listOf(t, opts.board) === c.key) : tasks.filter(t => t.status === c.status);
  return `<div class="kan" data-board="${dept}" data-ctxboard="${dept}" ${opts.board ? `data-bid="${opts.board.id}"` : ''}>${(opts.pre || '')}${cols.map(c => { const list = inCol(c); return `<section class="col" data-col="${c.key}" data-dept="${dept}" ${c.list ? 'data-list="1"' : ''} aria-label="${esc(c.label)}${c.who ? ' · ' + esc(nm(c.who)) : ''}"><div class="col-h" ${c.list ? `data-lh="${c.key}" title="Double-click to rename · right-click for list options"` : ''}><span class="dot" style="background:${c.color}"></span>${c.who ? `<span style="display:flex;align-items:center;gap:6px;min-width:0">${av(c.who, 20)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.label)} · ${esc(nm(c.who).split(' ')[0])}</span></span>` : `<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.label)}</span>`}<span class="cnt">${list.length}</span></div>${list.map(t => tkCard(t)).join('')}</section>`; }).join('')}${opts.post || ''}</div>`;
}
function dropInto(t, colKey, root) {
  const kan = root?.querySelector?.('[data-bid]') || document.querySelector('[data-bid]');
  const b = kan && S.boards.find(x => x.id === kan.dataset.bid);
  const l = b && b.lists.find(x => x.id === colKey);
  if (l) {
    t.list = l.id; if (b.id !== t.board) t.board = b.id;
    if (l.who && t.assignee !== l.who) { t.assignee = l.who; log(`assigned <b>${esc(t.title)}</b> to ${esc(nm(l.who))}`, t.dept); }
    moveTask(t, l.role); return;
  }
  moveTask(t, colKey);
}
function mountBoard(root, dept) {
  let drag = null;
  root.querySelectorAll('.tk[draggable]').forEach(el => {
    el.addEventListener('dragstart', e => { drag = el.dataset.id; el.classList.add('dragging'); e.dataTransfer.setData('text/plain', drag); });
    el.addEventListener('dragend', () => el.classList.remove('dragging'));
  });
  root.querySelectorAll('[data-addcol]').forEach(b => b.onclick = () => listModal(b.dataset.addcol));
  root.querySelectorAll('[data-lh]').forEach(h => h.addEventListener('dblclick', () => listModal(h.closest('[data-bid]').dataset.bid, h.dataset.lh)));
  root.querySelectorAll('.col[data-col]').forEach(col => {
    col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drop'); });
    col.addEventListener('dragleave', () => col.classList.remove('drop'));
    col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('drop'); const t = T(e.dataTransfer.getData('text/plain') || drag); if (t) { const lead = isLead() && canDept(t.dept); if (isStaff() && t.assignee && t.assignee !== S.session) { toast('You can only move your own cards'); return; } const kan = col.closest('[data-bid]'); const l = kan && S.boards.find(x => x.id === kan.dataset.bid)?.lists.find(x => x.id === col.dataset.col); if (l && l.who && l.who !== t.assignee && !lead && l.who !== S.session) { toast('Only the HOD can give a card to someone else'); return; } dropInto(t, col.dataset.col, root); save(); rerender(); toast(`Moved to ${col.getAttribute('aria-label')}`); } });
  });
}

// ===== card designer (new card) =====
function newTaskModal(dept, extra = {}) {
  const lead = isLead() && canDept(dept), tpl = tplOf(dept);
  const D = { cover: null, labels: [], files: [] };
  modal(`<div class="bar"><h2>New card · ${esc(dept)}</h2><span class="r"><button class="iconbtn" data-close aria-label="Close">${ic('X', 16)}</button></span></div>
   <div class="split" style="grid-template-columns:minmax(0,1.5fr) minmax(0,.8fr)">
   <form id="ntf" class="form">
    ${field('nt_title', 'Card title', 'text', { req: 1, full: 1, ph: 'e.g. Vendor banner – 12.12 promo' })}
    <div class="fld full"><label>Cover</label><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><button type="button" class="sw none on" data-ncv="-1" title="No cover">${ic('Ban', 14)}</button>${COVERS.map((c, i) => `<button type="button" class="sw" data-ncv="${i}" style="background:linear-gradient(135deg,${c})" title="Colour cover"></button>`).join('')}<label class="btn btn-ghost btn-sm" for="nt_cov">${ic('ImagePlus', 14)}Upload photo</label><input type="file" id="nt_cov" accept="image/*" class="hide"></div></div>
    <div class="fld full"><label>Labels</label><div id="nt_lbls" style="display:flex;gap:6px;flex-wrap:wrap"></div>
     ${lead ? `<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><input class="inp" id="nt_nl" placeholder="New label" style="flex:1;min-width:120px;padding:6px 10px" aria-label="New label name"><select class="inp" id="nt_nlc" style="width:auto;padding:6px 8px" aria-label="Label colour">${LABEL_COLORS.map(c => `<option value="${c}" style="color:${c}">● ${c}</option>`).join('')}</select><button type="button" class="btn btn-ghost btn-sm" id="nt_addl">${ic('Plus', 13)}Add label</button></div>` : ''}</div>
    ${tpl.fields.map(([k, l, ty, o]) => field('nt_cf_' + k, l, ty === 'select' ? 'select' : ty, { options: ty === 'select' ? [''].concat(o || []) : undefined, value: extra.cf?.[k] || '' })).join('')}
    ${field('nt_as', 'Assign to', 'select', { options: (lead ? members(dept) : [me()]).map(m => [m.id, m.name]), value: extra.assignee || (lead ? '' : S.session) })}
    ${field('nt_due', 'Due date', 'date', { value: dd(5) })}
    ${field('nt_pr', 'Priority', 'select', { options: ['Low', 'Medium', 'High'], value: 'Medium' })}
    ${extra.vendor ? field('nt_v', 'Vendor', 'select', { options: VENDORS.map(v => v[0]), value: extra.vendor }) : ''}
    ${field('nt_chk', 'Checklist', 'textarea', { full: 1, ph: 'One item per line' })}
    ${field('nt_desc', 'Details', 'textarea', { full: 1 })}
    <div class="fld full"><label for="nt_files">Attach photos</label><input class="inp" type="file" id="nt_files" accept="image/*" multiple><span class="hint" id="nt_fh">References, drafts or briefs.</span></div>
    <div class="bar full"><span class="xs muted">${lead ? `${ic('PenTool', 12)} Change the fields every card has in Card design.` : ''}</span><span class="r"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent">Create card</button></span></div></form>
   <div><div class="sec" style="margin-bottom:8px">Preview</div><div id="ntprev" style="background:var(--sunken);border-radius:12px;padding:10px;pointer-events:none"></div></div></div>`, m => {
    const f = m.querySelector('#ntf');
    const draft = () => { const v = formData(f); const cf = {}; tpl.fields.forEach(([k]) => cf[k] = v['nt_cf_' + k] || ''); return { id: 'NEW', dept, title: v.nt_title || 'Card title', assignee: v.nt_as, due: v.nt_due, prio: v.nt_pr, cover: D.cover, labels: D.labels, cf, files: D.files, check: (v.nt_chk || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => [0, x]), comments: [], tags: [] }; };
    const lbls = () => { m.querySelector('#nt_lbls').innerHTML = tpl.labels.map(([n, c]) => `<button type="button" class="lbl ${D.labels.includes(n) ? '' : 'off'}" data-nl="${esc(n)}" style="--lc:${c};${D.labels.includes(n) ? `background:${c}` : ''}">${D.labels.includes(n) ? ic('Check', 11) : ''}${esc(n)}</button>`).join(''); m.querySelectorAll('[data-nl]').forEach(b => b.onclick = () => { const n = b.dataset.nl, i = D.labels.indexOf(n); i >= 0 ? D.labels.splice(i, 1) : D.labels.push(n); lbls(); prev(); }); };
    const prev = () => { m.querySelector('#ntprev').innerHTML = tkCard(draft()); };
    lbls(); prev(); f.addEventListener('input', prev);
    m.querySelectorAll('[data-ncv]').forEach(b => b.onclick = () => { m.querySelectorAll('[data-ncv]').forEach(x => x.classList.remove('on')); b.classList.add('on'); const i = +b.dataset.ncv; D.cover = i < 0 ? null : { kind: 'grad', v: COVERS[i], text: (f.nt_title.value || '').split(/[–-]/)[0].trim().toUpperCase().slice(0, 18) }; prev(); });
    m.querySelector('#nt_cov').onchange = async e => { const fl = e.target.files[0]; if (!fl) return; try { D.cover = { kind: 'img', v: await readImage(fl, 900) }; m.querySelectorAll('[data-ncv]').forEach(x => x.classList.remove('on')); prev(); } catch (er) { toast('That file is not an image we can read'); } };
    m.querySelector('#nt_files').onchange = async e => { D.files = []; for (const fl of e.target.files) { try { D.files.push({ name: fl.name, v: await readImage(fl, 1200), by: S.session, t: Date.now() }); } catch (er) {} } m.querySelector('#nt_fh').textContent = D.files.length + ' photo(s) attached'; prev(); };
    const al = m.querySelector('#nt_addl'); if (al) al.onclick = () => { const n = m.querySelector('#nt_nl').value.trim(); if (!n || tpl.labels.some(l => l[0].toLowerCase() === n.toLowerCase())) return; tpl.labels.push([n, m.querySelector('#nt_nlc').value]); D.labels.push(n); m.querySelector('#nt_nl').value = ''; lbls(); prev(); };
    f.addEventListener('submit', e => { e.preventDefault(); const d = draft(); if (!f.nt_title.value.trim()) return; if (D.cover && D.cover.kind === 'grad' && !D.cover.text) D.cover.text = d.title.toUpperCase().slice(0, 18);
      if (!extra.board && (DEPTS[dept]?.boards || location.hash === '#board')) extra.board = curBoard(dept)?.id;
      if (!extra.space && location.hash === '#cu-board' && curSpace(dept) !== 'all') extra.space = curSpace(dept);
      const toBacklog = dept === 'IT' || ['#sprint-board', '#backlog', '#sprints'].includes(location.hash);
      const t = newTask(Object.assign({ dept, title: f.nt_title.value.trim(), assignee: d.assignee, by: S.session, due: d.due, prio: d.prio, desc: f.nt_desc.value, cover: D.cover, labels: D.labels.slice(), cf: d.cf, files: D.files.map(x => Object.assign(x, { comments: [] })), check: d.check }, extra, { assignee: d.assignee }, f.nt_v ? { vendor: f.nt_v.value } : {}));
      if (dept === 'IT') { t.type = 'story'; t.points = 3; t.sprint = null; }
      log(`created <b>${esc(t.title)}</b> for ${esc(nm(t.assignee))}`, dept); save(); closeModal(); rerender(); toast(toBacklog ? 'Added to the backlog' : `Card created for ${nm(t.assignee)}`); });
  }, 'wide');
}

function linkModal(t) {
  modal(`<h2>Add website link</h2><p class="small muted">Where this design is live, or the page being built.</p><form id="lkf" class="form">${field('lk_u', 'Website address', 'text', { req: 1, full: 1, ph: 'https://' })}${field('lk_l', 'Label', 'text', { ph: 'e.g. 11.11 landing page' })}${field('lk_s', 'Status', 'select', { options: ['Live', 'Draft', 'Staging'] })}<div class="err full" id="lkerr"></div><div class="bar full"><span class="r"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent">Add link</button></span></div></form>`, m => m.querySelector('#lkf').addEventListener('submit', e => {
    e.preventDefault(); let u = m.querySelector('#lk_u').value.trim(); if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    try { const x = new URL(u); if (!x.hostname.includes('.')) throw 0; } catch (er) { m.querySelector('#lkerr').textContent = 'That doesn’t look like a website address.'; return; }
    (t.links = t.links || []).push({ url: u, label: m.querySelector('#lk_l').value.trim(), state: m.querySelector('#lk_s').value, by: S.session, t: Date.now() });
    log(`added a link to <b>${esc(t.title)}</b>`, t.dept); save(); closeModal(); rerender(); if ($('#drawer')) openTask(t.id); toast('Link added');
  }));
}

// Suggest where an approved request should go: same vendor as before, a workspace named after the vendor, else the default
function suggestBoard(r) {
  const bs = boardsOf(r.toDept), v = (r.fields.vendor || '').trim().toLowerCase();
  if (v) {
    const named = bs.find(b => b.name.toLowerCase().includes(v) || v.includes(b.name.toLowerCase()));
    if (named) return [named.id, `workspace named after ${r.fields.vendor}`];
    const prev = S.tasks.find(t => t.dept === r.toDept && t.board && (t.cf?.vendor || '').toLowerCase() === v && bs.some(b => b.id === t.board));
    if (prev) return [prev.board, `${r.fields.vendor} work is usually in ${bs.find(b => b.id === prev.board).name}`];
  }
  const ib = inboxBoard(r.toDept);
  return [ib.id, 'default workspace for new requests'];
}
