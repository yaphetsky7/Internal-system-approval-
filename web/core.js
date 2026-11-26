// ===== helpers =====
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, s = 16) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const DAY = 864e5;
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const dd = n => iso(today0().getTime() + n * DAY);
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtD = s => { if (!s) return '—'; const d = new Date(s + 'T00:00:00'); return d.getDate() + ' ' + MON[d.getMonth()]; };
const daysFrom = s => Math.round((new Date(s + 'T00:00:00') - today0()) / DAY);
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; const d = Math.round(h / 24); return d + (d === 1 ? ' day ago' : ' days ago'); };
const rm = n => 'RM ' + Number(n || 0).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rmk = n => 'RM ' + (n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : Math.round(n));
const uid = p => p + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
const pick = a => a[Math.floor(Math.random() * a.length)];
const VERSION = 13;
const KEY = 'internal-system-demo';

// ===== state =====
let S;
let saveWarned = false;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { if (!saveWarned && typeof toast === 'function') { saveWarned = true; setTimeout(() => toast('This browser is out of space for the demo. Remove some photos so new changes are kept.'), 50); } } }
function load() {
  try { const j = localStorage.getItem(KEY); if (j) { const s = JSON.parse(j); if (s && s.v === VERSION) { S = s; return; } } } catch (e) {}
  S = seed();
}
function migrate() {
  S.policy = S.policy || { staffBoards: true };
  S.styles = S.styles || {};
  // Every department gets what each work style needs: a Trello workspace, a ClickUp space and Jira sprints
  S.sprints.forEach(s => { if (!s.dept) s.dept = 'IT'; });
  S.spaces.forEach(s => { if (!s.dept) s.dept = 'Data'; });
  DEPT_KEYS.forEach(d => {
    if (!S.boards.some(b => b.dept === d)) S.boards.push({ id: 'b-' + d.toLowerCase(), dept: d, name: d + ' work', c: DEPTS[d].c, icon: DEPTS[d].icon, inbox: true, lists: deptLists(d) });
    if (!S.spaces.some(s => s.dept === d)) S.spaces.push({ id: 'sp-' + d.toLowerCase(), dept: d, name: d + ' team', c: DEPTS[d].c, icon: DEPTS[d].icon, members: members(d).map(m => m.id), setup: 'Board' });
  });
  if (!S.styleSeed) { S.styleSeed = 1; seedTeamSprints(); }
}
function seedTeamSprints() {
  const GOALS = { Design: 'Year-end campaign artwork', Data: 'Q4 reporting pack', Marketing: '12.12 campaign launch', Product: 'Checkout improvements', Account: 'November month-end close', HR: 'December hiring and onboarding', CRM: 'Year-end customer campaigns' };
  S.tasks.forEach(t => { if (t.points == null) t.points = { Urgent: 5, High: 5, Medium: 3, Low: 2 }[t.prio] || 3; });
  let id = Math.max(0, ...S.sprints.map(s => s.id));
  Object.keys(GOALS).forEach(d => {
    if (S.sprints.some(s => s.dept === d)) return;
    const sp = { id: ++id, dept: d, name: 'Sprint 1', goal: GOALS[d], start: dd(-6), end: dd(7), status: 'active', by: directorOf(d) || hodOf(d) || null };
    S.sprints.push(sp);
    S.tasks.filter(t => t.dept === d && !t.sprint && t.status !== 'done' && !['idea', 'backlog'].includes(t.status) && (t.status !== FIRST_ACTIVE[d] || (t.due && t.due <= sp.end))).forEach(t => t.sprint = sp.id);
    S.sprints.push({ id: ++id, dept: d, name: 'Sprint 2', goal: 'Plan from the backlog', start: dd(8), end: dd(21), status: 'draft', by: null });
  });
}
const U = id => S.users.find(u => u.id === id);
const nm = id => U(id)?.name || '—';
const R = id => S.requests.find(r => r.id === id);
const T = id => S.tasks.find(t => t.id === id);
const me = () => U(S.session);

// ===== permissions =====
function deptsOf(u = me()) {
  if (!u) return [];
  if (u.role === 'boss') return DEPT_KEYS;
  if (u.role === 'director') return u.branch.slice();
  return DEPTS[u.dept] ? [u.dept] : [];
}
const canDept = (d, u = me()) => deptsOf(u).includes(d);
const isLead = (u = me()) => ['hod', 'director', 'boss'].includes(u.role);
const hasPerm = (u, p) => (u?.perms || []).includes(p);
const seesExec = (u = me()) => u.role === 'boss' || u.role === 'director';
const hodOf = d => S.users.find(u => u.hodOf === d && u.status === 'active')?.id;
const directorOf = d => S.users.find(u => u.role === 'director' && u.primary && (u.branch || []).includes(d))?.id || 'BO';
const sysadmin = () => S.users.find(u => hasPerm(u, 'sysadmin'))?.id;
const members = d => S.users.filter(u => u.dept === d && u.status === 'active' && u.role !== 'director');
// ===== who can see whom (levels follow the org chart) =====
// Executive (staff): only themselves. HOD / Manager: themselves + everyone below them.
// Director: everyone below them (their branch). Big boss: everyone.
function reportsOf(id) { const out = []; const walk = x => S.users.filter(u => u.to === x && u.status !== 'inactive').forEach(u => { if (!out.includes(u.id)) { out.push(u.id); walk(u.id); } }); walk(id); return out; }
function visiblePeople(u = me()) { if (!u) return []; if (u.role === 'boss') return S.users.map(x => x.id); if (u.role === 'staff') return [u.id]; return [u.id].concat(reportsOf(u.id)); }
const canSeePerson = (id, u = me()) => visiblePeople(u).includes(id);
const isStaff = (u = me()) => u.role === 'staff';
const teamOf = (d, u = me()) => members(d).filter(m => canSeePerson(m.id, u));
const levelName = (u = me()) => ({ staff: 'Executive', hod: 'HOD / Manager', director: 'Director', boss: 'Big boss' }[u.role]);
const staffBoards = () => (S.policy || {}).staffBoards !== false;
// can this person see this card? own cards always; staff see teammates' cards only if the policy allows
function canSeeTask(t, u = me()) { if (!t) return false; if (t.assignee === u.id) return true; if (!canDept(t.dept, u)) return false; if (!isStaff(u)) return true; return staffBoards() || !t.assignee; }
// timeline, workload and dashboards: strictly the people you may see
const inMyScope = (t, u = me()) => t.assignee ? canSeePerson(t.assignee, u) : !isStaff(u);
const roleLabel = r => ({ staff: 'Staff', hod: 'HOD', director: 'Director', boss: 'Big boss' }[r] || r);

// ===== activity & audit =====
function log(text, dept, who = S.session) { S.activity.unshift({ t: Date.now(), who, text, dept }); S.activity = S.activity.slice(0, 120); }
function audit(text, who = S.session) { S.audit.unshift({ t: Date.now(), who, text }); }

