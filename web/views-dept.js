// ===== shared department helpers =====
const subSeg = (dept, cur) => !DEPTS[dept].sub.length ? '' : `<div class="seg subseg">${DEPTS[dept].sub.map(([k, l]) => `<a href="#${k}" class="${k === cur ? 'on' : ''}">${l}</a>`).join('')}</div>`;
const pendingTo = d => S.requests.filter(r => r.status === 'pending' && r.toDept === d);
function reqCardsCol(dept, label = 'New requests') {
  const list = pendingTo(dept);
  const hod = hodOf(dept);
  return `<section class="col" style="background:color-mix(in srgb,var(--accent) 7%,var(--sunken))"><div class="col-h"><span class="dot" style="background:var(--accent)"></span>${label}<span class="cnt">${list.length}</span></div>
   ${[...new Set(list.map(r => r.fromDept))].map(fd => `<div class="xs" style="display:flex;align-items:center;gap:6px;font-weight:700;color:var(--mute);margin-top:4px"><i style="width:8px;height:8px;border-radius:50%;background:${DEPTS[fd]?.c || 'var(--mute2)'}"></i>From ${esc(fd)} · ${list.filter(r => r.fromDept === fd).length}</div>` + list.filter(r => r.fromDept === fd).map(r => { const st = curStep(r), mine = st.approver === S.session; return `<button class="tk" data-req="${r.id}"><div class="tags">${dpill(r.fromDept)}${r.fields.needed && daysFrom(r.fields.needed) < 0 ? pill('Overdue', 'red') : ''}</div><div class="tk-t"><span class="prio prio-${esc(r.fields.priority || r.fields.severity || 'Medium')}"></span><span>${esc(r.title)}</span></div><div class="xs muted">${r.fields.vendor ? esc(r.fields.vendor) + ' · ' : ''}from ${esc(nm(r.from))}</div>${mine ? `<span class="btn btn-sm btn-accent">${ic('Check', 13)}Approve & assign</span>` : `<span class="xs muted">${ic('Clock', 12)} Waiting: ${esc(stepLabel(r, st))} (${esc(nm(st.approver))})</span>`}<div class="tk-f"><span class="mt xs muted">${ic('Calendar', 13)}${r.fields.needed ? dueTxt(r.fields.needed) : '—'}</span>${av(r.from, 22)}</div></button>`; }).join('')).join('') || `<div class="xs muted" style="padding:8px">No new requests. ${hod === S.session ? 'Approvals land here.' : ''}</div>`}</section>`;
}
function personFilter(dept, key) {
  if (isStaff()) return '';
  const v = UI.board[key] || '';
  return `<select class="inp" style="width:auto" data-pf="${key}" aria-label="Filter by person"><option value="">Everyone</option>${teamOf(dept).map(m => `<option value="${m.id}" ${v === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>`;
}
function mountPF(root) { root.querySelectorAll('[data-pf]').forEach(s => s.onchange = () => { UI.board[s.dataset.pf] = s.value; rerender(); }); }
const byPerson = (list, key) => UI.board[key] ? list.filter(t => t.assignee === UI.board[key]) : list;

// Gantt: week / month / year, drag to move, drag edges to shrink or expand
const TL_SCALES = { week: { days: 21, off: -3, minW: 980 }, month: { days: 92, off: -14, minW: 1500 }, year: { days: 366, off: -31, minW: 1500 } };
const tlScaleSeg = () => `<div class="seg" role="group" aria-label="Timeline scale">${['week', 'month', 'year'].map(k => `<button data-tls="${k}" class="${(UI.tlScale || 'week') === k ? 'on' : ''}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>`;
function mountTlScale(root) { root.querySelectorAll('[data-tls]').forEach(b => b.onclick = () => { UI.tlScale = b.dataset.tls; rerender(); }); }
function ganttHTML(groups, o = {}) {
  const sc = TL_SCALES[UI.tlScale || 'week'], days = sc.days;
  let startD = today0().getTime() + sc.off * DAY;
  if ((UI.tlScale || 'week') === 'year') { const d = new Date(today0()); d.setDate(1); d.setMonth(d.getMonth() - 1); startD = d.getTime(); }
  const ds = Array.from({ length: days }, (_, i) => iso(startD + i * DAY));
  const idx = s => Math.round((new Date(s + 'T00:00:00') - new Date(ds[0] + 'T00:00:00')) / DAY);
  const ti = idx(dd(0)), pct = n => (n / days * 100).toFixed(3) + '%';
  const scale = UI.tlScale || 'week';
  let head = '';
  if (scale === 'week') head = ds.map((s, i) => { const d = new Date(s + 'T00:00:00'); return `<div class="g-day ${[0, 6].includes(d.getDay()) ? 'we' : ''} ${i === ti ? 'today' : ''}" style="flex:1">${'SMTWTFS'[d.getDay()]}<div style="font-weight:700;color:${i === ti ? 'var(--accent)' : 'var(--ink)'}">${d.getDate() === 1 ? MON[d.getMonth()] + ' 1' : d.getDate()}</div></div>`; }).join('');
  else {
    const months = []; ds.forEach((s, i) => { const d = new Date(s + 'T00:00:00'), k = d.getFullYear() + '-' + d.getMonth(); if (!months.length || months[months.length - 1].k !== k) months.push({ k, label: MON[d.getMonth()] + (d.getMonth() === 0 || !months.length ? ' ' + d.getFullYear() : ''), n: 0 }); months[months.length - 1].n++; });
    head = `<div style="display:flex;flex-direction:column;width:100%"><div style="display:flex">${months.map(m => `<div class="g-mon" style="width:${pct(m.n)}">${m.label}</div>`).join('')}</div>${scale === 'month' ? `<div style="display:flex;position:relative;height:18px">${ds.map((s, i) => { const d = new Date(s + 'T00:00:00'); return d.getDay() === 1 ? `<span class="g-wk" style="left:${pct(i)}">${d.getDate()}</span>` : ''; }).join('')}</div>` : ''}</div>`;
  }
  const grid = scale === 'week' ? `repeating-linear-gradient(90deg,var(--line2) 0 1px,transparent 1px calc(100% / ${days}))` : scale === 'month' ? `repeating-linear-gradient(90deg,var(--line2) 0 1px,transparent 1px calc(100% / ${days} * 7))` : 'none';
  let rows = '';
  groups.forEach(g => {
    rows += `<div class="g-row" style="background:var(--surface2)"><div class="g-name" style="font-weight:700">${g.head}</div><div class="g-days"></div></div>`;
    g.items.forEach(it => {
      const a0 = idx(it.start || it.due), b0 = idx(it.due || it.start), a = Math.max(0, a0), b = Math.min(days - 1, b0);
      const vis = b >= 0 && a <= days - 1 && b >= a;
      rows += `<div class="g-row"><div class="g-name"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.name)}</span>${it.tag || ''}</div><div class="g-days" style="background-image:${grid}">
       ${vis ? `<div class="g-bar ${it.dash ? 'dash' : ''}" ${it.task ? `data-gt="${it.task}" data-task="${it.task}"` : it.req ? `data-req="${it.req}"` : ''} style="left:calc(${pct(a)} + 1px);width:calc(${pct(b - a + 1)} - 2px);background:${it.c};color:${it.dash ? it.c : '#fff'}" title="${esc(it.name)} · ${fmtD(it.start || it.due)} – ${fmtD(it.due)}">${it.task ? '<i class="g-h l"></i>' : ''}<span>${esc(it.label || it.name)}</span>${it.task ? '<i class="g-h r"></i>' : ''}</div>` : ''}</div></div>`;
    });
  });
  return `<div class="card tw"><div class="gantt" data-gantt="${days}" style="min-width:${sc.minW}px"><div class="g-head"><div class="g-name sec">Task</div><div class="g-days" style="display:flex">${head}</div></div><div style="position:relative">${rows}${ti >= 0 && ti < days ? `<div class="g-today" style="left:calc(240px + (100% - 240px) * ${(ti + .5) / days})"></div>` : ''}</div></div></div>`;
}
function mountGantt(root) {
  const g = root.querySelector('[data-gantt]'); if (!g) return;
  const days = +g.dataset.gantt;
  root.querySelectorAll('[data-gt]').forEach(bar => {
    let x0 = null, mode = 'move', moved = false, w0 = 0, l0 = 0;
    bar.addEventListener('pointerdown', e => { if (e.button !== 0) return; x0 = e.clientX; moved = false; mode = e.target.classList.contains('l') ? 'l' : e.target.classList.contains('r') ? 'r' : 'move'; w0 = bar.offsetWidth; l0 = bar.offsetLeft; bar.setPointerCapture(e.pointerId); e.preventDefault(); });
    bar.addEventListener('pointermove', e => { if (x0 == null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 3) moved = true; if (!moved) return;
      if (mode === 'move') bar.style.transform = `translateX(${dx}px)`; else if (mode === 'r') bar.style.width = Math.max(8, w0 + dx) + 'px'; else { bar.style.left = Math.min(l0 + w0 - 8, l0 + dx) + 'px'; bar.style.width = Math.max(8, w0 - dx) + 'px'; } });
    bar.addEventListener('pointerup', e => {
      if (x0 == null) return; const dx = e.clientX - x0; x0 = null;
      const t = T(bar.dataset.gt); if (!t) return;
      if (!moved) { openTask(t.id); return; }
      const dayW = g.querySelector('.g-row .g-days').getBoundingClientRect().width / days, n = Math.round(dx / dayW);
      const sh = (s, k) => iso(new Date(s + 'T00:00:00').getTime() + k * DAY);
      if (n) {
        t.start = t.start || t.due;
        if (mode === 'move') { t.start = sh(t.start, n); t.due = sh(t.due, n); }
        else if (mode === 'r') { t.due = sh(t.due, n); if (t.due < t.start) t.due = t.start; }
        else { t.start = sh(t.start, n); if (t.start > t.due) t.start = t.due; }
        log(`rescheduled <b>${esc(t.title)}</b>: ${fmtD(t.start)} – ${fmtD(t.due)}`, t.dept); save();
        toast(`${t.title}: ${fmtD(t.start)} – ${fmtD(t.due)}`);
      }
      rerender();
    });
    bar.addEventListener('click', e => e.stopPropagation(), true);
  });
}
const BARC = { todo: '#8B5CF6', ready: '#8B5CF6', backlog: '#94A3B8', doing: '#3B82F6', code: '#7C3AED', qa: '#14A79E', review: '#D97706', blocked: '#DC2626', done: '#10B981', waiting: '#D97706', withit: '#0EA5A4', idea: '#94A3B8' };

// ===== Work styles: the same department tasks, worked as Trello, Jira or ClickUp =====
const curWs = () => UI.ws || me().dept;
const styleSeg = (k, cur) => `<div class="seg subseg">${STYLES[k].pages.map(([p, l]) => `<a href="#${p}" class="${p === cur ? 'on' : ''}">${l}</a>`).join('')}</div>`;
const colName = (d, st) => (BOARDS[d].find(c => c[0] === st) || [, st])[1];

// ===== TRELLO style: workspaces (boards) with lists and cards =====
const boardsOf = d => S.boards.filter(b => b.dept === d);
const inboxBoard = d => boardsOf(d).find(b => b.inbox) || boardsOf(d)[0];
function curBoard(d = curWs()) { const bs = boardsOf(d); return bs.find(b => b.id === UI.curBoard) || bs[0]; }
function boardBar(d, b) {
  const n = pendingTo(d).length;
  return `${!isStaff() && n ? `<a class="card" href="#requests-in" style="padding:10px 14px;display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink);border-color:color-mix(in srgb,var(--accent) 35%,var(--line))">${ic('Inbox', 17)}<span class="small" style="flex:1"><b>${n} new request${n > 1 ? 's' : ''} waiting.</b> ${DEPTS[d].boards ? 'They join a workspace only after you approve them and choose where they go.' : 'Approve them to add them to the team’s work.'}</span><span class="btn btn-sm btn-accent">Review requests</span></a>` : ''}
   <div class="bar">${personFilter(d, 'bd-' + d)}<span class="xs muted" style="align-self:center">${ic('MousePointerClick', 13)} Right-click a list or card for options · double-click a list name to rename it</span><span class="r">${leadOf(d) ? `<button class="btn btn-ghost" data-addcol="${b.id}">${ic('Columns3', 15)}Add column</button>` : ''}</span></div>`;
}
view('board', { wide: true, crumb: () => curWs() + ' · Workspace', title: () => curBoard()?.name || 'Board', render() {
  const d = curWs(), b = curBoard(d); if (!b) return empty('SquareKanban', 'No workspaces yet', 'Create one from the sidebar.');
  const ts = byPerson(S.tasks.filter(t => t.dept === d && (t.board || inboxBoard(d).id) === b.id), 'bd-' + d);
  return boardBar(d, b) + boardHTML(d, ts, { board: b, post: leadOf(d) ? `<button class="addcol" data-addcol="${b.id}">${ic('Plus', 16)}Add column</button>` : '' }) + `<div class="xs muted">Drag cards between lists. Right-click a card for more options. ${d === 'Design' ? 'Finished work goes to “Requester review”; the requester accepts it in My Requests. ' : ''}New requests appear in Requests until the HOD approves them. These are the same cards your teammates see in the Jira and ClickUp styles.</div>`;
}, mount(root) { mountBoard(root, curWs()); mountPF(root); } });

function hoursMap(dept, n = 10, filter = () => true) {
  const days = []; let d = today0().getTime(); while (days.length < n) { const x = new Date(d); if (x.getDay() && x.getDay() < 6) days.push(iso(d)); d += DAY; }
  const map = {}; teamOf(dept).forEach(m => { map[m.id] = days.map(day => { let h = 0; S.tasks.filter(t => t.dept === dept && t.assignee === m.id && filter(t) && !['done', 'idea', 'backlog'].includes(t.status)).forEach(t => { const s = t.start || t.due; if (s <= day && day <= t.due) h += t.prio === 'High' || t.prio === 'Urgent' ? 4 : 3; }); return Math.min(h, 12); }); });
  return { days, map };
}
const heatC = h => h >= 9 ? 'var(--bad)' : h >= 7 ? 'var(--warn)' : h >= 3 ? 'var(--teal)' : 'color-mix(in srgb,var(--teal) 35%,var(--surface))';
function workspaceModal(dept, b) {
  const isNew = !b;
  modal(`<h2>${isNew ? 'New workspace' : 'Edit workspace'}</h2><p class="small muted">${isNew ? 'A workspace is its own board, with its own cards. Create one per client, campaign or kind of work.' : ''}</p>
   <form id="wsf" class="form">${field('ws_n', 'Workspace name', 'text', { req: 1, full: 1, value: b?.name || '', ph: 'e.g. Morning Bakery 2027' })}
    <div class="fld full"><label>Colour</label><div style="display:flex;gap:6px;flex-wrap:wrap">${LABEL_COLORS.map((c, i) => `<label style="cursor:pointer"><input type="radio" name="wsc" value="${c}" ${(b ? b.c === c : i === 4) ? 'checked' : ''} class="hide"><span class="sw" style="background:${c};display:block"></span></label>`).join('')}</div></div>
    <div class="fld full"><label>Icon</label><div style="display:flex;gap:6px;flex-wrap:wrap">${['SquareKanban', 'Store', 'Palette', 'Globe', 'Printer', 'Camera', 'Megaphone', 'Star'].map((n, i) => `<label style="cursor:pointer"><input type="radio" name="wsi" value="${n}" ${(b ? (b.icon || 'SquareKanban') === n : i === 0) ? 'checked' : ''} class="hide"><span class="sw" style="width:34px;height:30px;display:grid;place-items:center;background:var(--sunken)">${ic(n, 15)}</span></label>`).join('')}</div></div>
    <div class="bar full"><span class="r"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent">${isNew ? 'Create workspace' : 'Save'}</button></span></div></form>`, m => m.querySelector('#wsf').addEventListener('submit', e => {
    e.preventDefault(); const fd = new FormData(e.target), n = String(fd.get('ws_n')).trim(); if (!n) return;
    if (isNew) { const nb = { id: uid('b'), dept, name: n, c: fd.get('wsc'), icon: fd.get('wsi'), created: Date.now(), by: S.session, lists: deptLists(dept) }; S.boards.push(nb); UI.curBoard = nb.id; log(`created workspace <b>${esc(n)}</b>`, dept); }
    else { b.name = n; b.c = fd.get('wsc'); b.icon = fd.get('wsi'); }
    save(); closeModal(); if (isNew) go('board'); else rerender(); toast(isNew ? `Workspace “${n}” created` : 'Saved');
  }));
}
function deleteWorkspace(b) {
  const n = S.tasks.filter(t => t.board === b.id).length, others = boardsOf(b.dept).filter(x => x.id !== b.id);
  if (!others.length) { toast('Keep at least one workspace'); return; }
  modal(`<h2>Delete “${esc(b.name)}”?</h2><p class="small muted">${n ? `Its ${n} card${n > 1 ? 's' : ''} will move to the workspace you choose.` : 'This workspace has no cards.'}</p>${n ? field('mvto', 'Move cards to', 'select', { options: others.map(o => [o.id, o.name]) }) : ''}<div class="bar"><span class="r"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-no" id="dodel">Delete workspace</button></span></div>`, m => m.querySelector('#dodel').onclick = () => {
    const to = m.querySelector('#mvto')?.value || others[0].id; S.tasks.filter(t => t.board === b.id).forEach(t => t.board = to);
    if (b.inbox) (S.boards.find(x => x.id === to) || others[0]).inbox = true;
    S.boards = S.boards.filter(x => x.id !== b.id); if (UI.curBoard === b.id) UI.curBoard = to; audit(`Deleted workspace ${b.name}`); save(); closeModal(); rerender(); toast('Workspace deleted');
  });
}

// ===== CLICKUP style: spaces, board, triage table and planning =====
const curSpace = d => spacesOf(d).some(s => s.id === UI.space) ? UI.space : 'all';
const spaceName = t => spacesOf(t.dept).find(s => s.id === spaceOfTask(t))?.name || '—';
view('spaces', { crumb: () => curWs() + ' · ClickUp style', title: 'Spaces', render() {
  const d = curWs(), lead = leadOf(d), hasBlocked = BOARDS[d].some(c => c[0] === 'blocked');
  return `<div class="bar">${styleSeg('clickup', 'spaces')}<span class="r">${lead ? `<button class="btn btn-accent" id="newsp">${ic('Plus', 15)}Create space</button>` : ''}</span></div>
   <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${spacesOf(d).map(sp => { const ts = S.tasks.filter(t => t.dept === d && spaceOfTask(t) === sp.id); return `<section class="card" style="padding:16px;display:flex;flex-direction:column;gap:12px"><div style="display:flex;align-items:center;gap:12px"><span class="dsq" style="background:${sp.c};width:42px;height:42px;border-radius:12px">${ic(sp.icon, 20)}</span><div style="flex:1;min-width:0"><b style="font-size:15px">${esc(sp.name)}</b><div class="xs muted">Starts with: ${esc(sp.setup)}</div></div></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${[['Open', ts.filter(t => t.status !== 'done').length], hasBlocked ? ['Blocked', ts.filter(t => t.status === 'blocked').length] : ['In review', ts.filter(t => t.status === 'review').length], ['Done', ts.filter(t => t.status === 'done').length]].map(([l, v]) => `<div class="soft" style="padding:8px 10px"><div class="xs muted">${l}</div><b class="tnum">${v}</b></div>`).join('')}</div>
    <div style="display:flex;align-items:center;gap:8px">${avs(sp.members, 26)}<span class="xs muted">${sp.members.length} members</span><a class="btn btn-sm btn-ghost" style="margin-left:auto" href="#cu-board" data-space="${sp.id}">Open</a></div></section>`; }).join('')}</div>
   <div class="soft small" style="padding:10px 12px;display:flex;gap:8px">${ic('Lock', 14)}Spaces are only visible to the ${esc(d)} department and its directors. Tasks without a space appear in the first one.</div>`;
}, mount(root) {
  const d = curWs();
  root.querySelectorAll('[data-space]').forEach(a => a.addEventListener('click', () => { UI.space = a.dataset.space; }));
  const b = root.querySelector('#newsp'); if (!b) return;
  b.onclick = () => modal(`<h2>Create space</h2><form id="spf" class="form">${field('sp_n', 'Space name', 'text', { req: 1, full: 1, ph: 'e.g. ' + d + ' projects' })}${field('sp_c', 'Colour', 'select', { options: [['#0EA5A4', 'Teal'], ['#8B5CF6', 'Violet'], ['#F59E0B', 'Amber'], ['#3B82F6', 'Blue'], ['#EC4899', 'Pink']] })}${field('sp_s', 'Starting setup', 'select', { options: ['Board', 'Triage table', 'Blank space'] })}
   <div class="fld full"><label>Members (${esc(d)} department only)</label><div style="display:flex;gap:8px;flex-wrap:wrap">${members(d).map(m => `<label class="soft" style="padding:6px 10px;display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" name="mem" value="${m.id}" ${m.id === S.session ? 'checked' : ''}>${esc(m.name)}</label>`).join('')}</div></div>
   <div class="bar full"><span class="r"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent">Create space</button></span></div></form>`, m => m.querySelector('#spf').addEventListener('submit', e => { e.preventDefault(); const fd = new FormData(e.target); S.spaces.push({ id: uid('sp'), dept: d, name: fd.get('sp_n'), c: fd.get('sp_c'), icon: 'Layers', members: fd.getAll('mem'), setup: fd.get('sp_s') }); log(`created space <b>${esc(fd.get('sp_n'))}</b>`, d); save(); closeModal(); rerender(); toast('Space created'); }));
} });

view('cu-board', { wide: true, crumb: () => curWs() + ' · ClickUp style', title: 'Board', render() {
  const d = curWs(), sp = curSpace(d);
  const ts = byPerson(S.tasks.filter(t => t.dept === d && (sp === 'all' || spaceOfTask(t) === sp)), 'cu-' + d);
  return `<div class="bar">${styleSeg('clickup', 'cu-board')}<div class="seg"><button data-sp="all" class="${sp === 'all' ? 'on' : ''}">All spaces</button>${spacesOf(d).map(s => `<button data-sp="${s.id}" class="${sp === s.id ? 'on' : ''}">${esc(s.name)}</button>`).join('')}</div>${personFilter(d, 'cu-' + d)}<span class="r xs muted" style="align-self:center">${ic('MousePointerClick', 13)} Right-click a column to add a card</span></div>
   ${boardHTML(d, ts)}<div class="xs muted">${BOARDS[d].some(c => c[0] === 'blocked') ? 'Use Blocked to flag work that needs help. ' : ''}Done means the team finished; requests close when the requester accepts.</div>`;
}, mount(root) { mountBoard(root, curWs()); mountPF(root); root.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { UI.space = b.dataset.sp; rerender(); }); } });

view('triage', { crumb: () => curWs() + ' · ClickUp style', title: 'Triage table', render() {
  const d = curWs(), f = UI.triage || 'all';
  const reqs = S.requests.filter(r => r.toDept === d && !CAT[r.type]?.internal && (!isStaff() || T(r.taskId)?.assignee === S.session));
  const rows = reqs.map(r => { const t = T(r.taskId); return { r, t, status: r.status === 'pending' ? 'Awaiting ' + (stepLabel(r, curStep(r)) || 'approval') : r.status === 'rejected' ? 'Rejected' : t ? colName(d, t.status) : 'Done' }; });
  const list = f === 'all' ? rows : f === 'new' ? rows.filter(x => x.r.status === 'pending') : rows.filter(x => x.r.status !== 'pending');
  const late = rows.filter(x => x.r.status === 'pending' && Date.now() - x.r.created > 24 * 36e5).length;
  return `<div class="bar">${styleSeg('clickup', 'triage')}<div class="seg">${[['all', 'All'], ['new', 'Needs approval'], ['work', 'Approved']].map(([k, l]) => `<button data-tf="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div>${late ? pill(late + ' past the 1-day reply target', 'red', 1) : ''}<span class="r"><a class="btn btn-ghost" href="#raise">${ic('FileInput', 15)}Request form</a></span></div>
   <section class="card"><div class="tw"><table><thead><tr><th>Request</th><th>Status</th><th>Type</th><th>Requester</th><th>Priority</th><th>Owner</th><th>Due</th><th></th></tr></thead><tbody>
    ${list.map(({ r, t, status }) => `<tr class="click" data-req="${r.id}"><td><b class="small">${esc(r.title)}</b><div class="xs muted">${esc(r.id)}${r.fields.purpose ? ' · ' + esc(r.fields.purpose) : ''}</div></td><td>${pill(status, status.startsWith('Awaiting') ? 'amber' : status === 'Rejected' ? 'red' : status === 'Done' ? 'green' : 'blue', 1)}</td><td class="small">${esc(r.fields.format || CAT[r.type]?.name || '')}</td><td style="white-space:nowrap">${av(r.from, 22)} <span class="small">${esc(r.fromDept)}</span></td><td>${pill(r.fields.priority || r.fields.severity || (r.fields.needed && daysFrom(r.fields.needed) <= 2 ? 'Urgent' : 'Normal'), daysFrom(r.fields.needed || dd(9)) <= 2 ? 'red' : 'gray')}</td><td>${t ? av(t.assignee, 22) : '<span class="xs muted">Unassigned</span>'}</td><td class="small">${fmtD(r.fields.needed || r.fields.from)}</td><td>${r.status === 'pending' && curStep(r)?.approver === S.session ? `<span class="btn btn-sm btn-accent">Approve & assign</span>` : ''}</td></tr>`).join('') || `<tr><td colspan="8">${empty('Inbox', 'No requests')}</td></tr>`}
    ${S.tasks.filter(t => t.dept === d && !t.requestId && (f !== 'new') && inMyScope(t)).slice(0, 5).map(t => `<tr class="click" data-task="${t.id}"><td><b class="small">${esc(t.title)}</b><div class="xs muted">Internal task · ${esc(spaceName(t))}</div></td><td>${pill(colName(d, t.status), t.status === 'blocked' ? 'red' : t.status === 'done' ? 'green' : 'blue', 1)}</td><td class="small">Internal</td><td class="small">${esc(d)}</td><td>${pill(t.prio, ['High', 'Urgent'].includes(t.prio) ? 'red' : 'gray')}</td><td>${av(t.assignee, 22)}</td><td class="small">${fmtD(t.due)}</td><td></td></tr>`).join('')}
   </tbody></table></div></section>`;
}, mount(root) { root.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { UI.triage = b.dataset.tf; rerender(); }); } });

view('planning', { crumb: () => curWs() + ' · ClickUp style', title: 'Planning & delivery', render() {
  const d = curWs(), tab = UI.dplan || 'gantt';
  const ts = S.tasks.filter(t => t.dept === d && t.status !== 'done' && inMyScope(t));
  return `<div class="bar">${styleSeg('clickup', 'planning')}<div class="seg">${[['list', 'Planning list'], ['gantt', 'Gantt'], ['sched', 'Delivery schedule']].map(([k, l]) => `<button data-dp="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${tab === 'gantt' ? tlScaleSeg() : ''}</div>
   ${tab === 'gantt' ? ganttHTML(spacesOf(d).map(sp => ({ head: `<span class="dsq" style="background:${sp.c}">${ic(sp.icon, 12)}</span> ${esc(sp.name)}`, items: ts.filter(t => spaceOfTask(t) === sp.id).map(t => ({ name: t.title + ' · ' + nm(t.assignee).split(' ')[0], label: t.title, start: t.start || t.due, due: t.due, c: BARC[t.status] || DEPTS[d].c, task: t.id })) })), { key: 'pl-' + d }) :
    tab === 'list' ? `<section class="card"><div class="tw"><table><thead><tr><th>Task</th><th>Owner</th><th>Space</th><th>Start</th><th>Due</th><th>Status</th></tr></thead><tbody>${ts.map(t => `<tr><td><button class="link small" data-task="${t.id}">${esc(t.title)}</button></td><td>${who(t.assignee, '', 22)}</td><td class="small">${esc(spaceName(t))}</td><td><input class="inp" type="date" value="${t.start || ''}" data-pl="start" data-t="${t.id}" style="width:150px" aria-label="Start date"></td><td><input class="inp" type="date" value="${t.due || ''}" data-pl="due" data-t="${t.id}" style="width:150px" aria-label="Due date"></td><td>${pill(colName(d, t.status), t.status === 'blocked' ? 'red' : 'blue', 1)}</td></tr>`).join('')}</tbody></table></div></section>` :
    `<section class="card"><div class="ch">Upcoming deliveries</div><div class="tw"><table><thead><tr><th>Hand-off</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody>${ts.slice().sort((a, b) => a.due < b.due ? -1 : 1).map(t => `<tr class="click" data-task="${t.id}"><td><b class="small">${esc(t.title)}</b></td><td>${who(t.assignee, '', 22)}</td><td class="small" style="color:${dueTone(t.due) ? TONE[dueTone(t.due)] : 'inherit'}">${dueTxt(t.due)}</td><td>${t.status === 'blocked' ? pill('Blocked', 'red', 1) : overdue(t) ? pill('Late', 'red', 1) : pill('On track', 'green', 1)}</td></tr>`).join('')}</tbody></table></div></section>`}
   <div class="xs muted">One set of tasks: edits here show on the board, timeline and schedule, and in the Trello and Jira styles.</div>`;
}, mount(root) { root.querySelectorAll('[data-dp]').forEach(b => b.onclick = () => { UI.dplan = b.dataset.dp; rerender(); }); root.querySelectorAll('[data-pl]').forEach(i => i.onchange = () => { T(i.dataset.t)[i.dataset.pl] = i.value; save(); toast('Date saved'); }); mountGantt(root); mountTlScale(root); } });

view('data-dashboard', { dept: 'Data', title: 'Data dashboard', render() {
  const ts = S.tasks.filter(t => t.dept === 'Data'), reqs = S.requests.filter(r => r.toDept === 'Data');
  const st = k => ts.filter(t => t.status === k).length;
  const un = reqs.filter(r => r.status === 'pending').length + ts.filter(t => !t.assignee).length;
  const src = {}; reqs.forEach(r => src[r.fromDept] = (src[r.fromDept] || 0) + 1);
  const ms = teamOf('Data');
  return `<div class="bar">${subSeg('Data', 'data-dashboard')}</div>
   <div class="kpis">${kpi('Unassigned', un, 'Needs an owner', un ? 'amber' : 'green', 'UserX', 'var(--warn)')}${kpi('In progress', st('doing') + st('ready') + st('review'), 'Across both spaces', 'blue', 'Loader', 'var(--info)')}${kpi('Completed', st('done') + reqs.filter(r => r.status === 'done').length, '', 'green', 'CircleCheck', 'var(--ok)')}${kpi('On-time delivery', '92%', '2.3 days average turnaround', 'green', 'Timer', DEPTS.Data.c)}</div>
   <div class="split"><section class="card"><div class="ch">Analyst workload <span class="sub">open of total</span></div><div class="cb" style="display:flex;flex-direction:column;gap:12px">${ms.map(m => { const all = ts.filter(t => t.assignee === m.id), o = all.filter(t => t.status !== 'done'); return `<div style="display:flex;align-items:center;gap:10px">${av(m.id, 26)}<span class="small" style="width:110px">${esc(m.name)}</span><div style="flex:1">${meter(all.length ? o.length / Math.max(6, all.length) * 100 : 0, o.length > 3 ? 'var(--bad)' : DEPTS.Data.c)}</div><span class="xs muted tnum" style="width:44px;text-align:right">${o.length}/${all.length}</span></div>`; }).join('')}</div>
    <div class="ch">Workload by status</div><div class="cb"><div style="display:flex;height:14px;border-radius:99px;overflow:hidden">${[['backlog', '#94A3B8'], ['ready', '#0EA5A4'], ['doing', '#3B82F6'], ['blocked', '#DC2626'], ['review', '#8B5CF6'], ['done', '#10B981']].map(([k, c]) => `<i title="${k}" style="flex:${st(k) || 0};background:${c}"></i>`).join('')}</div><div class="xs muted" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px">${BOARDS.Data.map(([k, l, c]) => `<span style="display:flex;gap:5px;align-items:center"><i style="width:9px;height:9px;border-radius:2px;background:${c}"></i>${l} ${st(k)}</span>`).join('')}</div></div></section>
   <div class="grid"><section class="card"><div class="ch">Requests by department</div><div class="cb">${bars(Object.entries(src).map(([k, v]) => [k, v, DEPTS[k]?.c]), { h: 130 })}</div></section>
    <section class="card"><div class="ch">Due this week</div><div class="tw"><table><tbody>${ts.filter(t => t.status !== 'done' && daysFrom(t.due) <= 6).map(t => `<tr class="click" data-task="${t.id}"><td class="small"><b>${esc(t.title)}</b></td><td>${av(t.assignee, 22)}</td><td class="small" style="color:${dueTone(t.due) ? TONE[dueTone(t.due)] : 'inherit'}">${dueTxt(t.due)}</td></tr>`).join('')}</tbody></table></div></section></div></div>`;
} });

// ===== JIRA style: sprints, backlog and story points =====
const SPST = { draft: ['Draft', 'gray'], pending: ['Waiting for approval', 'amber'], approved: ['Approved · ready to start', 'teal'], active: ['Active', 'blue'], completed: ['Completed', 'green'] };
const curSprint = d => { const all = sprintsOf(d), sel = SP(UI.sprintSel); return (sel && sprintDept(sel) === d ? sel : null) || activeSprint(d) || all.filter(s => s.status !== 'completed')[0] || all[all.length - 1] || null; };
const dirName = d => nm(directorOf(d)) || 'the director';
function sprintHead(sp) {
  const [dp, tp] = sprintPts(sp.id), d = sprintDept(sp);
  const scope = S.requests.find(r => r.type === 'it-sprint' && r.status === 'pending' && r.fields.kind === 'scope' && r.fields.sprintId == sp.id);
  const plan = S.requests.find(r => r.type === 'it-sprint' && r.status === 'pending' && r.fields.kind === 'plan' && r.fields.sprintId == sp.id);
  return `<div class="row"><section class="card grow" style="padding:14px 16px;display:flex;align-items:center;gap:20px;flex-wrap:wrap"><div><div class="xs muted">Sprint goal</div><b>${esc(sp.goal)}</b></div><div><div class="xs muted">Status</div>${pill(SPST[sp.status][0], SPST[sp.status][1], 1)}</div>${sp.by ? `<div><div class="xs muted">Approved by</div><span style="display:flex;gap:6px;align-items:center">${av(sp.by, 20)}<b class="small">${esc(nm(sp.by))}</b></span></div>` : ''}<div style="flex:1;min-width:150px"><div class="xs muted" style="display:flex">Progress<b style="margin-left:auto;color:var(--ink)" class="tnum">${dp} / ${tp} pts</b></div>${meter(dp / Math.max(tp, 1) * 100, 'var(--info)')}</div><div><div class="xs muted">${sp.status === 'active' ? 'Days left' : 'Dates'}</div><b style="font-size:${sp.status === 'active' ? 18 : 13}px">${sp.status === 'active' ? Math.max(0, daysFrom(sp.end)) : fmtD(sp.start) + ' – ' + fmtD(sp.end)}</b></div></section>
   ${sp.status === 'active' ? `<section class="card" style="padding:12px 16px;display:flex;align-items:center;gap:12px;flex:0 1 380px;${scope ? 'border-color:color-mix(in srgb,var(--warn) 50%,var(--line))' : ''}">${ic('GitPullRequestArrow', 20)}<div style="flex:1;min-width:0">${scope ? `<b class="small">Scope change waiting for approval</b><div class="xs muted">${esc(scope.title)} · ${esc(nm(curStep(scope).approver))}</div>` : `<b class="small">Adding work mid-sprint needs approval</b><div class="xs muted">${esc(dirName(d))} approves scope changes.</div>`}</div>${scope ? `<button class="btn btn-sm btn-ghost" data-req="${scope.id}">Open</button>` : `<button class="btn btn-sm btn-ghost" id="scopebtn">Request change</button>`}</section>` : plan ? `<section class="card" style="padding:12px 16px;display:flex;align-items:center;gap:12px;flex:0 1 380px">${ic('Send', 18)}<div style="flex:1"><b class="small">Plan sent to ${esc(nm(curStep(plan).approver))}</b><div class="xs muted">${ago(plan.created)}</div></div><button class="btn btn-sm btn-ghost" data-req="${plan.id}">Open</button></section>` : ''}</div>`;
}
function sprintActions(sp, lead) {
  if (!lead) return '';
  if (sp.status === 'active') return `<button class="btn btn-ghost" id="completesp">${ic('Flag', 15)}Complete sprint</button>`;
  if (sp.status === 'approved') return `<button class="btn btn-teal" id="startsp" ${activeSprint(sprintDept(sp)) ? 'disabled title="Complete the active sprint first"' : ''}>${ic('Play', 15)}Start sprint</button>`;
  if (sp.status === 'draft') return `<a class="btn btn-ghost" href="#backlog">${ic('ListOrdered', 15)}Plan from backlog</a>`;
  return '';
}
function sprintModal(d = curWs()) {
  const all = sprintsOf(d), next = Math.max(0, ...all.map(s => +((s.name.match(/\d+/) || [0])[0]))) + 1, last = all.slice().sort((a, b) => b.id - a.id)[0];
  const st = last ? iso(new Date(last.end + 'T00:00:00').getTime() + DAY) : dd(1);
  modal(`<h2>Create sprint</h2><p class="small muted">New sprints start as drafts. Plan the work from the backlog, then send the plan to ${esc(dirName(d))} for approval.</p>
   <form id="nsf" class="form">${field('ns_n', 'Name', 'text', { value: 'Sprint ' + next, req: 1 })}${field('ns_len', 'Length', 'select', { options: [['14', '2 weeks'], ['7', '1 week'], ['21', '3 weeks']], value: '14' })}${field('ns_s', 'Start date', 'date', { value: st, req: 1 })}${field('ns_e', 'End date', 'date', { value: iso(new Date(st + 'T00:00:00').getTime() + 13 * DAY), req: 1 })}${field('ns_g', 'Sprint goal', 'text', { full: 1, req: 1, ph: 'What this sprint must deliver' })}
   <div class="bar full"><span class="r"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent">Create sprint</button></span></div></form>`, m => {
    const len = m.querySelector('#ns_len'), s0 = m.querySelector('#ns_s'), e0 = m.querySelector('#ns_e');
    const upd = () => { e0.value = iso(new Date(s0.value + 'T00:00:00').getTime() + (+len.value - 1) * DAY); }; len.onchange = upd; s0.onchange = upd;
    m.querySelector('#nsf').addEventListener('submit', e => { e.preventDefault(); const f = formData(e.target); const id = Math.max(0, ...S.sprints.map(s => s.id)) + 1; S.sprints.push({ id, dept: d, name: f.ns_n, goal: f.ns_g, start: f.ns_s, end: f.ns_e, status: 'draft', by: null }); UI.planSprint = id; log(`created <b>${esc(f.ns_n)}</b>`, d); audit(`Created ${f.ns_n} (${d})`); save(); closeModal(); go('backlog'); toast(`${f.ns_n} created. Add work, then send it for approval.`); });
  });
}
view('sprint-board', { wide: true, title: () => curSprint(curWs())?.name || 'Sprint board', crumb: () => { const sp = curSprint(curWs()); return sp ? `${curWs()} · ${fmtD(sp.start)} – ${fmtD(sp.end)}` : curWs() + ' · Jira style'; }, render() {
  const d = curWs(), sp = curSprint(d), lead = leadOf(d);
  const newBtn = lead ? `<button class="btn btn-ghost" id="newsp">${ic('Plus', 15)}Create sprint</button>` : '';
  if (!sp) return `<div class="bar">${styleSeg('jira', 'sprint-board')}<span class="r">${newBtn}</span></div><div class="card" style="padding:32px 20px">${empty('Flag', 'No sprints yet', lead ? 'Create a sprint, then plan work into it from the backlog.' : 'Your lead has not planned a sprint yet. Open work is in the Backlog.')}</div>`;
  UI.sprintSel = sp.id;
  const ts = byPerson(S.tasks.filter(t => t.dept === d && t.sprint == sp.id && !t.tech), 'sp-' + d);
  return `<div class="bar">${styleSeg('jira', 'sprint-board')}<select class="inp" style="width:auto" id="spsel" aria-label="Choose sprint">${sprintsOf(d).sort((a, b) => b.id - a.id).map(s => `<option value="${s.id}" ${s.id === sp.id ? 'selected' : ''}>${esc(s.name)} · ${SPST[s.status][0]}</option>`).join('')}</select>${personFilter(d, 'sp-' + d)}<span class="r">${sprintActions(sp, lead)}${newBtn}</span></div>${sprintHead(sp)}${boardHTML(d, ts)}`;
}, mount(root) {
  const d = curWs(); mountBoard(root, d); mountPF(root);
  const ns = root.querySelector('#newsp'); if (ns) ns.onclick = () => sprintModal(d);
  const sp = SP(UI.sprintSel); if (!sp || sprintDept(sp) !== d) return;
  const sel = root.querySelector('#spsel'); if (sel) sel.onchange = e => { UI.sprintSel = +e.target.value; rerender(); };
  const st = root.querySelector('#startsp'); if (st) st.onclick = () => { sp.status = 'active'; sp.start = dd(0); log(`started <b>${esc(sp.name)}</b>`, d); audit(`Started ${sp.name} (${d})`); save(); rerender(); toast(`${sp.name} started`); };
  const cp = root.querySelector('#completesp'); if (cp) cp.onclick = () => {
    const open = S.tasks.filter(t => t.sprint == sp.id && t.status !== 'done'), nextOpts = sprintsOf(d).filter(s => ['draft', 'approved', 'pending'].includes(s.status));
    modal(`<h2>Complete ${esc(sp.name)}?</h2><p class="small muted">${sprintPts(sp.id)[0]} of ${sprintPts(sp.id)[1]} points done. ${open.length} item${open.length === 1 ? ' is' : 's are'} not finished.</p>
     ${open.length ? field('mv', 'Move unfinished work to', 'select', { options: [['', 'Backlog']].concat(nextOpts.map(s => [s.id, s.name])), value: nextOpts[0]?.id || '' }) : ''}
     <div class="bar"><span class="r"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent" id="docomp">Complete sprint</button></span></div>`, m => m.querySelector('#docomp').onclick = () => { const to = m.querySelector('#mv')?.value || null; open.forEach(t => t.sprint = to ? +to : null); sp.hist = sprintPts(sp.id); sp.status = 'completed'; sp.end = dd(0); log(`completed <b>${esc(sp.name)}</b>`, d); audit(`Completed ${sp.name} (${d})`); UI.sprintSel = null; save(); closeModal(); rerender(); toast(`${sp.name} completed`); });
  };
  const b = root.querySelector('#scopebtn'); if (b) b.onclick = () => { const back = S.tasks.filter(t => t.dept === d && !t.sprint && !t.tech && t.status !== 'done'); modal(`<h2>Add work to ${esc(sp.name)}</h2><p class="small muted">The sprint is already approved, so this goes to ${esc(dirName(d))} first.</p><form id="scf" class="form">${field('sc_t', 'Item from backlog', 'select', { full: 1, options: back.map(t => [t.id, `${t.id} · ${t.title} (${t.points || 0} pts)`]) })}${field('sc_w', 'Why it can’t wait', 'textarea', { full: 1, req: 1 })}<div class="bar full"><span class="r"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent">Send for approval</button></span></div></form>`, m => m.querySelector('#scf').addEventListener('submit', e => { e.preventDefault(); const f = formData(e.target); const t = T(f.sc_t); if (!t) return; const r = createRequest('it-sprint', { title: `Scope change: add ${t.title} to ${sp.name} (${t.points || 0} pts)`, kind: 'scope', taskId: t.id, sprintId: sp.id, brief: f.sc_w }, S.session, { prefix: 'SPR', to: d }); save(); closeModal(); rerender(); toast(`Sent to ${nm(curStep(r)?.approver)}`); })); };
} });

view('sprints', { crumb: () => curWs() + ' · Jira style', title: 'Sprints', render() {
  const d = curWs(), lead = leadOf(d);
  return `<div class="bar">${styleSeg('jira', 'sprints')}<span class="r">${lead ? `<button class="btn btn-accent" id="newsp">${ic('Plus', 15)}Create sprint</button>` : ''}</span></div>
   <section class="card"><div class="tw"><table><thead><tr><th>Sprint</th><th>Goal</th><th>Dates</th><th>Status</th><th style="min-width:150px">Points done</th><th>Approved by</th><th></th></tr></thead><tbody>
    ${sprintsOf(d).sort((a, b) => b.id - a.id).map(s => { const [dp, tp] = s.status === 'completed' && s.hist ? s.hist : sprintPts(s.id); return `<tr><td><b>${esc(s.name)}</b></td><td class="small">${esc(s.goal)}</td><td class="small" style="white-space:nowrap">${fmtD(s.start)} – ${fmtD(s.end)}</td><td>${pill(SPST[s.status][0], SPST[s.status][1], 1)}</td><td><div style="display:flex;align-items:center;gap:8px"><div style="flex:1">${meter(dp / Math.max(tp, 1) * 100, s.status === 'completed' ? 'var(--ok)' : 'var(--info)')}</div><span class="xs muted tnum">${dp}/${tp}</span></div></td><td>${s.by ? who(s.by, '', 22) : '<span class="xs muted">—</span>'}</td><td style="white-space:nowrap"><button class="btn btn-sm btn-ghost" data-open="${s.id}">Board</button>${['draft', 'pending', 'approved'].includes(s.status) ? ` <button class="btn btn-sm btn-ghost" data-plan="${s.id}">Plan</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="7">${empty('Flag', 'No sprints yet')}</td></tr>`}
   </tbody></table></div></section>
   <div class="soft small" style="padding:12px 14px;display:flex;gap:10px;align-items:flex-start">${ic('Info', 16)}<span>How sprints work: create a draft, plan work from the backlog, send the plan to ${esc(dirName(d))} for approval, and start it when the current sprint is completed. Adding work to an active sprint needs approval again.</span></div>`;
}, mount(root) {
  const d = curWs();
  const ns = root.querySelector('#newsp'); if (ns) ns.onclick = () => sprintModal(d);
  root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { UI.sprintSel = +b.dataset.open; go('sprint-board'); });
  root.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => { UI.planSprint = +b.dataset.plan; go('backlog'); });
} });

view('backlog', { crumb: () => curWs() + ' · Jira style', title: 'Backlog & sprint planning', render() {
  const d = curWs(), planned = sprintsOf(d).filter(s => ['draft', 'pending', 'approved'].includes(s.status));
  const sp = SP(UI.planSprint) && planned.includes(SP(UI.planSprint)) ? SP(UI.planSprint) : planned[0]; if (sp) UI.planSprint = sp.id;
  const lead = leadOf(d), locked = !sp || sp.status !== 'draft';
  const back = S.tasks.filter(t => t.dept === d && !t.sprint && !t.tech && t.status !== 'done');
  const groups = [['From other departments', 'Inbox', back.filter(t => t.requestId)]].concat(d === 'IT' ? [['Bugs', 'Bug', back.filter(t => !t.requestId && t.type === 'bug')], ['Tech improvements', 'Wrench', back.filter(t => !t.requestId && t.type !== 'bug')]] : [['Team work', 'ListTodo', back.filter(t => !t.requestId)]]);
  const items = sp ? S.tasks.filter(t => t.sprint == sp.id) : [];
  const devs = d === 'IT' ? teamOf('IT').filter(m => !['NS', 'OL', 'RL'].includes(m.id)) : teamOf(d);
  const pts = items.reduce((a, t) => a + (t.points || 0), 0), cap = d === 'IT' ? 56 : Math.max(10, devs.length * 8);
  const pr = sp && S.requests.find(r => r.type === 'it-sprint' && r.fields.kind === 'plan' && r.fields.sprintId == sp.id && r.status !== 'rejected');
  return `<div class="bar">${styleSeg('jira', 'backlog')}<span class="small muted">${back.length} items · ${back.reduce((a, t) => a + (t.points || 0), 0)} pts in the backlog</span><span class="r">${lead ? `<button class="btn btn-ghost" id="newsp">${ic('Plus', 15)}Create sprint</button>` : ''}</span></div>
   <div class="split"><section class="card"><div class="cb" style="padding-top:12px">${groups.map(([g, i, list]) => `<div class="sec" style="display:flex;gap:8px;align-items:center;margin:12px 0 8px">${ic(i, 14)}${g} <span class="cnt" style="background:var(--sunken)">${list.length}</span></div>${list.map(t => `<div class="soft" style="display:flex;align-items:center;gap:10px;padding:9px 11px;margin-bottom:6px;flex-wrap:wrap">${t.type === 'bug' ? `<span style="color:var(--bad)">${ic('Bug', 15)}</span>` : `<span style="color:var(--ok)">${ic('Bookmark', 15)}</span>`}<span class="xs muted" style="width:56px">${esc(t.id)}</span><button class="link small" style="flex:1;text-align:left;color:var(--ink);min-width:140px" data-task="${t.id}">${esc(t.title)}</button>${t.requestId && R(t.requestId) ? dpill(R(t.requestId).fromDept) : ''}${pill(t.prio, ['High', 'Urgent'].includes(t.prio) ? 'red' : 'gray')}<span class="pill">${t.points || 0} pts</span>${sp && lead ? `<button class="btn btn-sm btn-ghost" data-addto="${t.id}" ${locked ? 'disabled' : ''}>Add to ${esc(sp.name)}</button>` : ''}</div>`).join('') || '<div class="xs muted">Nothing here.</div>'}`).join('')}</div></section>
   <section class="card" style="padding:16px;display:flex;flex-direction:column;gap:14px">${sp ? `<div class="bar"><select class="inp" style="width:auto;font-weight:700" id="plansel" aria-label="Sprint to plan">${planned.map(s => `<option value="${s.id}" ${s.id === sp.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><span class="r">${pill(SPST[sp.status][0], SPST[sp.status][1], 1)}</span></div><div class="xs muted">${esc(sp.goal)} · ${fmtD(sp.start)} – ${fmtD(sp.end)}</div>
    <div class="soft" style="padding:12px"><div style="display:flex;align-items:baseline;gap:8px"><b style="font-size:22px" class="tnum">${pts}</b><span class="muted">/ ${cap} pts capacity</span></div><div style="margin-top:8px">${meter(pts / cap * 100, pts > cap ? 'var(--bad)' : 'var(--info)')}</div></div>
    <div><div class="sec" style="margin-bottom:8px">In this sprint</div>${items.map(t => `<div class="small" style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--line2);align-items:center"><span class="muted xs" style="width:52px">${esc(t.id)}</span><span style="flex:1">${esc(t.title)}</span>${av(t.assignee, 20)}<b>${t.points || 0}</b>${!locked && lead ? `<button class="link xs" data-rm="${t.id}" style="color:var(--bad)">Remove</button>` : ''}</div>`).join('') || '<span class="xs muted">Add work from the backlog.</span>'}</div>
    <div><div class="sec" style="margin-bottom:8px">Capacity by person</div>${devs.map(m => { const p = items.filter(t => t.assignee === m.id).reduce((a, t) => a + (t.points || 0), 0); return `<div style="display:flex;align-items:center;gap:10px;padding:4px 0">${av(m.id, 22)}<span class="small" style="width:110px">${esc(m.name)}</span><div style="flex:1">${meter(p / 10 * 100, p > 10 ? 'var(--bad)' : 'var(--info)')}</div><span class="xs muted tnum">${p}/10</span></div>`; }).join('')}</div>
    ${pr ? `<div class="soft small" style="padding:10px 12px">${ic(pr.status === 'pending' ? 'Send' : 'CircleCheck', 14)} ${pr.status === 'pending' ? 'Waiting for' : 'Approved by'} ${esc(nm(pr.steps[0].approver))}. <button class="link" data-req="${pr.id}">View</button></div>` : lead ? `<button class="btn btn-accent" id="sendplan" ${items.length ? '' : 'disabled'}>${ic('Send', 15)}Send ${esc(sp.name)} plan to ${esc(dirName(d))}</button>` : ''}` : empty('Flag', 'No sprint being planned', lead ? 'Create a sprint to start planning.' : '')}</section></div>`;
}, mount(root) {
  const d = curWs(), sp = SP(UI.planSprint);
  const ns = root.querySelector('#newsp'); if (ns) ns.onclick = () => sprintModal(d);
  const ps = root.querySelector('#plansel'); if (ps) ps.onchange = () => { UI.planSprint = +ps.value; rerender(); };
  root.querySelectorAll('[data-addto]').forEach(b => b.onclick = () => { T(b.dataset.addto).sprint = sp.id; save(); rerender(); });
  root.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { T(b.dataset.rm).sprint = null; save(); rerender(); });
  const s = root.querySelector('#sendplan'); if (s) s.onclick = () => { const items = S.tasks.filter(t => t.sprint == sp.id), pts = items.reduce((a, t) => a + (t.points || 0), 0); const r = createRequest('it-sprint', { title: `${sp.name} plan (${d}) · ${items.length} items, ${pts} pts`, kind: 'plan', sprintId: sp.id, brief: sp.goal + '\n\n' + items.map(t => `${t.id} ${t.title} (${t.points || 0} pts)`).join('\n') }, S.session, { prefix: 'SPR', to: d }); if (r.status === 'pending') sp.status = 'pending'; save(); rerender(); toast(`Plan sent to ${nm(curStep(r)?.approver) || 'the director'}`); };
} });

const WF_TYPES = { start: ['Play', '#10B981', 'Start'], task: ['SquareCheck', '#3B82F6', 'Task'], decision: ['GitFork', '#F59E0B', 'Decision'], approval: ['ShieldCheck', '#8B5CF6', 'Approval'], notify: ['BellRing', '#EC4899', 'Notify'], end: ['Flag', '#10B981', 'End'] };
function flowSVG(steps, sel) {
  const W = 360, H = 70, gap = 34, total = steps.length * (H + gap);
  let s = `<svg viewBox="0 0 ${W + 160} ${total + 10}" width="100%" style="max-width:520px;display:block;margin:0 auto" role="img" aria-label="Workflow diagram"><defs><marker id="ah" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="var(--mute2)"/></marker></defs>`;
  steps.forEach(([type, label, whoS, limit], i) => {
    const y = 5 + i * (H + gap), x = 80, [icn, c] = WF_TYPES[type];
    if (i) s += `<line x1="${x + W / 2}" y1="${y - gap + 2}" x2="${x + W / 2}" y2="${y - 4}" stroke="var(--mute2)" stroke-width="2" marker-end="url(#ah)"/>`;
    if (type === 'decision' && steps[i + 1]) s += `<path d="M${x + W} ${y + H / 2} H${x + W + 40}" fill="none" stroke="var(--bad)" stroke-width="1.8" stroke-dasharray="5 4" marker-end="url(#ah)"/><text x="${x + W + 46}" y="${y + H / 2 - 4}" font-size="11.5" fill="var(--bad)" font-weight="700">No:</text><text x="${x + W + 46}" y="${y + H / 2 + 11}" font-size="11" fill="var(--bad)">${i < 3 ? 'close' : 'back a step'}</text><text x="${x + W / 2 + 8}" y="${y + H + 20}" font-size="11" fill="var(--ok)" font-weight="700">Yes</text>`;
    s += `<g class="flow-node" data-node="${i}"><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="${type === 'start' || type === 'end' ? 35 : 12}" fill="var(--surface)" stroke="${i === sel ? 'var(--accent)' : c}" stroke-width="${i === sel ? 3 : 2}"/><rect x="${x + 14}" y="${y + 18}" width="34" height="34" rx="9" fill="${c}" opacity=".16"/><foreignObject x="${x + 22}" y="${y + 26}" width="18" height="18"><div style="color:${c}">${ic(icn, 18)}</div></foreignObject><text x="${x + 62}" y="${y + 31}" font-size="14" font-weight="700" fill="var(--ink)">${esc(label)}</text><text x="${x + 62}" y="${y + 50}" font-size="11.5" fill="var(--mute)">${esc(whoS)}${limit ? ' · ' + esc(limit) : ''}</text></g>`;
  });
  return s + '</svg>';
}
view('it-workflow', { dept: 'IT', title: 'Workflow builder', crumb: 'IT · QA and technicians design their own flow', render() {
  const wf = S.workflows.find(w => w.id === UI.wf) || S.workflows[0]; UI.wf = wf.id;
  const sel = Math.min(UI.wfSel ?? 0, wf.steps.length - 1), st = wf.steps[sel];
  return `<div class="bar">${subSeg('IT', 'it-workflow')}<div class="tabs" style="border:0">${S.workflows.map(w => `<button class="tab ${w.id === wf.id ? 'on' : ''}" data-wf="${w.id}">${esc(w.name)}</button>`).join('')}<button class="tab" id="newwf">${ic('Plus', 14)}</button></div><span class="r">${wf.pub ? pill('Published ' + ago(wf.pub), 'green', 1) : pill('Draft', 'gray', 1)}<button class="btn btn-accent" id="pubwf">${ic('Upload', 15)}Publish</button></span></div>
   <div class="split3"><section class="card" style="padding:18px;background-image:radial-gradient(var(--line) 1.2px,transparent 1.2px);background-size:20px 20px">${flowSVG(wf.steps, sel)}</section>
    <div class="grid"><section class="card" style="padding:16px;display:flex;flex-direction:column;gap:12px"><b>Step ${sel + 1}: ${esc(st[1])}</b>
     <form id="wfs" class="form">${field('w_type', 'Step type', 'select', { options: Object.entries(WF_TYPES).map(([k, v]) => [k, v[2]]), value: st[0] })}${field('w_label', 'Name', 'text', { value: st[1] })}${field('w_who', 'Who does it', 'text', { value: st[2] })}${field('w_lim', 'Time limit', 'select', { options: ['', '4 hours', '1 day', '2 days', '3 days'], value: st[3] })}
      <div class="bar full"><button type="button" class="btn btn-ghost btn-sm" id="w_up">${ic('ArrowUp', 14)}Up</button><button type="button" class="btn btn-ghost btn-sm" id="w_down">${ic('ArrowDown', 14)}Down</button><button type="button" class="btn btn-no btn-sm" id="w_del">Remove</button><span class="r"><button class="btn btn-primary btn-sm">Save step</button></span></div></form></section>
     <section class="card" style="padding:16px"><div class="sec" style="margin-bottom:10px">Add a step after step ${sel + 1}</div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">${Object.entries(WF_TYPES).filter(([k]) => k !== 'start').map(([k, [i, c, l]]) => `<button class="soft" data-addstep="${k}" style="display:flex;align-items:center;gap:8px;padding:9px 10px;font-weight:600;font-size:12.5px"><span style="color:${c}">${ic(i, 16)}</span>${l}</button>`).join('')}</div><div class="xs muted" style="margin-top:10px">Click a box in the diagram to edit it. New tickets follow the published version.</div></section></div></div>`;
}, mount(root) {
  const wf = S.workflows.find(w => w.id === UI.wf), sel = Math.min(UI.wfSel ?? 0, wf.steps.length - 1);
  const done = msg => { save(); rerender(); if (msg) toast(msg); };
  root.querySelectorAll('[data-wf]').forEach(b => b.onclick = () => { UI.wf = b.dataset.wf; UI.wfSel = 0; rerender(); });
  root.querySelectorAll('[data-node]').forEach(g => g.addEventListener('click', () => { UI.wfSel = +g.dataset.node; rerender(); }));
  root.querySelector('#wfs').addEventListener('submit', e => { e.preventDefault(); const f = formData(e.target); wf.steps[sel] = [f.w_type, f.w_label, f.w_who, f.w_lim]; wf.pub = null; done('Step saved'); });
  root.querySelector('#w_up').onclick = () => { if (sel > 0) { [wf.steps[sel - 1], wf.steps[sel]] = [wf.steps[sel], wf.steps[sel - 1]]; UI.wfSel = sel - 1; wf.pub = null; done(); } };
  root.querySelector('#w_down').onclick = () => { if (sel < wf.steps.length - 1) { [wf.steps[sel + 1], wf.steps[sel]] = [wf.steps[sel], wf.steps[sel + 1]]; UI.wfSel = sel + 1; wf.pub = null; done(); } };
  root.querySelector('#w_del').onclick = () => { if (wf.steps.length > 2) { wf.steps.splice(sel, 1); UI.wfSel = Math.max(0, sel - 1); wf.pub = null; done('Step removed'); } };
  root.querySelectorAll('[data-addstep]').forEach(b => b.onclick = () => { const k = b.dataset.addstep; wf.steps.splice(sel + 1, 0, [k, 'New ' + WF_TYPES[k][2].toLowerCase(), 'Choose who', '1 day']); UI.wfSel = sel + 1; wf.pub = null; done(); });
  root.querySelector('#pubwf').onclick = () => { wf.pub = Date.now(); audit(`Published workflow “${wf.name}”`); done('Published. New tickets follow this flow.'); };
  root.querySelector('#newwf').onclick = () => { const id = uid('wf'); S.workflows.push({ id, name: 'New workflow', steps: [['start', 'Request received', 'Requester', ''], ['end', 'Done', 'Team', '']] }); UI.wf = id; UI.wfSel = 0; done(); };
} });

view('it-tech', { dept: 'IT', title: 'Technician queue', render() {
  const ts = S.tasks.filter(t => t.dept === 'IT' && t.tech);
  const joiners = S.joiners.filter(j => daysFrom(j.start) >= -3);
  return `<div class="bar">${subSeg('IT', 'it-tech')}<span class="r"><a class="btn btn-ghost" href="#it-workflow">${ic('Workflow', 15)}Technician workflow</a></span></div>
   <div class="split"><section class="card"><div class="ch">Open IT help requests</div><div class="tw"><table><thead><tr><th>Request</th><th>From</th><th>Needed by</th><th>Tech</th><th>Status</th></tr></thead><tbody>
    ${ts.map(t => { const r = t.requestId && R(t.requestId); return `<tr class="click" data-task="${t.id}"><td><b class="small">${esc(t.title)}</b>${r ? `<div class="xs muted">${esc(r.id)} · ${esc(nm(r.from))}</div>` : ''}</td><td>${r ? dpill(r.fromDept) : dpill('IT')}</td><td class="small" style="color:${dueTone(t.due) ? TONE[dueTone(t.due)] : 'inherit'}">${dueTxt(t.due)}</td><td>${t.assignee ? av(t.assignee, 24) : `<button class="btn btn-sm btn-soft no-open" data-take="${t.id}">Take</button>`}</td><td>${pill((BOARDS.IT.find(c => c[0] === t.status) || [, t.status])[1], t.status === 'done' ? 'green' : 'blue', 1)}</td></tr>`; }).join('') || `<tr><td colspan="5">${empty('Laptop', 'No open help requests')}</td></tr>`}
   </tbody></table></div></section>
   <div class="grid">${joiners.map(j => `<section class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px"><div style="display:flex;gap:8px;align-items:center">${dpill('HR')}<span class="xs muted">New joiner setup · auto-created from HR onboarding</span></div><b style="font-size:15px">${esc(j.name)} · ${esc(j.title)}</b><div class="soft small" style="padding:9px 11px">${ic('Link', 13)} Starts <b>${fmtD(j.start)}</b> · ${esc(j.dept)} · reports to ${esc(nm(j.to))}</div>
     <div style="display:flex;flex-direction:column;gap:8px">${j.check.IT.map((c, i) => chk(c[0], c[1], `data-jit="${j.id}:${i}"`)).join('')}</div></section>`).join('')}
    <section class="card" style="padding:16px"><div class="sec" style="margin-bottom:10px">Equipment stock</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${[['Laptop', 'Laptops', 4, 'var(--ok)'], ['Monitor', 'Monitors', 2, 'var(--warn)'], ['Wrench', 'In repair', 2, 'var(--bad)']].map(([i, l, n, c]) => `<div class="soft" style="padding:12px"><span class="kpi-ic" style="--c:${c}">${ic(i, 16)}</span><div style="font-size:22px;font-weight:800;margin-top:8px">${n}</div><div class="xs muted">${l}</div></div>`).join('')}</div></section></div></div>`;
}, mount(root) {
  root.querySelectorAll('[data-take]').forEach(b => b.onclick = e => { e.stopPropagation(); const t = T(b.dataset.take); t.assignee = S.session; t.status = 'doing'; log(`took <b>${esc(t.title)}</b>`, 'IT'); save(); rerender(); toast('You took this request'); });
  root.querySelectorAll('[data-jit]').forEach(b => b.onclick = () => { const [j, i] = b.dataset.jit.split(':'); const c = S.joiners.find(x => x.id === j).check.IT[+i]; c[0] = c[0] ? 0 : 1; save(); rerender(); });
} });

view('it-summary', { dept: 'IT', title: 'IT summary', render() {
  const bugs = S.tasks.filter(t => t.dept === 'IT' && t.type === 'bug' && t.status !== 'done');
  const sev = p => bugs.filter(t => t.prio === p).length;
  return `<div class="bar">${subSeg('IT', 'it-summary')}</div>
   <div class="kpis">${kpi('Velocity (avg)', '48 pts', '▲ 5 vs last quarter', 'green', 'Gauge', 'var(--info)')}${kpi('Sprint completion', '87%', 'Last 3 sprints', 'green', 'Target', 'var(--ok)')}${kpi('Open bugs', bugs.length, `${sev('High')} high severity`, bugs.length ? 'red' : 'green', 'Bug', 'var(--bad)')}${kpi('Avg. cycle time', '3.2 days', '▼ 0.6 days', 'green', 'Timer', 'var(--violet)')}</div>
   <div class="split3"><section class="card"><div class="ch">${esc((activeSprint('IT') || sprintsOf('IT').slice(-1)[0]).name)} burndown <span class="sub">points left vs ideal</span></div><div class="cb">${lines([{ d: [55, 52, 50, 47, 44, 44, 40, 36, 34], c: 'var(--info)', fill: 1 }, { d: [55, 49, 43, 37, 31, 25, 18, 12, 6], c: 'var(--mute2)', dash: 1 }], ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9'], { h: 200, max: 60 })}</div></section>
    <div class="grid"><section class="card"><div class="ch">Velocity · last 6 sprints</div><div class="cb">${bars([['S19', 42], ['S20', 45], ['S21', 51]].concat(sprintsOf('IT').filter(x => x.status !== 'draft').map(x => [x.name.replace('Sprint ', 'S'), (x.status === 'completed' && x.hist ? x.hist : sprintPts(x.id))[0]])), { color: 'var(--info)', h: 130 })}</div></section>
    <section class="card"><div class="ch">Open bugs by severity</div><div class="cb" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${donut([['High', sev('High'), 'var(--bad)'], ['Medium', sev('Medium'), 'var(--warn)'], ['Low', sev('Low'), 'var(--mute2)']], bugs.length, 'open', 120)}${legend([['High', 'var(--bad)', sev('High')], ['Medium', 'var(--warn)', sev('Medium')], ['Low', 'var(--mute2)', sev('Low')]])}</div></section></div></div>`;
} });

// ===== MARKETING =====
const vendorOf = n => VENDORS.find(v => v[0] === n);
const vlogo = (v, s = 36) => `<span style="width:${s}px;height:${s}px;border-radius:${s / 4}px;background:linear-gradient(135deg,${v[2]},color-mix(in srgb,${v[2]} 60%,#fff));color:#fff;display:grid;place-items:center;font-weight:800;font-size:${Math.round(s * .36)}px;flex-shrink:0">${v[1]}</span>`;
const contractEnd = v => v[6].startsWith('+') ? dd(+v[6].slice(1)) : v[6];
view('mkt-tasks', { dept: 'Marketing', title: 'Vendor tasks', render() {
  const vn = UI.vendor || VENDORS[0][0], v = vendorOf(vn);
  const ts = S.tasks.filter(t => t.dept === 'Marketing' && t.vendor === vn);
  const reqs = S.requests.filter(r => r.fromDept === 'Marketing' && (r.fields.vendor === vn || (r.fields.payee || '').startsWith(vn.split(' ')[0])));
  return `<div class="bar">${subSeg('Marketing', 'mkt-tasks')}</div>
   <div class="split" style="grid-template-columns:minmax(0,.55fr) minmax(0,2fr)"><section class="card" style="padding:8px">${VENDORS.map(x => { const n = S.tasks.filter(t => t.vendor === x[0] && t.status !== 'done').length; return `<button class="btn" style="width:100%;justify-content:flex-start;border:0;background:${x[0] === vn ? 'var(--sunken)' : 'none'};padding:8px" data-vn="${esc(x[0])}">${vlogo(x, 30)}<span style="flex:1;text-align:left;min-width:0"><b class="small">${esc(x[0])}</b><br><span class="xs muted" style="font-weight:400">${esc(x[3])}</span></span><span class="cnt" style="background:var(--sunken)">${n}</span></button>`; }).join('')}</section>
   <div class="grid"><section class="card" style="padding:16px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">${vlogo(v, 52)}<div style="min-width:180px"><b style="font-size:18px">${esc(v[0])}</b><div class="small muted">${esc(v[4])} · owner ${esc(nm(v[5]))}</div></div><div class="row" style="gap:20px">${[['Contract ends', fmtD(contractEnd(v))], ['Open tasks', ts.filter(t => t.status !== 'done').length], ['Linked requests', reqs.length]].map(([l, x]) => `<div><div class="xs muted">${l}</div><b>${x}</b></div>`).join('')}</div><span class="r" style="margin-left:auto;display:flex;gap:8px"><a class="btn btn-ghost" href="#raise">${ic('Send', 15)}Raise request</a>${isLead() ? `<button class="btn btn-primary" id="asg">${ic('Plus', 15)}Assign task</button>` : ''}</span></section>
    <section class="card"><div class="ch">Tasks</div><div class="tw"><table><thead><tr><th>Task</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody>${ts.map(t => `<tr class="click" data-task="${t.id}"><td><b class="small">${esc(t.title)}</b></td><td>${who(t.assignee, '', 24)}</td><td class="small" style="color:${dueTone(t.due) ? TONE[dueTone(t.due)] : 'inherit'}">${dueTxt(t.due)}</td><td>${pill((BOARDS.Marketing.find(c => c[0] === t.status) || [, t.status])[1], t.status === 'done' ? 'green' : t.status === 'waiting' ? 'amber' : 'blue', 1)}</td></tr>`).join('') || `<tr><td colspan="4" class="small muted">No tasks for this vendor yet.</td></tr>`}</tbody></table></div></section>
    <section class="card"><div class="ch">Requests to other departments</div><div class="tw"><table><tbody>${reqs.map(r => `<tr class="click" data-req="${r.id}"><td><b class="small">${esc(r.title)}</b><div class="xs muted">${esc(r.id)} · ${esc(nm(r.from))}</div></td><td>${dpill(r.toDept)}</td><td>${pill(...reqStatus(r), 1)}</td></tr>`).join('') || `<tr><td class="small muted">No linked requests. Use Raise Request for designs, data or payments.</td></tr>`}</tbody></table></div></section></div></div>`;
}, mount(root) { root.querySelectorAll('[data-vn]').forEach(b => b.onclick = () => { UI.vendor = b.dataset.vn; rerender(); }); const a = root.querySelector('#asg'); if (a) a.onclick = () => newTaskModal('Marketing', { vendor: UI.vendor || VENDORS[0][0] }); } });

view('mkt-vendors', { dept: 'Marketing', title: 'Vendors', render() {
  const soon = VENDORS.filter(v => daysFrom(contractEnd(v)) <= 60);
  return `<div class="bar">${subSeg('Marketing', 'mkt-vendors')}</div>
   ${soon.length ? `<section class="card" style="padding:12px 16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-color:color-mix(in srgb,var(--warn) 45%,var(--line))">${ic('CalendarClock', 20)}<div style="flex:1;min-width:200px"><b>${soon.length} contract${soon.length > 1 ? 's' : ''} end within 60 days</b><div class="small muted">${soon.map(v => `${esc(v[0])} (${fmtD(contractEnd(v))})`).join(' · ')}</div></div><button class="btn btn-ghost" id="renew">Create renewal tasks</button></section>` : ''}
   <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${VENDORS.map(v => { const n = S.tasks.filter(t => t.vendor === v[0] && t.status !== 'done').length, end = contractEnd(v), s = daysFrom(end) <= 60; return `<section class="card" style="padding:16px;display:flex;flex-direction:column;gap:12px"><div style="display:flex;align-items:center;gap:12px">${vlogo(v, 42)}<div style="flex:1;min-width:0"><b>${esc(v[0])}</b><div class="xs muted">${esc(v[3])} · ${esc(v[4])}</div></div>${s ? pill('Renew soon', 'amber', 1) : pill('Active', 'green', 1)}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="soft" style="padding:8px 10px"><div class="xs muted">Open tasks</div><b>${n}</b></div><div class="soft" style="padding:8px 10px"><div class="xs muted">Contract ends</div><b>${fmtD(end)}</b></div></div><div style="display:flex;align-items:center;gap:8px">${av(v[5], 22)}<span class="xs muted">Owner · ${esc(nm(v[5]))}</span><button class="btn btn-sm btn-ghost" style="margin-left:auto" data-vn="${esc(v[0])}">Open</button></div></section>`; }).join('')}</div>`;
}, mount(root) { root.querySelectorAll('[data-vn]').forEach(b => b.onclick = () => { UI.vendor = b.dataset.vn; go('mkt-tasks'); }); const r = root.querySelector('#renew'); if (r) r.onclick = () => { VENDORS.filter(v => daysFrom(contractEnd(v)) <= 60).forEach(v => newTask({ dept: 'Marketing', title: 'Renewal talks', vendor: v[0], assignee: v[5], by: S.session, due: dd(14) })); save(); toast('Renewal tasks created'); }; } });

view('mkt-calendar', { dept: 'Marketing', title: 'Campaign calendar', render() {
  const base = new Date(today0()); base.setDate(1); const mo = base.getMonth(), first = (base.getDay() + 6) % 7, dim = new Date(base.getFullYear(), mo + 1, 0).getDate();
  const evs = {}; const add = (d, h) => { if (!d) return; const x = new Date(d + 'T00:00:00'); if (x.getMonth() !== mo) return; (evs[x.getDate()] = evs[x.getDate()] || []).push(h); };
  S.tasks.filter(t => t.dept === 'Marketing' && t.due).forEach(t => add(t.due, `<div class="ev" data-task="${t.id}" style="background:${vendorOf(t.vendor)?.[2] || 'var(--mute)'};cursor:pointer" title="${esc(t.title)}">${esc(t.title)}</div>`));
  S.requests.filter(r => r.fromDept === 'Marketing' && r.fields.needed).forEach(r => add(r.fields.needed, `<div class="ev" data-req="${r.id}" style="background:${DEPTS[r.toDept].c};cursor:pointer;opacity:.85">${esc(r.toDept)}: ${esc(r.title)}</div>`));
  const cells = []; for (let i = 0; i < first; i++) cells.push('<div style="background:var(--surface2)"></div>');
  for (let d = 1; d <= dim; d++) { const isT = d === today0().getDate(); cells.push(`<div><b style="${isT ? 'color:var(--accent)' : ''}">${d}</b>${(evs[d] || []).slice(0, 3).join('')}${(evs[d] || []).length > 3 ? `<span class="xs muted">+${evs[d].length - 3} more</span>` : ''}</div>`); }
  return `<div class="bar">${subSeg('Marketing', 'mkt-calendar')}<b style="font-size:16px">${MON[mo]} ${base.getFullYear()}</b><span class="r xs muted">Vendor tasks are coloured by vendor; requests by department.</span></div>
   <section class="card" style="padding:12px"><div class="tw"><div style="min-width:700px"><div style="display:grid;grid-template-columns:repeat(7,1fr);padding-bottom:6px">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="sec" style="text-align:center">${d}</div>`).join('')}</div><div class="cal">${cells.join('')}</div></div></div></section>`;
} });

view('mkt-summary', { dept: 'Marketing', title: 'Marketing summary', render() {
  const ts = S.tasks.filter(t => t.dept === 'Marketing');
  const out = {}; S.requests.filter(r => r.fromDept === 'Marketing').forEach(r => out[r.toDept] = (out[r.toDept] || 0) + 1);
  return `<div class="bar">${subSeg('Marketing', 'mkt-summary')}</div>
   <div class="kpis">${kpi('Open tasks', ts.filter(t => t.status !== 'done').length, '', 'blue', 'ListTodo', DEPTS.Marketing.c)}${kpi('Active vendors', VENDORS.length, '', 'gray', 'Store', DEPTS.Marketing.c)}${kpi('Requests sent', Object.values(out).reduce((a, b) => a + b, 0), 'To other departments', 'gray', 'Send', 'var(--teal)')}${kpi('Overdue', ts.filter(overdue).length, '', ts.filter(overdue).length ? 'red' : 'green', 'CircleAlert', 'var(--bad)')}</div>
   <div class="split3"><section class="card"><div class="ch">Open tasks by vendor</div><div class="cb">${bars(VENDORS.map(v => [v[1], ts.filter(t => t.vendor === v[0] && t.status !== 'done').length, v[2]]), { h: 180 })}</div></section>
    <section class="card"><div class="ch">Requests sent to other teams</div><div class="cb" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${donut(Object.entries(out).map(([k, v]) => [k, v, DEPTS[k].c]), Object.values(out).reduce((a, b) => a + b, 0), 'requests', 130)}${legend(Object.entries(out).map(([k, v]) => [k, DEPTS[k].c, v]))}</div></section></div>`;
} });

// ===== PRODUCT =====
view('prod-board', { dept: 'Product', title: 'Product board', wide: true, render() {
  const ts = S.tasks.filter(t => t.dept === 'Product');
  ts.forEach(t => { if (t.it) { const it = S.tasks.find(x => x.dept === 'IT' && x.title === t.it); t.tags = it ? ['IT ' + it.id + ' · ' + (BOARDS.IT.find(c => c[0] === it.status) || [, ''])[1]] : t.tags; } });
  return `<div class="bar">${subSeg('Product', 'prod-board')}<span class="r"><a class="btn btn-ghost" href="#raise" id="toit">${ic('Code', 15)}Request to IT</a></span></div>
   <section class="card" style="padding:10px 14px;display:flex;gap:10px;align-items:center;border-color:color-mix(in srgb,${DEPTS.Product.c} 40%,var(--line))">${ic('Sheet', 18)}<span class="small"><b>Imported from the “Product Tasks 2026” Google Sheet.</b> Each row became a card. The old sheet is read-only now.</span></section>
   ${boardHTML('Product', ts)}`;
}, mount(root) { mountBoard(root, 'Product'); root.querySelector('#toit').onclick = () => { UI.raise = 'it-feature'; }; } });

view('prod-table', { dept: 'Product', title: 'Product tasks', crumb: 'Product · sheet view', render() {
  const cols = BOARDS.Product;
  const ts = S.tasks.filter(t => t.dept === 'Product');
  return `<div class="bar">${subSeg('Product', 'prod-table')}<span class="r xs muted" style="align-self:center">${ic('MousePointerClick', 13)} Right-click to add a row</span></div>
   <section class="card"><div class="tw"><table style="min-width:860px"><thead><tr><th>#</th><th>Task</th><th>Owner</th><th>Status</th><th>Priority</th><th>Due</th><th>Progress</th></tr></thead><tbody>
    ${cols.map(([k, l, c]) => { const rows = ts.filter(t => t.status === k); return rows.length ? `<tr><td colspan="7" style="background:var(--surface2);font-weight:700;font-size:12px"><span style="display:inline-flex;gap:8px;align-items:center"><i style="width:8px;height:8px;border-radius:50%;background:${c}"></i>${l.toUpperCase()} · ${rows.length}</span></td></tr>` + rows.map((t, i) => `<tr><td class="xs muted">${esc(t.id)}</td><td><button class="link small" style="color:var(--ink)" data-task="${t.id}">${esc(t.title)}</button></td><td><select class="inp" style="width:auto;padding:5px 8px" data-pe="assignee" data-t="${t.id}" aria-label="Owner">${members('Product').map(m => `<option value="${m.id}" ${m.id === t.assignee ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></td><td><select class="inp" style="width:auto;padding:5px 8px" data-pe="status" data-t="${t.id}" aria-label="Status">${cols.map(c2 => `<option value="${c2[0]}" ${c2[0] === t.status ? 'selected' : ''}>${c2[1]}</option>`).join('')}</select></td><td>${pill(t.prio, t.prio === 'High' ? 'red' : 'gray')}</td><td><input class="inp" type="date" style="width:150px;padding:5px 8px" value="${t.due}" data-pe="due" data-t="${t.id}" aria-label="Due"></td><td style="min-width:120px"><div style="display:flex;gap:6px;align-items:center"><div style="flex:1">${meter(t.check.length ? t.check.filter(x => x[0]).length / t.check.length * 100 : t.status === 'done' ? 100 : 0, c)}</div></div></td></tr>`).join('') : ''; }).join('')}
   </tbody></table></div></section><div class="xs muted">Edit cells directly. Changes show on the board straight away.</div>`;
}, mount(root) { root.querySelectorAll('[data-pe]').forEach(s => s.onchange = () => { const t = T(s.dataset.t), k = s.dataset.pe; if (k === 'status') moveTask(t, s.value); else t[k] = s.value; save(); rerender(); toast('Saved'); }); root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => newTaskModal('Product')); } });

view('prod-roadmap', { dept: 'Product', title: 'Roadmap', render() {
  const mons = Array.from({ length: 6 }, (_, i) => { const d = new Date(today0()); d.setDate(1); d.setMonth(d.getMonth() + i); return MON[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2); });
  const themes = [['Payments', '#3B82F6', 'CreditCard', [[0, 1.2, 'Payment flow v2'], [1.4, 3, 'Refund flow']]], ['Customer loyalty', '#EC4899', 'Heart', [[1.6, 3.6, 'Loyalty points v2'], [3.8, 5.8, 'Gift cards', 1]]], ['Vendor tools', '#F59E0B', 'Store', [[2, 4.5, 'Vendor self-service portal', 1]]], ['Shopping experience', '#8B5CF6', 'ShoppingBag', [[0, .8, 'New checkout'], [2.4, 4, 'Product page redesign']]], ['Platform', '#0EA5A4', 'Server', [[.6, 1.6, 'Payment SDK upgrade'], [4, 6, 'Search speed-up', 1]]]];
  return `<div class="bar">${subSeg('Product', 'prod-roadmap')}<span class="r"><button class="btn btn-ghost" id="share">${ic('Link', 15)}Copy read-only link</button></span></div>
   <section class="card tw"><div style="min-width:860px"><div style="display:flex;border-bottom:1px solid var(--line)"><div style="width:220px;padding:12px 16px" class="sec">Theme</div>${mons.map((m, i) => `<div style="flex:1;padding:12px 0;text-align:center;font-weight:700;font-size:13px;${i === 0 ? 'color:var(--accent)' : ''}">${m}</div>`).join('')}</div>
   ${themes.map(([t, c, i, items]) => `<div style="display:flex;border-bottom:1px solid var(--line2);min-height:72px"><div style="width:220px;padding:0 16px;display:flex;align-items:center;gap:10px"><span class="kpi-ic" style="--c:${c}">${ic(i, 16)}</span><b class="small">${t}</b></div><div style="flex:1;position:relative;background-image:linear-gradient(90deg,var(--line2) 1px,transparent 1px);background-size:calc(100% / 6) 100%">${items.map(([a, b, l, dash]) => `<div style="position:absolute;left:calc(${a / 6 * 100}% + 4px);width:calc(${(b - a) / 6 * 100}% - 8px);top:22px;height:28px;border-radius:8px;${dash ? `border:2px dashed ${c};color:${c};background:var(--surface)` : `background:${c};color:#fff`};font-size:12px;font-weight:600;display:flex;align-items:center;padding:0 10px;white-space:nowrap;overflow:hidden">${l}</div>`).join('')}</div></div>`).join('')}</div></section>
   <div class="xs muted" style="display:flex;gap:14px;flex-wrap:wrap"><span>Solid: planned</span><span>Dashed: idea, not approved yet</span><span>Bars sent to IT follow their sprint dates.</span></div>`;
}, mount(root) { root.querySelector('#share').onclick = () => toast('Read-only link copied for leadership'); } });

// ===== HR =====
view('hr-hiring', { dept: 'HR', title: 'Hiring', render() {
  const reqd = S.requests.filter(r => r.type === 'hr-newhire' && r.status === 'pending');
  const stages = [['approved', 'Approved'], ['interview', 'Interviewing'], ['offer', 'Offer'], ['onboarding', 'Onboarding']];
  const card = h => `<div class="tk" style="cursor:default"><div class="tags">${dpill(h.dept)}</div><div class="tk-t">${esc(h.role)}</div><div class="xs muted">Requested by ${esc(nm(h.by))}</div>${h.applied ? `<div class="tags">${pill(h.applied + ' applied', 'gray')}${h.interviews ? pill(h.interviews + ' interviews', 'blue') : ''}</div>` : ''}<div class="bar">${stages.findIndex(s => s[0] === h.stage) < stages.length - 1 ? `<button class="btn btn-sm btn-ghost" data-adv="${h.id}">Move to ${stages[stages.findIndex(s => s[0] === h.stage) + 1][1]} ${ic('ArrowRight', 13)}</button>` : ''}</div></div>`;
  return `<div class="bar">${subSeg('HR', 'hr-hiring')}<span class="r"><a class="btn btn-ghost" href="#raise">${ic('UserPlus', 15)}HODs request staff via Raise Request</a></span></div>
   <div class="kpis">${kpi('Open roles', S.hires.filter(h => h.stage !== 'onboarding').length + reqd.length, `${reqd.length} waiting for approval`, 'amber', 'Briefcase', DEPTS.HR.c)}${kpi('Candidates', S.hires.reduce((a, h) => a + (h.applied || 0), 0), '', 'gray', 'Users', 'var(--info)')}${kpi('Avg. time to hire', '24 days', '▼ 4 days', 'green', 'Timer', 'var(--ok)')}${kpi('Starting soon', S.joiners.length, '', 'gray', 'CalendarCheck', 'var(--violet)')}</div>
   <div class="kan"><section class="col"><div class="col-h"><span class="dot" style="background:var(--warn)"></span>Requested<span class="cnt">${reqd.length}</span></div>${reqd.map(r => `<button class="tk" data-req="${r.id}"><div class="tags">${dpill(r.fromDept)}</div><div class="tk-t">${esc(r.title)}</div><div class="xs muted">${esc(r.fields.reason)} · ${esc(nm(r.from))}</div>${pill('Waiting: ' + nm(curStep(r).approver), 'amber', 1)}</button>`).join('')}</section>
    ${stages.map(([k, l]) => `<section class="col"><div class="col-h"><span class="dot" style="background:${k === 'onboarding' ? DEPTS.HR.c : 'var(--info)'}"></span>${l}<span class="cnt">${S.hires.filter(h => h.stage === k).length}</span></div>${S.hires.filter(h => h.stage === k).map(card).join('')}</section>`).join('')}</div>`;
}, mount(root) { root.querySelectorAll('[data-adv]').forEach(b => b.onclick = () => { const h = S.hires.find(x => x.id === b.dataset.adv), st = ['approved', 'interview', 'offer', 'onboarding']; h.stage = st[st.indexOf(h.stage) + 1]; if (h.stage === 'interview') h.applied = h.applied || 6; log(`moved <b>${esc(h.role)}</b> to ${h.stage}`, 'HR'); save(); rerender(); if (h.stage === 'onboarding') { toast('Moved to onboarding. Add the new joiner to start their login approval.'); } }); } });

function joinerForm() {
  return `<h2>Add new joiner</h2><p class="small muted">This creates the onboarding checklist and sends the login account for approval: department HOD, then director, then the system admin activates it.</p>
   <form id="njf" class="form">${field('nj_name', 'Full name', 'text', { req: 1 })}${field('nj_title', 'Job title', 'text', { req: 1 })}${field('nj_dept', 'Department', 'select', { options: DEPT_KEYS, value: 'Account' })}${field('nj_role', 'Role (decides access)', 'select', { options: [['staff', 'Staff · own department and own tasks'], ['hod', 'HOD · approves and assigns for the department']], value: 'staff' })}${field('nj_to', 'Reports to', 'select', { options: S.users.filter(u => u.role !== 'staff' && u.status === 'active').map(u => [u.id, u.name + ' · ' + u.title]) })}${field('nj_start', 'Start date', 'date', { value: dd(14), req: 1 })}
    <div class="fld full"><label>Extra access (needs director approval)</label><div style="display:flex;gap:8px;flex-wrap:wrap">${[['account-check', 'Account check step'], ['finance-approver', 'Finance approval'], ['hr-accounts', 'HR account admin']].map(([k, l]) => `<label class="soft" style="padding:6px 10px;display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" name="perm" value="${k}">${l}</label>`).join('')}</div></div>
    <div class="bar full"><span class="r"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent">Add & send login for approval</button></span></div></form>`;
}
function mountJoinerForm(m) {
  m.querySelector('#njf').addEventListener('submit', e => {
    e.preventDefault(); const fd = new FormData(e.target), f = Object.fromEntries(fd.entries());
    const r = createRequest('hr-account', { title: 'Login for ' + f.nj_name, name: f.nj_name, dept: f.nj_dept, jobTitle: f.nj_title, role: f.nj_role, reportsTo: f.nj_to, start: f.nj_start, perms: fd.getAll('perm') }, S.session, { prefix: 'ACC' });
    S.joiners.push({ id: uid('J'), name: f.nj_name, title: f.nj_title, dept: f.nj_dept, start: f.nj_start, to: f.nj_to, buddy: '', accountReq: r.id, check: { HR: [[1, 'Offer letter signed'], [0, 'Staff record created'], [0, 'Welcome email sent']], IT: [[0, 'Laptop reserved'], [0, 'Email account'], [0, 'Hand over on day one']], Account: [[0, 'Add to Payroll sheet'], [0, 'Bank details form']], Department: [[0, 'Buddy assigned'], [0, 'First-week plan']] } });
    newTask({ dept: 'IT', title: `New joiner setup – ${f.nj_name}`, tech: true, by: hodOf('IT'), assignee: null, due: iso(new Date(f.nj_start + 'T00:00:00').getTime() - 2 * DAY), check: [[0, 'Laptop'], [0, 'Email'], [0, 'Software']] });
    audit(`Requested login account for ${f.nj_name} (${roleLabel(f.nj_role)}, ${f.nj_dept})`); save(); closeModal(); go('hr-accounts'); rerender(); toast(`Sent to ${nm(curStep(r)?.approver)} to confirm the role`);
  });
}
view('hr-onboarding', { dept: 'HR', title: 'Onboarding', render() {
  const canAdd = hasPerm(me(), 'hr-accounts');
  return `<div class="bar">${subSeg('HR', 'hr-onboarding')}<span class="r">${canAdd ? `<button class="btn btn-accent" id="addj">${ic('UserPlus', 15)}Add new joiner</button>` : ''}</span></div>
   ${S.joiners.map(j => { const r = R(j.accountReq), all = Object.values(j.check).flat(), dn = all.filter(x => x[0]).length; return `<section class="card" style="padding:18px;display:grid;grid-template-columns:minmax(0,260px) minmax(0,1fr);gap:20px" class="jcard">
    <div style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;gap:12px;align-items:center"><span class="av" style="width:52px;height:52px;font-size:18px;background:linear-gradient(135deg,${DEPTS[j.dept].c},color-mix(in srgb,${DEPTS[j.dept].c} 55%,#fff))">${esc(j.name.split(' ').map(w => w[0]).join('').slice(0, 2))}</span><div><b style="font-size:16px">${esc(j.name)}</b><div class="small muted">${esc(j.title)}</div></div></div>
     <div style="display:flex;gap:6px;flex-wrap:wrap">${dpill(j.dept)}${pill('Starts ' + fmtD(j.start), daysFrom(j.start) <= 7 ? 'amber' : 'gray')}</div>
     <div class="soft" style="padding:10px 12px"><div class="xs muted">Login account</div>${r ? `<div style="display:flex;align-items:center;gap:8px;margin-top:4px;flex-wrap:wrap">${pill(...reqStatus(r), 1)}<button class="link small" data-req="${r.id}">${r.slip ? 'View slip' : 'Track approval'}</button></div>` : '—'}</div>
     <div>${meter(dn / all.length * 100, DEPTS.HR.c)}<div class="xs muted" style="margin-top:4px">${dn} of ${all.length} checklist items done</div></div></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px">${Object.entries(j.check).map(([g, items]) => `<div><div class="sec" style="margin-bottom:8px;display:flex">${g}<span style="margin-left:auto" class="xs">${items.filter(x => x[0]).length}/${items.length}</span></div><div style="display:flex;flex-direction:column;gap:7px">${items.map((c, i) => chk(c[0], c[1], `data-jc="${j.id}:${g}:${i}"`)).join('')}</div></div>`).join('')}</div></section>`; }).join('') || empty('UserPlus', 'No new joiners', 'Add one to start their checklist and login approval.')}`;
}, mount(root) { const a = root.querySelector('#addj'); if (a) a.onclick = () => modal(joinerForm(), mountJoinerForm); root.querySelectorAll('[data-jc]').forEach(b => b.onclick = () => { const [j, g, i] = b.dataset.jc.split(':'); const c = S.joiners.find(x => x.id === j).check[g][+i]; c[0] = c[0] ? 0 : 1; save(); rerender(); }); } });

view('hr-accounts', { dept: 'HR', title: 'Accounts & access', need: u => hasPerm(u, 'hr-accounts') || u.role === 'boss' || u.role === 'director', render() {
  const list = S.requests.filter(r => r.type === 'hr-account' || r.type === 'hr-role');
  const canAdd = hasPerm(me(), 'hr-accounts');
  return `<div class="bar">${subSeg('HR', 'hr-accounts')}<span class="r">${canAdd ? `<button class="btn btn-accent" id="addacc">${ic('KeyRound', 15)}New login account</button>` : ''}</span></div>
   <section class="card" style="padding:16px"><div class="sec" style="margin-bottom:12px">How a login is created</div><div style="display:flex;gap:8px;align-items:stretch;flex-wrap:wrap">${[['UserPlus', 'HR adds the new joiner', 'Name, department, job title and role'], ['UserCheck', 'Department HOD confirms', 'Checks the role and access are right'], ['ShieldCheck', 'Director approves', 'Required for every new login'], ['KeyRound', 'System admin activates', 'Employee ID + one-time password are generated'], ['LogIn', 'First sign-in', 'The person must set their own password']].map(([i, t, s], k) => `${k ? `<span style="align-self:center;color:var(--mute2)">${ic('ChevronRight', 18)}</span>` : ''}<div class="soft" style="flex:1;min-width:150px;padding:12px"><span class="kpi-ic" style="--c:${DEPTS.HR.c}">${ic(i, 16)}</span><b class="small" style="display:block;margin-top:8px">${t}</b><span class="xs muted">${s}</span></div>`).join('')}</div>
    <div class="xs muted" style="margin-top:10px">${ic('Info', 12)} No Google or personal email sign-in. Access always follows the role in the org chart. Role changes and password resets go through the same approval and are logged.</div></section>
   <section class="card"><div class="ch">Account requests</div><div class="tw"><table><thead><tr><th>Request</th><th>Department</th><th>Role</th><th>Current step</th><th>Status</th><th></th></tr></thead><tbody>
    ${list.map(r => `<tr class="click" data-req="${r.id}"><td><b class="small">${esc(r.title)}</b><div class="xs muted">${esc(r.id)} · raised by ${esc(nm(r.from))} ${ago(r.created)}</div></td><td>${DEPTS[r.fields.dept] ? dpill(r.fields.dept) : ''}</td><td>${pill(roleLabel(r.fields.role), 'blue')}</td><td class="small">${r.status === 'pending' ? `${av(curStep(r).approver, 22)} ${esc(stepLabel(r, curStep(r)))}` : '—'}</td><td>${pill(...reqStatus(r), 1)}</td><td>${r.slip && !r.slip.shown && hasPerm(me(), 'hr-accounts') ? pill('Slip ready', 'teal') : ''}</td></tr>`).join('') || `<tr><td colspan="6">${empty('KeyRound', 'No account requests yet')}</td></tr>`}
   </tbody></table></div></section>`;
}, mount(root) { const a = root.querySelector('#addacc'); if (a) a.onclick = () => modal(joinerForm(), mountJoinerForm); } });

view('hr-leave', { dept: 'HR', title: 'Leave & daily tasks', render() {
  const days = 31, ds = Array.from({ length: days }, (_, i) => dd(i));
  const people = [...new Set(S.leaves.map(l => l.who))];
  const pend = S.requests.filter(r => r.type === 'hr-leave' && r.status === 'pending');
  const ts = S.tasks.filter(t => t.dept === 'HR');
  return `<div class="bar">${subSeg('HR', 'hr-leave')}</div>
   <section class="card tw"><div style="min-width:860px"><div style="display:flex;border-bottom:1px solid var(--line)"><div style="width:200px;padding:9px 14px" class="sec">Next 31 days</div>${ds.map(s => { const d = new Date(s + 'T00:00:00'); return `<div style="flex:1;text-align:center;font-size:10.5px;padding:6px 0;color:${[0, 6].includes(d.getDay()) ? 'var(--mute2)' : 'var(--mute)'}">${d.getDate()}</div>`; }).join('')}</div>
    ${people.map(p => `<div style="display:flex;align-items:center;border-bottom:1px solid var(--line2);height:42px"><div style="width:200px;padding:0 14px">${who(p, U(p)?.dept, 24)}</div><div style="flex:1;position:relative;height:100%">${S.leaves.filter(l => l.who === p).map(l => { const a = Math.max(0, daysFrom(l.from)), b = Math.min(days - 1, daysFrom(l.until)); return b >= 0 && a < days ? `<div style="position:absolute;left:${a / days * 100}%;width:${(b - a + 1) / days * 100}%;top:9px;height:24px;border-radius:6px;background:color-mix(in srgb,${l.type.startsWith('Medical') ? 'var(--warn)' : l.type === 'Training' ? 'var(--info)' : DEPTS.HR.c} 22%,var(--surface));color:color-mix(in srgb,${l.type.startsWith('Medical') ? 'var(--warn)' : DEPTS.HR.c} 80%,var(--ink));font-size:11px;font-weight:700;display:flex;align-items:center;padding:0 7px;white-space:nowrap;overflow:hidden">${esc(l.type)}</div>` : ''; }).join('')}</div></div>`).join('')}</div></section>
   <div class="split"><section class="card"><div class="ch">Leave requests ${pill(String(pend.length), 'amber')}</div><div class="tw"><table><tbody>${pend.map(r => `<tr class="click" data-req="${r.id}"><td>${who(r.from, r.fromDept, 26)}</td><td class="small">${fmtD(r.fields.from)} – ${fmtD(r.fields.until)}</td><td>${pill('Waiting: ' + stepLabel(r, curStep(r)), 'amber')}</td></tr>`).join('') || `<tr><td class="small muted">No leave waiting.</td></tr>`}</tbody></table></div></section>
    <section class="card"><div class="ch">HR daily tasks <span class="sub">assigned by ${esc(nm('SA'))}</span></div><div class="cb" style="display:flex;flex-direction:column;gap:8px">${ts.map(t => `<div class="soft" style="display:flex;align-items:center;gap:10px;padding:8px 10px">${chk(t.status === 'done', t.title, `data-hd="${t.id}"`)}<span style="margin-left:auto">${pill(dueTxt(t.due), t.status === 'done' ? 'green' : dueTone(t.due) || 'gray')}</span>${av(t.assignee, 22)}</div>`).join('')}</div></section></div>`;
}, mount(root) { root.querySelectorAll('[data-hd]').forEach(b => b.onclick = () => { const t = T(b.dataset.hd); moveTask(t, t.status === 'done' ? 'todo' : 'done'); save(); rerender(); }); root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => newTaskModal('HR')); } });

// ===== CRM =====
view('crm-tasks', { dept: 'CRM', title: 'CRM tasks', render() {
  const ts = S.tasks.filter(t => t.dept === 'CRM'), cols = BOARDS.CRM;
  const reqs = S.requests.filter(r => r.fromDept === 'CRM');
  return `<div class="bar">${subSeg('CRM', 'crm-tasks')}<span class="r"><a class="btn btn-ghost" href="#raise">${ic('Database', 15)}Request a customer list</a></span></div>
   <section class="card"><div class="tw"><table><thead><tr><th>Task</th><th>Customer segment</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody>${cols.map(([k, l, c]) => { const rows = ts.filter(t => t.status === k); return rows.length ? `<tr><td colspan="5" style="background:var(--surface2);font-weight:700;font-size:12px"><span style="display:inline-flex;gap:8px;align-items:center"><i style="width:8px;height:8px;border-radius:50%;background:${c}"></i>${l.toUpperCase()} · ${rows.length}</span></td></tr>` + rows.map(t => `<tr class="click" data-task="${t.id}"><td><b class="small">${esc(t.title)}</b></td><td class="small muted">${esc(t.segment || '—')}</td><td>${who(t.assignee, '', 24)}</td><td class="small" style="color:${dueTone(t.due) ? TONE[dueTone(t.due)] : 'inherit'}">${dueTxt(t.due)}</td><td>${pill(l, k === 'done' ? 'green' : 'blue', 1)}</td></tr>`).join('') : ''; }).join('')}</tbody></table></div></section>
   <section class="card"><div class="ch">CRM requests to other teams</div><div class="tw"><table><tbody>${reqs.map(r => `<tr class="click" data-req="${r.id}"><td><b class="small">${esc(r.title)}</b><div class="xs muted">${esc(r.id)}</div></td><td>${dpill(r.toDept)}</td><td>${pill(...reqStatus(r), 1)}</td></tr>`).join('') || '<tr><td class="small muted">None yet.</td></tr>'}</tbody></table></div></section>`;
}, mount(root) { root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => newTaskModal('CRM')); } });

view('crm-campaigns', { dept: 'CRM', title: 'Customer campaigns', render() {
  const st = { ok: ['Ready', 'green'], in: ['In progress', 'blue'], bad: ['Rejected', 'red'] };
  return `<div class="bar">${subSeg('CRM', 'crm-campaigns')}</div>
   <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${S.campaigns.map(c => `<section class="card" style="padding:16px;display:flex;flex-direction:column;gap:12px"><div style="display:flex;gap:12px;align-items:center"><span class="kpi-ic" style="--c:${c.c};width:40px;height:40px">${ic('Mail', 18)}</span><div style="min-width:0"><b>${esc(c.name)}</b><div class="xs muted">${esc(c.ch)} · launch ${fmtD(c.launch)}</div></div></div>
    <div style="display:flex;gap:8px"><div class="soft" style="flex:1;padding:8px 10px"><div class="xs muted">Segment</div><b class="small">${esc(c.seg)}</b></div><div class="soft" style="padding:8px 10px"><div class="xs muted">Customers</div><b class="small tnum">${c.n.toLocaleString()}</b></div></div>
    <div><div class="sec" style="margin-bottom:6px">Depends on</div>${c.deps.map(([d, x, s]) => `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line2)">${dpill(d)}<span class="small" style="flex:1">${esc(x)}</span>${pill(st[s][0], st[s][1], 1)}</div>`).join('')}</div>
    ${c.res ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${c.res.map(([l, v]) => `<div class="soft" style="padding:9px;text-align:center"><b style="font-size:17px">${v}</b><div class="xs muted">${l}</div></div>`).join('')}</div><div class="soft" style="padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${ic('MessageSquareQuote', 16)}<span class="small" style="flex:1">38 customers asked for <b>gift cards</b></span><button class="btn btn-sm btn-accent" data-fb="${c.id}">Send to Product</button></div>` : ''}</section>`).join('')}</div>`;
}, mount(root) { root.querySelectorAll('[data-fb]').forEach(b => b.onclick = () => { const r = createRequest('prod-idea', { title: 'Gift cards (38 customer requests)', brief: 'From the 11.11 thank-you campaign feedback.' }); save(); toast(`Sent to Product · ${r.id}`); }); } });

view('crm-summary', { dept: 'CRM', title: 'CRM summary', render() {
  const out = {}; S.requests.filter(r => r.fromDept === 'CRM').forEach(r => out[r.toDept] = (out[r.toDept] || 0) + 1);
  return `<div class="bar">${subSeg('CRM', 'crm-summary')}</div>
   <div class="kpis">${kpi('Campaigns live', S.campaigns.filter(c => daysFrom(c.launch) <= 0).length, `${S.campaigns.filter(c => daysFrom(c.launch) > 0).length} planned`, 'blue', 'Rocket', DEPTS.CRM.c)}${kpi('Customers reached', '10,470', '▲ 22% vs last month', 'green', 'Users', 'var(--info)')}${kpi('Win-back rate', '11.4%', '▲ 2.1 pts', 'green', 'RotateCcw', 'var(--ok)')}${kpi('Tasks done', S.tasks.filter(t => t.dept === 'CRM' && t.status === 'done').length, '', 'gray', 'CircleCheck', 'var(--teal)')}</div>
   <div class="split3"><section class="card"><div class="ch">Customers won back per week</div><div class="cb">${bars([['W40', 64], ['W41', 71], ['W42', 58], ['W43', 82], ['W44', 95], ['W45', 88], ['W46', 104], ['W47', 117]], { color: DEPTS.CRM.c, h: 200 })}</div></section>
    <section class="card"><div class="ch">Requests to other teams</div><div class="cb" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${donut(Object.entries(out).map(([k, v]) => [k, v, DEPTS[k].c]), Object.values(out).reduce((a, b) => a + b, 0), 'requests', 130)}${legend(Object.entries(out).map(([k, v]) => [k, DEPTS[k].c, v]))}</div></section></div>`;
} });

function listModal(bid, lid, after) {
  const b = S.boards.find(x => x.id === bid); if (!b) return;
  const l = lid ? b.lists.find(x => x.id === lid) : null, isNew = !l;
  if (!leadOf(b.dept) && !canDept(b.dept)) return;
  modal(`<h2>${isNew ? 'Add list' : 'Edit list'}</h2><form id="lf" class="form">${field('l_n', 'List name', 'text', { req: 1, full: 1, value: l?.name || '', ph: 'e.g. Waiting for vendor' })}
   ${field('l_r', 'What this list means', 'select', { options: LIST_ROLES, value: l?.role || 'doing', hint: 'Review sends the card to the requester. Done closes it.' })}
   ${field('l_w', 'Belongs to (optional)', 'select', { options: [['', 'Whole team']].concat(members(b.dept).map(m => [m.id, m.name])), value: l?.who || '', hint: 'Dropping a card here assigns it to this person.' })}
   <div class="fld full"><label>Colour</label><div style="display:flex;gap:6px;flex-wrap:wrap">${['#94A3B8'].concat(LABEL_COLORS).map((c, i) => `<label style="cursor:pointer"><input type="radio" name="lc" value="${c}" ${(l ? l.c === c : i === 0) ? 'checked' : ''} class="hide"><span class="sw" style="background:${c};display:block"></span></label>`).join('')}</div></div>
   <div class="bar full"><span class="r"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent">${isNew ? 'Add list' : 'Save'}</button></span></div></form>`, m => m.querySelector('#lf').addEventListener('submit', e => {
    e.preventDefault(); const fd = new FormData(e.target), v = { name: String(fd.get('l_n')).trim(), role: fd.get('l_r'), who: fd.get('l_w') || null, c: fd.get('lc') };
    if (!v.name) return;
    if (isNew) { const i = after ? b.lists.findIndex(x => x.id === after) + 1 : b.lists.length; b.lists.splice(i, 0, Object.assign({ id: uid('l') }, v)); }
    else Object.assign(l, v);
    save(); closeModal(); rerender(); toast(isNew ? `List “${v.name}” added` : 'List saved');
  }));
}
function deleteList(bid, lid) {
  const b = S.boards.find(x => x.id === bid), l = b.lists.find(x => x.id === lid), others = b.lists.filter(x => x.id !== lid);
  if (!others.length) { toast('A workspace needs at least one list'); return; }
  const cards = S.tasks.filter(t => t.dept === b.dept && (t.board || inboxBoard(b.dept).id) === b.id && listOf(t, b) === lid);
  modal(`<h2>Delete list “${esc(l.name)}”?</h2><p class="small muted">${cards.length ? `${cards.length} card${cards.length > 1 ? 's' : ''} will move to the list you choose.` : 'The list is empty.'}</p>${cards.length ? field('lmv', 'Move cards to', 'select', { options: others.map(o => [o.id, o.name + (o.who ? ' · ' + nm(o.who) : '')]) }) : ''}<div class="bar"><span class="r"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-no" id="dl">Delete list</button></span></div>`, m => m.querySelector('#dl').onclick = () => {
    const to = others.find(o => o.id === m.querySelector('#lmv')?.value) || others[0]; cards.forEach(t => { t.list = to.id; t.status = to.role; if (to.who) t.assignee = to.who; });
    b.lists = others; save(); closeModal(); rerender(); toast('List deleted');
  });
}
function moveList(bid, lid, dir) { const b = S.boards.find(x => x.id === bid), i = b.lists.findIndex(x => x.id === lid), j = i + dir; if (j < 0 || j >= b.lists.length) return; [b.lists[i], b.lists[j]] = [b.lists[j], b.lists[i]]; save(); rerender(); }