// ===== approval engine =====
function resolveStep(st, r) {
  const dep = v => v === '$to' ? r.toDept : v === '$from' ? r.fromDept : v === '$new' ? r.fields.dept : v;
  switch (st.kind) {
    case 'reqHOD': return hodOf(r.fromDept) || directorOf(r.fromDept);
    case 'hod': return hodOf(dep(st.dept));
    case 'director': return directorOf(dep(st.dept));
    case 'user': return st.user;
    case 'sysadmin': return sysadmin();
  }
}
function whenOk(cond, r) {
  if (!cond) return true;
  const m = cond.match(/^(\w+)>(\d+)$/); if (m) return Number(r.fields[m[1]] || 0) > Number(m[2]);
  return true;
}
function routeFor(typeId, fields, from, to) {
  const c = CAT[typeId], u = U(from);
  const r = { toDept: to || c.to, fromDept: u.dept, fields, from };
  const steps = [];
  for (const st of c.route) {
    if (!whenOk(st.when, r)) continue;
    const ap = resolveStep(st, r);
    if (!ap) continue;
    const skip = ap === from || (st.kind === 'reqHOD' && (u.role === 'director' || u.role === 'boss'));
    steps.push({ label: st.label, kind: st.kind, approver: ap, assign: !!st.assign, status: skip ? 'skipped' : 'pending', at: null, note: skip ? 'Auto: you are this approver' : '' });
  }
  return steps;
}
function createRequest(typeId, fields, from = S.session, opts = {}) {
  const c = CAT[typeId], u = U(from);
  const PFX = { 'design-request': 'DR', 'design-revision': 'DR', 'data-report': 'DT', 'it-bug': 'BUG', 'it-feature': 'FTR', 'it-access': 'ITR', 'acc-expense': 'EXP', 'acc-edit': 'EDT', 'hr-newhire': 'HIR', 'hr-leave': 'LV', 'mkt-support': 'MKT', 'prod-idea': 'PRD', 'crm-list': 'CRM' };
  const r = { id: (opts.prefix || PFX[c.id] || 'REQ') + '-' + (1000 + S.seq++), type: typeId, title: fields.title || c.name, from, fromDept: u.dept, toDept: opts.to || c.to,
    fields, steps: routeFor(typeId, fields, from, opts.to), status: 'pending', created: opts.created || Date.now(), messages: [], taskId: null, assignee: null };
  S.requests.unshift(r);
  nextStep(r, true);
  if (!opts.silent) { log(`raised <b>${esc(r.title)}</b> to ${r.toDept}`, r.toDept, from); }
  return r;
}
function curStep(r) { return r.steps.find(s => s.status === 'pending'); }
// Label written for whoever is looking: the requester sees "Your HOD", everyone else sees "Marketing HOD".
function stepLabel(r, st) { if (!st) return ''; if (st.kind !== 'reqHOD' && st.label !== 'Your HOD') return st.label; return S.session === r.from ? 'Your HOD' : (U(st.approver)?.role === 'director' ? r.fromDept + ' Director' : r.fromDept + ' HOD'); }
function nextStep(r, initial) {
  if (r.status !== 'pending') return;
  if (!curStep(r)) finalize(r);
}
function decide(r, decision, note = '', extra = {}) {
  const st = curStep(r); if (!st) return;
  st.status = decision; st.at = Date.now(); st.note = note; st.by = S.session;
  if (extra.assignee) r.assignee = extra.assignee;
  if (extra.board) { r.board = extra.board; r.list = extra.list; }
  if (decision === 'rejected') {
    if (r.type === 'it-sprint' && r.fields.kind === 'plan' && SP(r.fields.sprintId)) SP(r.fields.sprintId).status = 'draft';
    r.status = 'rejected';
    log(`rejected <b>${esc(r.title)}</b>${note ? ': “' + esc(note) + '”' : ''}`, r.toDept);
  } else {
    log(`approved <b>${esc(r.title)}</b> (${esc(st.label)})`, r.toDept);
    nextStep(r);
  }
  audit(`${decision === 'rejected' ? 'Rejected' : 'Approved'} ${r.id} · ${st.label}`);
}
function finalize(r) {
  const c = CAT[r.type];
  r.status = 'approved';
  if (c.makes === 'task') {
    const t = newTask(Object.assign({ dept: r.toDept, title: r.title, assignee: r.assignee || hodOf(r.toDept), by: r.steps.filter(s => s.assign).pop()?.approver || hodOf(r.toDept), due: r.fields.needed || dd(5),
      prio: r.fields.priority || r.fields.severity || 'Medium', requestId: r.id, desc: r.fields.brief || '', tags: [] }, r.toDept === 'IT' && r.type !== 'it-access' ? { type: r.type === 'it-bug' ? 'bug' : 'story', points: r.type === 'it-bug' ? 2 : 5 } : {}));
    if (r.toDept === 'IT') { t.sprint = null; if (r.type === 'it-access') t.tech = true; }
    if (r.toDept === 'Design') { t.board = r.board || (typeof suggestBoard === 'function' && S.boards.some(b => b.dept === 'Design') ? suggestBoard(r)[0] : (S.boards.find(b => b.dept === 'Design') || {}).id); const bl = S.boards.find(b => b.id === t.board)?.lists.find(l => l.id === r.list); if (bl) { t.list = bl.id; t.status = bl.role; if (bl.who) t.assignee = bl.who; else if (bl.role === 'todo' && !r.assignee) t.assignee = null; } t.cf = { vendor: r.fields.vendor || '', sizes: r.fields.sizes || '' }; t.labels = [r.fromDept === 'Marketing' ? 'Vendor' : 'Internal'].concat(r.fields.priority === 'High' ? ['Urgent'] : []); }
    if (r.toDept === 'Data') t.space = 'ana';
    r.taskId = t.id; r.status = 'in_progress';
  } else if (c.makes === 'revision') {
    const o = R(r.fields.orig), t = o && T(o.taskId);
    if (t) {
      const b = S.boards.find(x => x.id === t.board), l = b && (b.lists.find(x => x.role === 'doing' && x.who === t.assignee) || b.lists.find(x => x.role === 'doing'));
      if (l) t.list = l.id; t.status = 'doing'; if (r.fields.needed) t.due = r.fields.needed;
      t.comments.push({ by: r.from, text: `Revision requested (${r.id}): ${r.title}${r.fields.brief ? ' · ' + r.fields.brief : ''}`, t: Date.now() });
      t.revisions = (t.revisions || 0) + 1; r.taskId = t.id; r.assignee = t.assignee; r.status = 'in_progress'; if (o.status === 'done') o.status = 'in_progress';
      log(`asked <b>${esc(nm(t.assignee))}</b> to revise <b>${esc(t.title)}</b>`, 'Design', r.from);
    } else r.status = 'rejected';
  } else if (c.makes === 'payment') {
    S.payments.unshift({ id: 'PAY-' + (700 + S.seq++), requestId: r.id, desc: r.title, amount: Number(r.fields.amount), method: r.fields.method, payee: r.fields.payee, company: r.fields.company, dept: r.fromDept, etype: r.fields.etype, invoice: r.fields.invoice, approved: dd(0), status: 'awaiting', paid: null, coding: null });
    r.status = 'approved';
    log(`queued payment <b>${esc(r.title)}</b> for the cashier`, 'Account');
  } else if (c.makes === 'sheetedit') {
    r.status = 'approved';
  } else if (c.makes === 'hire') {
    S.hires.unshift({ id: uid('HIRE'), role: r.title, dept: r.fromDept, by: r.from, stage: 'approved', requestId: r.id, applied: 0, interviews: 0 });
    r.status = 'done';
  } else if (c.makes === 'leave') {
    S.leaves.push({ who: r.from, from: r.fields.from, until: r.fields.until, type: r.title });
    r.status = 'done';
  } else if (c.makes === 'account') {
    const f = r.fields, n = S.users.filter(u => /^EMP-\d+$/.test(u.empId)).length + 1;
    const empId = 'EMP-' + String(S.users.length + 1).padStart(4, '0');
    const temp = tempPassword();
    const id = (f.name.split(/\s+/).map(w => w[0]).join('') + Math.random().toString(36).slice(2, 4)).toUpperCase().slice(0, 4);
    S.users.push({ id, name: f.name, dept: f.dept, title: f.jobTitle, role: f.role, perms: f.perms || [], c: pick(['#0EA5A4', '#8B5CF6', '#F59E0B', '#3B82F6', '#EC4899']), to: f.reportsTo, empId, password: temp, mustChange: true, status: 'active', fails: 0, created: Date.now(), hodOf: f.role === 'hod' ? f.dept : undefined });
    r.slip = { empId, temp, shown: false, userId: id };
    r.status = 'done';
    const j = S.joiners.find(x => x.accountReq === r.id); if (j) { j.userId = id; }
    audit(`Account ${empId} created for ${f.name} (${roleLabel(f.role)}, ${f.dept})`);
    log(`activated login <b>${esc(empId)}</b> for ${esc(f.name)}`, 'HR');
  } else if (c.makes === 'role') {
    const u = U(r.fields.userId); if (u) { u.role = r.fields.role; u.title = r.fields.jobTitle || u.title; if (r.fields.role === 'hod') u.hodOf = u.dept; else delete u.hodOf; }
    audit(`Role of ${nm(r.fields.userId)} changed to ${roleLabel(r.fields.role)}`);
    r.status = 'done';
  } else if (c.makes === 'sprint') {
    const sp = SP(r.fields.sprintId);
    if (r.fields.kind === 'plan' && sp) { sp.status = 'approved'; sp.by = r.steps[r.steps.length - 1].approver; }
    if (r.fields.kind === 'scope') { const t = T(r.fields.taskId); if (t) t.sprint = r.fields.sprintId; }
    r.status = 'done';
  }
}
function tempPassword() {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let s = ''; try { const b = new Uint32Array(10); crypto.getRandomValues(b); b.forEach(x => s += a[x % a.length]); } catch (e) { for (let i = 0; i < 10; i++) s += pick(a.split('')); }
  return s;
}
function reqStatus(r) {
  if (r.status === 'pending') { const s = curStep(r); return ['Waiting: ' + stepLabel(r, s) + ' · ' + nm(s.approver), 'amber']; }
  if (r.status === 'rejected') return ['Rejected', 'red'];
  if (r.status === 'done') return ['Done', 'green'];
  if (r.status === 'approved') { if (r.type === 'acc-expense') { const p = S.payments.find(p => p.requestId === r.id); return p && p.status !== 'awaiting' ? ['Paid', 'green'] : ['Awaiting payment', 'teal']; } return ['Approved', 'green']; }
  const t = T(r.taskId);
  if (t && t.status === 'review') return ['Your review', 'pink'];
  if (t && t.status === 'done') return ['Done', 'green'];
  return ['In progress', 'blue'];
}
const SP = id => S.sprints.find(s => s.id == id);
const sprintDept = s => s.dept || 'IT';
const sprintsOf = d => S.sprints.filter(s => sprintDept(s) === d);
const activeSprint = (d = 'IT') => S.sprints.find(s => sprintDept(s) === d && s.status === 'active');
const spaceDept = s => s.dept || 'Data';
const spacesOf = d => S.spaces.filter(s => spaceDept(s) === d);
const spaceOfTask = t => { const ss = spacesOf(t.dept); return (ss.find(s => s.id === t.space) || ss[0] || {}).id; };
const styleOf = (d, u = me()) => ((u && S.styles?.[u.id]) || {})[d] || DEFAULT_STYLE[d] || 'trello';
const sprintPts = id => { const ts = S.tasks.filter(t => t.sprint == id); return [ts.filter(t => t.status === 'done').reduce((a, t) => a + (t.points || 0), 0), ts.reduce((a, t) => a + (t.points || 0), 0)]; };
function readImage(file, max = 1000) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .82)); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}
const pendingFor = id => S.requests.filter(r => r.status === 'pending' && curStep(r)?.approver === id);

// ===== tasks =====
// Trello lists for a new workspace: Design keeps a list per designer; other teams get one list per status
function deptLists(dept) { return dept === 'Design' ? defaultLists(dept) : BOARDS[dept].map(([role, name, c]) => ({ id: uid('l'), name, role, c })); }
function defaultLists(dept) {
  return [{ id: uid('l'), name: 'To do', role: 'todo', c: '#94A3B8' }].concat(members(dept).map(m => ({ id: uid('l'), name: 'In progress', role: 'doing', who: m.id, c: m.c }))).concat([{ id: uid('l'), name: 'On hold', role: 'hold', c: '#64748B' }, { id: uid('l'), name: 'Requester review', role: 'review', c: '#8B5CF6' }, { id: uid('l'), name: 'Done', role: 'done', c: '#10B981' }]);
}
function artURL(title, sub, colors, w = 640) {
  try { const c = document.createElement('canvas'); c.width = w; c.height = w; const g = c.getContext('2d'); const [a, b] = colors.split(','); const gr = g.createLinearGradient(0, 0, w, w); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(w * .82, w * .14, w * .34, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${w * .1}px Inter, Arial, sans-serif`; title.split('|').forEach((l, i) => g.fillText(l, w * .08, w * .22 + i * w * .1));
    g.font = `600 ${w * .035}px Inter, Arial, sans-serif`; g.fillText(sub, w * .085, w * .48); g.fillStyle = '#fff'; g.fillRect(w * .08, w * .7, w * .32, w * .14); g.fillStyle = b; g.font = `900 ${w * .07}px Inter, Arial, sans-serif`; g.fillText('RM 59', w * .11, w * .8); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(w * .6, w * .52, w * .3, w * .36);
    return c.toDataURL('image/jpeg', .78); } catch (e) { return ''; }
}
function newTask(o) {
  const t = Object.assign({ id: (o.dept || 'T').slice(0, 2).toUpperCase() + '-' + (300 + S.seq++), status: FIRST_ACTIVE[o.dept] || 'todo', start: dd(0), due: dd(5), prio: 'Medium', tags: [], check: [], comments: [], desc: '', created: Date.now() }, o);
  if (t.points == null) t.points = { Urgent: 5, High: 5, Medium: 3, Low: 2 }[t.prio] || 3;
  S.tasks.unshift(t);
  return t;
}
function moveTask(t, status) {
  const old = t.status; if (old === status) return;
  t.status = status;
  const col = (BOARDS[t.dept] || []).find(c => c[0] === status);
  log(`moved <b>${esc(t.title)}</b> to ${col ? col[1] : status}`, t.dept);
  const r = t.requestId && R(t.requestId);
  if (r) { if (status === 'done') r.status = 'done'; else if (r.status === 'done') r.status = 'in_progress'; }
}
const openTasks = (d, who) => S.tasks.filter(t => (!d || t.dept === d) && (!who || t.assignee === who) && t.status !== 'done' && t.status !== 'idea' && t.status !== 'backlog');
const overdue = t => t.status !== 'done' && t.due && daysFrom(t.due) < 0;

// ===== seed data =====
function seed() {
  S = { v: VERSION, seq: 1, session: null, users: [], requests: [], tasks: [], activity: [], audit: [], payments: [], hires: [], leaves: [], joiners: [], chats: {}, readChat: {},
    boards: [], sprints: [{ id: 22, name: 'Sprint 22', goal: 'Cart API v2', start: dd(-37), end: dd(-24), status: 'completed', by: 'PW', hist: [45, 47] }, { id: 23, name: 'Sprint 23', goal: 'Promo engine + receipts', start: dd(-23), end: dd(-10), status: 'completed', by: 'PW', hist: [52, 55] }, { id: 24, name: 'Sprint 24', goal: 'Payment flow v2 + bug clean-up', start: dd(-9), end: dd(4), status: 'active', by: 'PW' }, { id: 25, name: 'Sprint 25', goal: 'Refunds + vendor portal', start: dd(5), end: dd(18), status: 'draft', by: null }],
    cardTpl: { Design: { fields: [['vendor', 'Vendor / client', 'text'], ['sizes', 'Sizes', 'text'], ['platform', 'Platform', 'select', ['Instagram', 'Facebook', 'Print', 'Web', 'Email']]], labels: [['Urgent', '#DC2626'], ['Vendor', '#F59E0B'], ['Internal', '#64748B'], ['Branding', '#8B5CF6'], ['Social', '#3B82F6'], ['Print', '#16A34A']] } }, reads: {},
    spaces: [{ id: 'eng', name: 'Data Engineering', c: '#0EA5A4', icon: 'Server', members: ['LK', 'XS', 'RT', 'LJ'], setup: 'Sprint board' }, { id: 'ana', name: 'Data Analytics', c: '#8B5CF6', icon: 'ChartColumn', members: ['LK', 'LY', 'XS', 'LJ'], setup: 'Triage table' }],
    policy: { staffBoards: true }, rules: [], budgets: {}, batches: [], sheets: {}, workflows: [], proofs: [] };
  SEED_USERS.forEach(([id, name, dept, title, role, o], i) => S.users.push({ id, name, dept, title, role, perms: o.perms || [], branch: o.branch, primary: !!o.primary, hodOf: o.hodOf, c: o.c, to: o.to,
    empId: 'EMP-' + String(i + 1).padStart(4, '0'), password: DEMO_PASSWORD, mustChange: false, status: 'active', fails: 0, created: Date.now() - 300 * DAY, lastLogin: Date.now() - Math.random() * 3 * DAY }));

  S.boards = [{ id: 'b-vendor', dept: 'Design', name: 'Vendor campaigns', c: '#F59E0B', icon: 'Store', inbox: true, lists: defaultLists('Design') }, { id: 'b-brand', dept: 'Design', name: 'Branding', c: '#8B5CF6', icon: 'Palette', lists: defaultLists('Design') }, { id: 'b-web', dept: 'Design', name: 'Website & app', c: '#3B82F6', icon: 'Globe', lists: defaultLists('Design') }];
  const T0 = (o) => newTask(o);
  // Design
  T0({ dept: 'Design', title: 'Menu redesign – 4 pages', assignee: 'VL', by: 'SL', due: dd(-1), start: dd(-4), prio: 'Medium', labels: ['Vendor', 'Print'], cf: { vendor: 'Brew Corner', platform: 'Print' }, cover: { kind: 'grad', v: COVERS[0], text: 'MENU' }, check: [[1, 'Cover'], [0, 'Inner pages'], [0, 'Print file']] });
  T0({ dept: 'Design', title: 'Website hero refresh', assignee: 'GC', by: 'SL', due: dd(7), start: dd(3), prio: 'Low', labels: ['Internal'], cf: { platform: 'Web' } });
  T0({ dept: 'Design', title: 'Brand guide v4 – icons', assignee: 'SL', by: 'SL', due: dd(10), start: dd(2), prio: 'Medium', labels: ['Branding'], cover: { kind: 'grad', v: COVERS[1], text: 'BRAND v4' }, check: [[0, 'Icon grid'], [0, '48 icons'], [0, 'Export set']] });
  T0({ dept: 'Design', title: 'Packaging mock-up v2', assignee: 'VL', by: 'SL', due: dd(3), start: dd(-2), status: 'doing', prio: 'Medium', labels: ['Vendor', 'Print'], cf: { vendor: 'Morning Bakery', platform: 'Print' }, cover: { kind: 'grad', v: COVERS[4], text: 'PACK' }, check: [[1, 'Front'], [0, 'Back'], [0, '3D mock']] });
  T0({ dept: 'Design', title: 'Merdeka promo set', assignee: 'GC', by: 'SL', due: dd(-8), start: dd(-14), status: 'done', labels: ['Vendor', 'Social'], cover: { kind: 'grad', v: COVERS[3], text: 'MERDEKA' } });
  // Data
  T0({ dept: 'Data', space: 'eng', title: 'Refresh risk model', assignee: 'RT', by: 'LK', due: dd(6), status: 'backlog', prio: 'High' });
  T0({ dept: 'Data', space: 'eng', title: 'Load voucher events', assignee: 'XS', by: 'LK', due: dd(1), start: dd(-1), status: 'ready', prio: 'High' });
  T0({ dept: 'Data', space: 'eng', title: 'Build churn pipeline', assignee: 'XS', by: 'LK', due: dd(2), start: dd(-3), status: 'doing', prio: 'High', check: [[1, 'Source tables'], [1, 'Transform'], [0, 'Schedule']] });
  T0({ dept: 'Data', space: 'eng', title: 'CRM feed approval', assignee: 'RT', by: 'LK', due: dd(-1), start: dd(-3), status: 'blocked', prio: 'Urgent', desc: 'Waiting for CRM to confirm field list.' });
  T0({ dept: 'Data', space: 'ana', title: 'Monthly spend dashboards', assignee: 'LJ', by: 'LK', due: dd(5), start: dd(0), status: 'review', prio: 'Medium' });
  T0({ dept: 'Data', space: 'ana', title: 'Validate return events', assignee: 'RT', by: 'LK', due: dd(6), start: dd(2), status: 'ready', prio: 'Normal' });
  T0({ dept: 'Data', space: 'eng', title: 'Daily snapshot schedule', assignee: 'LJ', by: 'LK', due: dd(-3), start: dd(-7), status: 'done' });
  // IT sprint
  const it = (title, a, st, pts, type, o = {}) => T0(Object.assign({ dept: 'IT', title, assignee: a, by: 'JH', status: st, points: pts, type, sprint: 24, due: dd(4), start: dd(-9) }, o));
  it('Save card for next payment', 'PK', 'todo', 5, 'story', { tags: ['Product'] });
  it('Payment timeout handling', 'BS', 'todo', 3, 'story');
  it('New checkout page', 'GY', 'doing', 8, 'story', { prio: 'High', tags: ['Product'] });
  it('Payment gateway webhook', 'CJ', 'doing', 5, 'story');
  it('Order status emails', 'PK', 'code', 3, 'story');
  it('Checkout UI polish', 'FY', 'code', 2, 'task', { tags: ['UI/UX'] });
  it('Promo code engine', 'NS', 'qa', 5, 'story', { qa: 'NS', check: [[1, 'Single code'], [1, 'Expired code'], [0, 'Two codes'], [0, 'Min spend']] });
  it('Receipt PDF', 'OL', 'qa', 3, 'story', { qa: 'OL' });
  it('Cart API v2', 'GY', 'done', 8, 'story');
  it('Crash on iOS share', 'RL', 'done', 2, 'bug');
  it('Upgrade payment SDK', 'CJ', 'todo', 5, 'task', { sprint: 25 });
  it('Refund request screen', 'FY', 'todo', 3, 'story', { sprint: 25, tags: ['Product'] });
  it('Export orders to Account sheet', 'PK', 'todo', 3, 'task', { sprint: null });
  it('Slow search on orders page', 'BS', 'todo', 2, 'bug', { sprint: null, tags: ['CRM'] });
  T0({ dept: 'IT', title: 'Second monitor – Gwen Choo', assignee: null, by: 'JH', status: 'todo', tech: true, due: dd(5), check: [[0, 'Reserve monitor'], [0, 'Install']] });
  T0({ dept: 'IT', title: 'Office printer jam – level 3', assignee: 'RL', by: 'JH', status: 'doing', tech: true, due: dd(0), prio: 'High' });
  // Marketing
  const mk = (title, a, v, st, due, o = {}) => T0(Object.assign({ dept: 'Marketing', title, assignee: a, by: 'VW', vendor: v, status: st, due }, o));
  mk('Run Facebook ads – 11.11', 'IA', 'Morning Bakery', 'doing', dd(-2));
  mk('Send performance recap to vendor', 'JT', 'Morning Bakery', 'todo', dd(10));
  mk('Vendor meeting – December plan', 'VW', 'Morning Bakery', 'todo', dd(13));
  mk('Collect product samples', 'JT', 'Morning Bakery', 'done', dd(-5));
  mk('Gift set launch plan', 'IA', 'Petal Skincare', 'doing', dd(8));
  mk('12.12 deals listing', 'JT', 'Volt Gadgets', 'todo', dd(14));
  mk('Xmas menu photoshoot', 'IA', 'Brew Corner', 'waiting', dd(6));
  mk('Renewal proposal', 'VW', 'Bay Holidays', 'todo', dd(20));
  // Product
  const pr = (title, a, st, due, o = {}) => T0(Object.assign({ dept: 'Product', title, assignee: a, by: 'ET', status: st, due }, o));
  pr('Loyalty points v2', 'BM', 'idea', dd(60), { votes: 7, tags: ['CRM'] });
  pr('Vendor self-service portal', 'ET', 'idea', dd(90), { votes: 4, tags: ['Marketing'] });
  pr('Gift cards', 'BM', 'idea', dd(120), { votes: 2 });
  pr('Refund flow in app', 'ET', 'todo', dd(45), { theme: 'Payments' });
  pr('Payment flow v2 – spec', 'ET', 'doing', dd(2), { prio: 'High', check: [[1, 'User flow'], [1, 'Edge cases'], [1, 'API needs'], [1, 'Copy'], [1, 'Review IT'], [0, 'Legal'], [0, 'Sign-off']] });
  pr('Save card feature', 'ET', 'withit', dd(4), { it: 'Save card for next payment' });
  pr('New checkout page', 'BM', 'withit', dd(4), { it: 'New checkout page' });
  pr('Cart API v2', 'ET', 'done', dd(-6));
  // CRM / HR / Account internal
  T0({ dept: 'CRM', title: 'Customer feedback survey – Q4', assignee: 'SW', by: 'SW', due: dd(15), segment: 'Active users · 22,400' });
  T0({ dept: 'CRM', title: 'Share top complaints with Product', assignee: 'CC', by: 'SW', due: dd(12), segment: 'Support tickets · 136' });
  T0({ dept: 'CRM', title: 'Win-back campaign for churned users', assignee: 'SW', by: 'SW', due: dd(6), status: 'doing', segment: 'Inactive since Oct · 1,240' });
  T0({ dept: 'CRM', title: 'Loyalty tier clean-up', assignee: 'SW', by: 'SW', due: dd(-8), status: 'done', segment: 'All members' });
  T0({ dept: 'HR', title: 'Payroll inputs to Account', assignee: 'LC', by: 'SA', due: dd(4), prio: 'High' });
  T0({ dept: 'HR', title: 'Year-end dinner RSVP list', assignee: 'LC', by: 'SA', due: dd(8) });
  T0({ dept: 'HR', title: 'Monthly leave report to directors', assignee: 'LC', by: 'SA', due: dd(10), status: 'doing' });
  T0({ dept: 'Account', title: 'November month-end close', assignee: 'ES', by: 'CH', due: dd(10), status: 'doing' });
  T0({ dept: 'Account', title: 'Reconcile petty cash', assignee: 'KW', by: 'CH', due: dd(2) });

  // requests that flow between departments
  const mkReq = (type, from, fields, approve = 0, hoursAgo = 3, extra = {}) => {
    const r = createRequest(type, fields, from, { silent: true, created: Date.now() - hoursAgo * 36e5 });
    for (let i = 0; i < approve; i++) { const st = curStep(r); if (!st) break; S.session = st.approver; decide(r, 'approved', '', st.assign ? { assignee: extra.assignee } : {}); }
    S.session = null; return r;
  };
  mkReq('design-request', 'JT', { title: 'Vendor banner – 11.11 promo', vendor: 'Morning Bakery', needed: dd(2), sizes: '1080×1080, 1200×628, 1080×1920', priority: 'High', brief: 'Banner for the vendor’s 11.11 campaign. Brand guide and product shots attached.' }, 1, 5);
  mkReq('design-request', 'JT', { title: 'Event backdrop 3m × 2m', vendor: 'Volt Gadgets', needed: dd(-1), sizes: '3m × 2m print', priority: 'High', brief: 'Backdrop for the roadshow stage.' }, 1, 72);
  mkReq('design-request', 'IA', { title: 'Product photo retouch (24 SKUs)', vendor: 'Petal Skincare', needed: dd(6), sizes: 'Square 2000px', priority: 'Medium', brief: 'Retouch and cut-out for 24 products.' }, 0, 6);
  const yk = mkReq('design-request', 'JT', { title: 'Year-end sale key visual', vendor: 'Morning Bakery', needed: dd(1), sizes: 'Key visual + 4 sizes', priority: 'High', brief: 'Main visual for the year-end sale.' }, 2, 96, { assignee: 'GC' });
  const fs = mkReq('design-request', 'JT', { title: 'Flash sale banner set', vendor: 'Petal Skincare', needed: dd(0), sizes: '6 sizes', priority: 'Medium', brief: 'Flash sale set.' }, 2, 120, { assignee: 'GC' });
  T(fs.taskId).status = 'review';
  T(yk.taskId).status = 'doing'; T(yk.taskId).cover = { kind: 'grad', v: COVERS[0], text: 'YEAR-END SALE' }; T(yk.taskId).cf.platform = 'Instagram'; T(yk.taskId).check = [[1, '1080 × 1080'], [1, '1200 × 628'], [0, '1080 × 1920'], [0, 'Export files']];
  mkReq('design-request', 'CC', { title: 'Email header – VIP birthday', vendor: '', needed: dd(8), sizes: '600px email', priority: 'Low', brief: 'Header for birthday email.' }, 1, 20);
  mkReq('data-report', 'ET', { title: 'Sales by vendor – Q4 to date', purpose: 'Vendor review meeting', range: '1 Oct – today', format: 'Excel + chart', needed: dd(6), brief: 'Total sales, orders and returns per vendor, top 20.' }, 1, 3);
  mkReq('data-report', 'JT', { title: 'Campaign ROI dashboard', purpose: 'Weekly campaign review', range: 'All 11.11 campaigns', format: 'Dashboard', needed: dd(8), brief: 'Spend, revenue and ROAS per campaign.' }, 1, 9);
  const ch = mkReq('data-report', 'SW', { title: 'Customer churn list (Oct)', purpose: 'Win-back campaign', range: 'Inactive since 1 Oct', format: 'Excel', needed: dd(2), brief: 'Customer ID, name, email, last order date, lifetime spend, tier.' }, 1, 50, { assignee: 'XS' });
  if (ch.taskId) T(ch.taskId).status = 'doing';
  mkReq('data-report', 'CC', { title: 'VIP customers spend > RM 5k', purpose: 'Birthday voucher list', range: 'Last 12 months', format: 'Excel', needed: dd(5), brief: '' }, 1, 28);
  mkReq('it-bug', 'JT', { title: 'Promo code not working on app', severity: 'High', device: 'Android 15 · app v3.8', brief: '1. Add two promo codes 2. Total is wrong' }, 0, 4);
  const lg = mkReq('it-bug', 'JT', { title: 'Login fails on Android 15', severity: 'High', device: 'Pixel 8 · app v3.8', brief: '1. Install v3.8 2. Log in with Google 3. Session error' }, 1, 100, { assignee: 'JS' });
  if (lg.taskId) { T(lg.taskId).status = 'doing'; T(lg.taskId).qa = 'NS'; T(lg.taskId).sprint = 24; }
  mkReq('it-feature', 'ET', { title: 'Refund API', needed: dd(30), priority: 'High', brief: 'Customers need to request refunds in the app.' }, 2, 30, { assignee: 'GY' });
  mkReq('it-access', 'LK', { title: 'Read-only access to Orders DB for Luke Joseph', needed: dd(1), brief: '' }, 0, 6);
  mkReq('acc-expense', 'IA', { title: 'Morning Bakery – co-op fee for 11.11', amount: 2400, method: 'Bank transfer', payee: 'Morning Bakery Sdn Bhd', company: 'Company A', etype: 'Marketing co-op', invoice: 'SF-2211', brief: 'Co-op fee agreed in the 11.11 contract.' }, 1, 8);
  mkReq('acc-expense', 'JH', { title: 'Laptop – new Junior Exec (Finance)', amount: 4299, method: 'Bank transfer', payee: 'TechHub Sdn Bhd', company: 'Company A', etype: 'Equipment', invoice: 'TH-5521', brief: '' }, 1, 20);
  mkReq('acc-expense', 'GC', { title: 'Stock photo subscription', amount: 1180, method: 'Card reimbursement', payee: 'Stockpix', company: 'Company A', etype: 'Software', invoice: 'INV-842', brief: 'Annual renewal' }, 0, 22);
  mkReq('acc-expense', 'VL', { title: 'Printing – event backdrop', amount: 680, method: 'Bank transfer', payee: 'PrintPro', company: 'Company B', etype: 'Printing', invoice: 'PP-1190', brief: '' }, 0, 2);
  const p1 = mkReq('acc-expense', 'IA', { title: 'Vendor design invoice', amount: 1800, method: 'Bank transfer', payee: 'Studio Oak', company: 'Company A', etype: 'Vendor services', invoice: 'SK-707', brief: '' }, 2, 70);
  const p2 = mkReq('acc-expense', 'BM', { title: 'Field research travel', amount: 450, method: 'Bank transfer', payee: 'Bella Mak', company: 'Company B', etype: 'Travel', invoice: 'RCT-117', brief: '' }, 2, 60);
  const p3 = mkReq('acc-expense', 'LK', { title: 'Analytics subscription', amount: 920, method: 'Card reimbursement', payee: 'MetricHQ', company: 'Company A', etype: 'Software', invoice: 'MH-2033', brief: '' }, 2, 90);
  const pay = id => S.payments.find(p => p.requestId === id);
  if (pay(p3.id)) { Object.assign(pay(p3.id), { status: 'paid', paid: { date: dd(-1), ref: 'BANK-1118', amount: 920 } }); }
  mkReq('acc-edit', 'LC', { title: 'VP-0415', sheet: 'Vendor Payments 2026', field: 'Out (RM)', value: '720.00', brief: 'Price went up after tax.' }, 1, 26);
  mkReq('hr-newhire', 'JH', { title: 'Junior Exec (Dev)', reason: 'Replacement', salary: 'RM 3,500 – 4,200', needed: dd(45), brief: 'Front-end work on the app.' }, 1, 40);
  mkReq('hr-newhire', 'SL', { title: 'Designer (3-month contract)', reason: 'More workload', salary: 'RM 3,000 – 3,600', needed: dd(20), brief: 'Year-end campaign support.' }, 1, 50);
  mkReq('hr-leave', 'VL', { title: 'Annual leave', from: dd(14), until: dd(16), brief: '' }, 1, 30);
  mkReq('hr-leave', 'RT', { title: 'Annual leave', from: dd(38), until: dd(41), brief: '' }, 0, 10);
  mkReq('mkt-support', 'ET', { title: 'Launch post for new checkout', needed: dd(10), brief: 'Social post + email for the new checkout.' }, 1, 12);
  mkReq('crm-list', 'IA', { title: 'Buyers of 11.11 for retargeting', needed: dd(4), brief: 'Customers who bought in 11.11.' }, 1, 7);

  S.hires.push({ id: 'H1', role: 'Senior Exec (Branding)', dept: 'Marketing', by: 'VW', stage: 'approved', applied: 9, interviews: 0 },
    { id: 'H2', role: 'Junior Exec (Data)', dept: 'Data', by: 'LK', stage: 'interview', applied: 14, interviews: 3 },
    { id: 'H3', role: 'QA Executive', dept: 'IT', by: 'JH', stage: 'interview', applied: 22, interviews: 2 },
    { id: 'H4', role: 'Junior Exec (CRM)', dept: 'CRM', by: 'SW', stage: 'offer', applied: 18, interviews: 4 });
  S.leaves.push({ who: 'JT', from: dd(16), until: dd(17), type: 'Medical leave' }, { who: 'ES', from: dd(29), until: dd(33), type: 'Annual leave' }, { who: 'PK', from: dd(19), until: dd(20), type: 'Training' });

  // a new joiner whose login account is going through approval
  S.session = 'LC';
  const acc = createRequest('hr-account', { title: 'Login for Nadia Rahim', name: 'Nadia Rahim', dept: 'Account', jobTitle: 'Junior Executive (Finance)', role: 'staff', reportsTo: 'CH', start: dd(11), perms: [] }, 'LC', { silent: true, prefix: 'ACC', created: Date.now() - 20 * 36e5 });
  S.session = 'CH'; decide(acc, 'approved', 'Role confirmed: staff, Account');
  S.session = null;
  S.joiners.push({ id: 'J1', name: 'Nadia Rahim', title: 'Junior Executive (Finance)', dept: 'Account', start: dd(11), to: 'CH', buddy: 'KW', accountReq: acc.id,
    check: { HR: [[1, 'Offer letter signed'], [1, 'Staff record created'], [0, 'Welcome email sent'], [0, 'Day-one briefing slot']], IT: [[0, 'Laptop reserved'], [0, 'Accounting software'], [0, 'Hand over on day one']], Account: [[0, 'Add to Payroll sheet'], [0, 'Bank details form']], Department: [[1, 'Buddy assigned'], [0, 'First-week plan'], [0, 'Welcome lunch']] } });

  S.rules = [
    { id: 'RL1', name: 'Large payments', cond: 'Amount above RM 2,000', route: ['Requester’s HOD', 'Account check', 'Finance Manager'], active: true },
    { id: 'RL2', name: 'Software subscriptions', cond: 'Expense type = Software', route: ['Requester’s HOD', 'IT Manager (licence check)', 'Account check'], active: true },
    { id: 'RL3', name: 'Company B marketing', cond: 'Company B · Marketing', route: ['Requester’s HOD', 'Account check', 'Director (MKT)'], active: false },
    { id: 'RL4', name: 'Default', cond: 'All other expenses', route: ['Requester’s HOD', 'Account check'], active: true },
  ];
  S.budgets = { Marketing: [80000, 68300], IT: [65000, 57100], Product: [50000, 42200], Data: [35000, 29400], Design: [30000, 21600], HR: [25000, 18400], CRM: [20000, 12800] };
  S.sheets = {
    'Vendor Payments 2026': [['03/11', 'VP-0412', 'IT', 'Cloud server – November', '', 3850], ['05/11', 'VP-0413', 'Marketing', 'Petal Skincare – co-op refund', 1200, ''], ['08/11', 'VP-0414', 'Design', 'Stock photo licence', '', 1180], ['10/11', 'VP-0415', 'HR', 'Job ads – JobStreet', '', 650], ['12/11', 'VP-0416', 'Data', 'BI tool licence', '', 2100], ['14/11', 'VP-0417', 'Product', 'User testing incentives', '', 900]],
    'Petty Cash': [['04/11', 'PC-221', 'HR', 'Office snacks', '', 86], ['11/11', 'PC-222', 'Design', 'Courier', '', 24]],
    'Staff Claims': [['06/11', 'SC-118', 'Marketing', 'Client lunch', '', 142], ['13/11', 'SC-119', 'IT', 'Parking – data centre', '', 30]],
    'Main Ledger': [['01/11', 'ML-001', 'Account', 'Opening balance', 412560, '']],
  };
  S.workflows = [
    { id: 'qa', name: 'QA bug flow', steps: [['start', 'Bug reported', 'Anyone', ''], ['decision', 'Valid bug?', 'QA team', '1 day'], ['approval', 'QA HOD approves', 'Nicole Song', '1 day'], ['task', 'Assign developer', 'IT Manager', '4 hours'], ['task', 'Fix in development', 'Developer', '2 days'], ['task', 'QA retest', 'QA team', '2 days'], ['decision', 'Passed?', 'QA team', ''], ['end', 'Close + notify requester', 'System', '']] },
    { id: 'tech', name: 'Technician · hardware request', steps: [['start', 'Request received', 'Requester', ''], ['approval', 'IT Manager approves', 'Jason Ho', '1 day'], ['task', 'Check stock', 'Technician', '4 hours'], ['task', 'Set up device', 'Technician', '1 day'], ['notify', 'Tell requester it is ready', 'System', ''], ['end', 'Handed over', 'Technician', '']] },
  ];
  S.tasks.filter(t => t.dept === 'Design' && !t.board).forEach(t => t.board = /Brand guide/.test(t.title) ? 'b-brand' : /Website hero/.test(t.title) ? 'b-web' : 'b-vendor');
  const yt = S.tasks.find(t => t.title === 'Year-end sale key visual');
  if (yt) { const C = (n, x, y, by, text, res, min) => ({ n, x, y, by, text, res, t: Date.now() - min * 6e4 });
    yt.files = [{ name: 'key-visual-v1.jpg', v: artURL('YEAR-END|SALE', 'Up to 50% off', '#FDE68A,#F97316'), by: 'GC', t: Date.now() - 50 * 36e5, comments: [C(1, 30, 20, 'JT', 'Too much empty space on the right.', true, 2800)] },
      { name: 'key-visual-v2.jpg', v: artURL('YEAR-END|SALE', 'Up to 60% off', '#FDE68A,#E11D48'), by: 'GC', t: Date.now() - 20 * 36e5, comments: [C(1, 20, 76, 'JT', 'Make the price tag bigger.', true, 1000)] },
      { name: 'key-visual-v3.jpg', v: artURL('YEAR-END|SALE', 'Up to 60% off · 1-31 Dec', '#FCD34D,#DB2777'), by: 'GC', t: Date.now() - 20 * 6e4, comments: [C(1, 46, 18, 'JT', 'Headline could be one line on mobile?', false, 60), C(2, 18, 88, 'IA', 'Please add the vendor logo bottom-left, small.', false, 40)] }];
    Object.assign(yt.files[2].comments[0], { x: 7, y: 11, w: 62, h: 23 }); yt.cover = { kind: 'img', v: yt.files[2].v };
    yt.links = [{ url: 'https://staging.example.com/year-end-sale', label: 'Year-end sale landing page', state: 'Staging', by: 'GC', t: Date.now() - 36e5 }]; }
  const mt = S.tasks.find(t => t.title === 'Merdeka promo set'); if (mt) mt.links = [{ url: 'https://www.example.com/merdeka', label: 'Merdeka promo page', state: 'Live', by: 'GC', t: Date.now() - 9 * DAY }];
  const ft = S.tasks.find(t => t.title === 'Flash sale banner set');
  if (ft) { ft.files = [{ name: 'flash-sale-v3.jpg', v: artURL('FLASH|SALE', 'Today only · Petal Skincare', '#FBCFE8,#7C3AED'), by: 'GC', t: Date.now() - 2 * 36e5, comments: [] }]; ft.cover = { kind: 'img', v: ft.files[0].v }; }
  const M = (by, text, min) => ({ by, text, t: Date.now() + min * 6e4 });
  S.chats = {
    'ch:Design': [M('SL', 'Morning team! The year-end key visual is top priority today.', -200), M('GC', 'v3 is uploaded, waiting for Jerome to review.', -60), M('VL', 'I can take the event backdrop once it is approved.', -35)],
    'ch:Data': [M('LK', 'Reminder: churn list goes to CRM by Friday.', -240), M('XS', 'Validation done, building the sheet now.', -50)],
    'ch:IT': [M('JH', 'Sprint 24 review on Monday 10am.', -300), M('NS', 'Promo code engine: 7 of 10 test cases pass.', -90), M('GY', 'Checkout page will be ready for QA tomorrow.', -40)],
    'ch:Marketing': [M('VW', 'Morning Bakery wants the 11.11 banners by Saturday.', -150), M('JT', 'Design has it in progress.', -70)],
    'ch:Account': [M('CH', 'Month-end close starts on the 28th.', -400)], 'ch:HR': [M('SA', 'Year-end dinner RSVP closes on the 28th.', -500)],
    'ch:Product': [M('ET', 'Refund API is waiting for the Director IT.', -120)], 'ch:CRM': [M('SW', 'Win-back list arrives this week.', -180)],
    'ch:Management': [M('ST', 'Department review on Friday, please check the dashboard.', -600)],
    'GC|SL': [M('GC', 'Can I move the hero refresh to next week?', -45), M('SL', 'Yes, the key visual comes first.', -40)],
    'LK|LY': [M('LY', 'Do you have time to check the sample rows before lunch?', -95), M('LK', 'Yes, I will check the field names and duplicates first.', -80), M('LY', 'I can send the draft today.', -60)],
    'LK|XS': [M('XS', 'Validation is complete for the churn list.', -30)],
  };
  S.campaigns = [
    { id: 'CP1', name: 'Win-back: come back for 15% off', ch: 'Email + SMS', seg: 'Inactive since Oct', n: 1240, launch: dd(11), deps: [['Data', 'Customer list', 'in']], c: '#3B82F6' },
    { id: 'CP2', name: 'VIP birthday – December', ch: 'Email + gift', seg: 'VIP tier', n: 310, launch: dd(11), deps: [['Data', 'VIP list', 'ok'], ['Design', 'Birthday email', 'in'], ['Account', 'Gift vouchers RM 1,500', 'bad']], c: '#EC4899' },
    { id: 'CP3', name: '11.11 thank-you + review ask', ch: 'Email', seg: 'All 11.11 buyers', n: 8920, launch: dd(-5), deps: [['Design', 'Email template', 'ok']], res: [['Opened', '42%'], ['Clicked', '9.6%'], ['Reviews', '612']], c: '#10B981' },
  ];
  // activity
  [['GC', 'uploaded <b>draft v3</b> to Year-end sale key visual', 'Design', 20], ['JT', 'commented on <b>Vendor banner – 11.11 promo</b>', 'Design', 60], ['VW', 'approved <b>Vendor banner – 11.11 promo</b>', 'Marketing', 120], ['XS', 'finished validation for <b>Customer churn list</b>', 'Data', 150], ['GY', 'moved <b>New checkout page</b> to In development', 'IT', 200], ['ES', 'posted <b>VP-0417</b> to Vendor Payments 2026', 'Account', 260], ['LC', 'sent the offer for <b>Junior Exec (CRM)</b>', 'HR', 400]]
    .forEach(([w, t, d, m]) => S.activity.push({ t: Date.now() - m * 6e4, who: w, text: t, dept: d }));
  S.activity.sort((a, b) => b.t - a.t);
  audit('System seeded with the company org chart', 'PW');
  return S;
}

// ===== UI helpers =====
const av = (id, s = 28) => { const u = U(id); if (!u) return `<span class="av" style="width:${s}px;height:${s}px;background:var(--mute2);font-size:${Math.round(s * .38)}px">?</span>`; const ini = u.id.length <= 2 ? u.id : u.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2); return `<span class="av" title="${esc(u.name)}" style="width:${s}px;height:${s}px;font-size:${Math.round(s * .38)}px;background:linear-gradient(135deg,${u.c},color-mix(in srgb,${u.c} 60%,#fff))">${esc(ini)}</span>`; };
const avs = (ids, s = 22) => `<span class="avs">${ids.filter(Boolean).map(i => av(i, s)).join('')}</span>`;
const who = (id, sub = '', s = 28) => `<span class="who">${av(id, s)}<span style="min-width:0"><b>${esc(nm(id))}</b>${sub ? `<small>${sub}</small>` : ''}</span></span>`;
const TONE = { gray: 'var(--mute)', blue: 'var(--info)', green: 'var(--ok)', amber: 'var(--warn)', red: 'var(--bad)', purple: 'var(--violet)', teal: 'var(--teal)', pink: 'var(--accent)' };
const pill = (t, tone = 'gray', dot) => `<span class="pill" style="--c:${TONE[tone] || tone}">${dot ? '<i></i>' : ''}${t}</span>`;
const dpill = d => `<span class="pill" style="--c:${DEPTS[d]?.c || 'var(--mute)'}"><i></i>${esc(d)}</span>`;
const meter = (p, c) => `<div class="meter"><i style="width:${Math.max(0, Math.min(100, p))}%;${c ? 'background:' + c : ''}"></i></div>`;
const kpi = (label, v, d, tone, icon, c) => `<div class="card kpi"><div class="kpi-h"><span>${label}</span><span class="kpi-ic" style="--c:${c || 'var(--teal)'}">${ic(icon, 16)}</span></div><div class="kpi-v">${v}</div>${d ? `<div class="kpi-d" style="color:color-mix(in srgb,${TONE[tone] || 'var(--mute)'} 85%,var(--ink))">${d}</div>` : ''}</div>`;
const dueTone = s => { if (!s) return ''; const n = daysFrom(s); return n < 0 ? 'red' : n <= 2 ? 'amber' : ''; };
const dueTxt = s => { if (!s) return ''; const n = daysFrom(s); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : fmtD(s); };
const chk = (on, text, data) => `<button class="chk ${on ? 'on' : ''}" ${data || ''}><span class="box">${on ? ic('Check', 12) : ''}</span><span>${esc(text)}</span></button>`;
const empty = (icon, text, sub = '') => `<div class="empty">${ic(icon, 28)}<b>${text}</b>${sub ? `<span class="small">${sub}</span>` : ''}</div>`;
function field(id, label, type = 'text', opts = {}) {
  const v = esc(opts.value ?? ''), req = opts.req ? ' <b>*</b>' : '', cls = opts.full ? 'fld full' : 'fld';
  let ctl;
  if (type === 'textarea') ctl = `<textarea class="inp" id="${id}" name="${id}" ${opts.req ? 'required' : ''} placeholder="${esc(opts.ph || '')}">${v}</textarea>`;
  else if (type === 'select') ctl = `<select class="inp" id="${id}" name="${id}" ${opts.req ? 'required' : ''}>${(opts.options || []).map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(opts.value ?? '') ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
  else ctl = `<input class="inp" id="${id}" name="${id}" type="${type}" value="${v}" ${opts.req ? 'required' : ''} ${type === 'number' ? 'step="0.01" min="0"' : ''} placeholder="${esc(opts.ph || '')}" autocomplete="off">`;
  return `<div class="${cls}"><label for="${id}">${esc(label)}${req}</label>${ctl}${opts.hint ? `<span class="hint">${opts.hint}</span>` : ''}</div>`;
}
const formData = f => Object.fromEntries(new FormData(f).entries());

// toast / modal / drawer
let toastT;
function toast(msg) { const t = $('#toast'); t.innerHTML = `<span class="ok">${ic('Check', 12)}</span><span>${msg}</span>`; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3000); }
function modal(html, onMount, cls = '') {
  closeModal();
  const w = document.createElement('div'); w.className = 'modal-wrap'; w.id = 'modal';
  w.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-close]')) closeModal(); });
  document.body.appendChild(w); onMount && onMount(w.firstElementChild);
  const f = w.querySelector('input,select,textarea,button'); f && f.focus();
}
function closeModal() { $('#modal')?.remove(); }
function drawer(html, onMount) {
  closeDrawer();
  const w = document.createElement('div'); w.className = 'scrim'; w.id = 'drawer';
  w.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true">${html}</aside>`;
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-xd]')) closeDrawer(); });
  document.body.appendChild(w); onMount && onMount(w.firstElementChild);
}
function closeDrawer() { $('#drawer')?.remove(); }
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#modal')) closeModal(); else if ($('#drawer')) closeDrawer(); else if ($('.ai-panel')) toggleAI(false); } });

// ===== charts (SVG, token colours) =====
function bars(data, { h = 160, color = 'var(--teal)', fmt = v => v } = {}) {
  const W = 600, m = Math.max(...data.map(d => d[1]), 1) * 1.15, bw = (W - 40) / data.length;
  let s = `<svg viewBox="0 0 ${W} ${h + 26}" width="100%" role="img" style="display:block;max-width:100%">`;
  [0, .5, 1].forEach(f => { const y = 6 + (h - 6) * (1 - f); s += `<line x1="34" x2="${W}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="28" y="${y + 4}" font-size="11" fill="var(--mute)" text-anchor="end">${fmt(Math.round(m * f))}</text>`; });
  data.forEach(([l, v, c], i) => { const x = 40 + i * bw + bw * .18, w = bw * .64, hh = (h - 6) * v / m; s += `<rect x="${x}" y="${h - hh}" width="${w}" height="${hh}" rx="4" fill="${c || color}"><title>${esc(l)}: ${fmt(v)}</title></rect><text x="${x + w / 2}" y="${h + 17}" font-size="11" fill="var(--mute)" text-anchor="middle">${esc(l)}</text>`; });
  return s + '</svg>';
}
function lines(series, labels, { h = 180, max } = {}) {
  const W = 640, m = max || Math.max(...series.flatMap(s => s.d)) * 1.15, n = labels.length, sx = (W - 44) / (n - 1);
  let s = `<svg viewBox="0 0 ${W} ${h + 26}" width="100%" role="img" style="display:block;max-width:100%">`;
  [0, .5, 1].forEach(f => { const y = 6 + (h - 6) * (1 - f); s += `<line x1="36" x2="${W}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="30" y="${y + 4}" font-size="11" fill="var(--mute)" text-anchor="end">${m > 10 ? Math.round(m * f) : Math.round(m * f * 10) / 10}</text>`; });
  series.forEach(se => {
    const pts = se.d.map((v, j) => [40 + j * sx, h - (h - 6) * v / m]);
    const d = pts.map((p, j) => (j ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    if (se.fill) s += `<path d="${d} L${pts[pts.length - 1][0]},${h} L${pts[0][0]},${h} Z" fill="${se.c}" opacity=".12"/>`;
    s += `<path d="${d}" fill="none" stroke="${se.c}" stroke-width="2.5" ${se.dash ? 'stroke-dasharray="6 5"' : ''} stroke-linejoin="round"/>`;
    if (!se.dash) { const p = pts[pts.length - 1]; s += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--surface)" stroke="${se.c}" stroke-width="2.5"/>`; }
  });
  labels.forEach((l, j) => { s += `<text x="${40 + j * sx}" y="${h + 17}" font-size="11" fill="var(--mute)" text-anchor="middle">${esc(l)}</text>`; });
  return s + '</svg>';
}
function donut(segs, center, sub, size = 150) {
  const th = 20, r = (size - th) / 2, C = 2 * Math.PI * r, tot = segs.reduce((a, s) => a + s[1], 0) || 1;
  let off = 0, s = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" style="flex-shrink:0"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--sunken)" stroke-width="${th}"/>`;
  segs.forEach(([, v, c]) => { const l = C * v / tot; if (v) s += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${c}" stroke-width="${th}" stroke-dasharray="${Math.max(l - 2, 0)} ${C - l + 2}" stroke-dashoffset="${-off}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`; off += l; });
  return s + `<text x="50%" y="${size / 2 + 3}" text-anchor="middle" font-size="24" font-weight="800" fill="var(--ink)">${center}</text><text x="50%" y="${size / 2 + 21}" text-anchor="middle" font-size="11" fill="var(--mute)">${sub}</text></svg>`;
}
const legend = items => `<div style="display:flex;flex-direction:column;gap:7px;font-size:12.5px;flex:1;min-width:0">${items.map(([l, c, v]) => `<div style="display:flex;align-items:center;gap:8px"><i style="width:10px;height:10px;border-radius:3px;background:${c};flex-shrink:0"></i><span>${esc(l)}</span>${v !== undefined ? `<b style="margin-left:auto" class="tnum">${v}</b>` : ''}</div>`).join('')}</div>`;
const spark = (d, c) => { const W = 80, H = 24, m = Math.max(...d), mn = Math.min(...d), sx = W / (d.length - 1); return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${d.map((v, i) => (i ? 'L' : 'M') + (i * sx).toFixed(1) + ',' + (H - 3 - (H - 6) * (v - mn) / (m - mn || 1)).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="2"/></svg>`; };
