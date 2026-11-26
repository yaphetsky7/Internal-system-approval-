// ===== Proofing: opened from a card's photo =====
function canProof(t) { const u = me(); return canDept(t.dept) || t.assignee === u.id || (t.requestId && R(t.requestId)?.from === u.id); }
function openProof(taskId, idx) {
  const t = T(taskId); if (!t || !(t.files || []).length) return;
  if (!canProof(t)) { toast('You don’t have access to this card'); return; }
  const i = Math.max(0, Math.min(idx ?? t.files.length - 1, t.files.length - 1)), f = t.files[i];
  f.comments = f.comments || [];
  const r = t.requestId && R(t.requestId), requester = r && r.from === S.session, team = canDept(t.dept);
  const open = f.comments.filter(c => !c.res).length;
  modal(`<div class="bar"><div style="min-width:0"><div class="xs muted">${esc(t.id)} · Proofing</div><b style="font-size:16px">${esc(t.title)}</b></div>
    <div class="seg">${t.files.map((x, k) => `<button data-pv="${k}" class="${k === i ? 'on' : ''}">v${k + 1}${k === t.files.length - 1 ? ' · latest' : ''}</button>`).join('')}</div>
    <span class="r"><button class="iconbtn" data-close aria-label="Close">${ic('X', 16)}</button></span></div>
   <div class="proofgrid">
    <div class="proofstage"><div id="pimg" data-ctxfile="${t.id}:${i}"><img src="${f.v}" alt="${esc(f.name)}" draggable="false">${f.comments.map(c => c.w ? `<div class="pbox ${c.res ? 'res' : ''}" data-pin="${c.n}" data-pcm="${t.id}:${i}:${c.n}" style="left:${c.x}%;top:${c.y}%;width:${c.w}%;height:${c.h}%" title="${esc(c.text)}"><span>${c.n}</span></div>` : `<button class="pin ${c.res ? 'res' : ''}" data-pin="${c.n}" data-pcm="${t.id}:${i}:${c.n}" style="left:${c.x}%;top:${c.y}%" title="${esc(c.text)}">${c.n}</button>`).join('')}</div>
     <div class="xs" style="color:#CBD5E1;margin-top:8px;text-align:center">${ic('MousePointerClick', 12)} Drag a box to highlight an area, or click a spot · right-click a comment to delete it · uploaded by ${esc(nm(f.by))} ${f.t ? ago(f.t) : ''}</div></div>
    <div style="display:flex;flex-direction:column;gap:10px;min-width:0">
     <div class="bar"><b>Comments</b><span class="xs muted">${open} open · ${f.comments.length - open} resolved</span></div>
     <div style="display:flex;flex-direction:column;gap:8px;overflow-y:auto;max-height:46vh">${f.comments.map(c => `<div class="soft" data-cm="${c.n}" data-pcm="${t.id}:${i}:${c.n}" style="padding:10px;${c.res ? 'opacity:.7' : ''}"><div style="display:flex;align-items:center;gap:7px"><span class="pinbadge ${c.res ? 'res' : ''}">${c.n}</span>${av(c.by, 22)}<b class="small">${esc(nm(c.by))}</b><span class="xs muted">${ago(c.t)}</span><button class="btn btn-sm ${c.res ? 'btn-soft' : 'btn-ghost'}" style="margin-left:auto" data-res="${c.n}">${c.res ? 'Reopen' : 'Resolve'}</button></div><div class="small" style="margin-top:6px">${esc(c.text)}</div></div>`).join('') || '<div class="small muted">No comments on this version yet.</div>'}</div>
     <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px">
      ${team ? `<label class="btn btn-ghost" for="pupl">${ic('ImagePlus', 15)}Upload new version</label><input type="file" id="pupl" accept="image/*" class="hide">` : ''}
      ${team && t.status !== 'review' && r ? `<button class="btn btn-teal" id="psend">${ic('Send', 15)}Send v${i + 1} to ${esc(nm(r.from))} for review</button>` : ''}
      ${requester && t.status === 'review' ? `<button class="btn btn-teal" id="papprove">${ic('CircleCheck', 15)}Approve v${i + 1} & close request</button><button class="btn btn-ghost" id="pchanges">${ic('RotateCcw', 15)}Ask for changes</button>` : ''}
      ${team ? `<button class="btn btn-ghost btn-sm" id="pcover">${ic('Image', 14)}Use as card cover</button>` : ''}
     </div></div></div>`, m => {
    m.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => openProof(t.id, +b.dataset.pv));
    m.querySelectorAll('[data-res]').forEach(b => b.onclick = () => { const c = f.comments.find(x => x.n == b.dataset.res); c.res = !c.res; save(); openProof(t.id, i); });
    m.querySelectorAll('[data-pin]').forEach(b => b.onclick = e => { e.stopPropagation(); const el = m.querySelector(`[data-cm="${b.dataset.pin}"]`); el?.scrollIntoView({ block: 'nearest' }); el?.animate([{ background: 'color-mix(in srgb,var(--accent) 18%,var(--surface))' }, { background: 'var(--surface2)' }], 900); });
    const img = m.querySelector('#pimg');
    m.querySelectorAll('[data-cm]').forEach(el => { const n = el.dataset.cm, box = m.querySelector(`#pimg [data-pin="${n}"]`); el.addEventListener('mouseenter', () => box?.classList.add('hl')); el.addEventListener('mouseleave', () => box?.classList.remove('hl')); });
    let st = null, rect = null;
    const pos = e => { const b = img.getBoundingClientRect(); return [Math.max(0, Math.min(100, (e.clientX - b.left) / b.width * 100)), Math.max(0, Math.min(100, (e.clientY - b.top) / b.height * 100))]; };
    img.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('.pin, .pbox, .pform')) return; e.preventDefault(); img.querySelector('.pform')?.remove(); st = pos(e); rect = document.createElement('div'); rect.className = 'pbox drawing'; img.appendChild(rect); img.setPointerCapture(e.pointerId); });
    img.addEventListener('pointermove', e => { if (!st) return; const [x, y] = pos(e); Object.assign(rect.style, { left: Math.min(x, st[0]) + '%', top: Math.min(y, st[1]) + '%', width: Math.abs(x - st[0]) + '%', height: Math.abs(y - st[1]) + '%' }); });
    img.addEventListener('pointerup', e => {
      if (!st) return; const [x2, y2] = pos(e), [x1, y1] = st; st = null;
      const box = Math.abs(x2 - x1) > 2 && Math.abs(y2 - y1) > 2 ? { x: Math.round(Math.min(x1, x2) * 10) / 10, y: Math.round(Math.min(y1, y2) * 10) / 10, w: Math.round(Math.abs(x2 - x1) * 10) / 10, h: Math.round(Math.abs(y2 - y1) * 10) / 10 } : null;
      if (!box) rect.remove();
      const x = box ? box.x : Math.round(x1), y = box ? box.y + box.h : Math.round(y1);
      const p = document.createElement('form'); p.className = 'pform'; p.style.cssText = `left:${Math.min(box ? box.x : x, 62)}%;top:${Math.min(y, 78)}%`;
      p.innerHTML = `<textarea class="inp" id="pc" placeholder="${box ? 'Comment on the highlighted area' : 'Comment on this spot'}" aria-label="Comment"></textarea><div class="bar"><span class="r"><button type="button" class="btn btn-ghost btn-sm" id="pcx">Cancel</button><button class="btn btn-accent btn-sm">Comment</button></span></div>`;
      img.appendChild(p); p.querySelector('#pc').focus();
      p.addEventListener('pointerdown', ev => ev.stopPropagation());
      p.querySelector('#pcx').onclick = ev => { ev.stopPropagation(); p.remove(); rect?.remove(); };
      p.addEventListener('submit', ev => { ev.preventDefault(); const v = p.querySelector('#pc').value.trim(); if (!v) return; f.comments.push(Object.assign({ n: (f.comments.reduce((a, c) => Math.max(a, c.n), 0)) + 1, by: S.session, text: v, res: false, t: Date.now() }, box || { x: Math.round(x1), y: Math.round(y1) })); log(`commented on <b>${esc(t.title)}</b> v${i + 1}`, t.dept); save(); openProof(t.id, i); });
    });
    const up = m.querySelector('#pupl'); if (up) up.onchange = async e => { const fl = e.target.files[0]; if (!fl) return; try { t.files.push({ name: fl.name, v: await readImage(fl, 1200), by: S.session, t: Date.now(), comments: [] }); t.cover = { kind: 'img', v: t.files[t.files.length - 1].v }; log(`uploaded <b>v${t.files.length}</b> of ${esc(t.title)}`, t.dept); save(); rerender(); openProof(t.id, t.files.length - 1); toast(`Version ${t.files.length} uploaded`); } catch (er) { toast('That file is not an image we can read'); } };
    const ps = m.querySelector('#psend'); if (ps) ps.onclick = () => { moveTask(t, 'review'); t.list = null; save(); rerender(); closeModal(); toast(`Sent to ${nm(r.from)} for review`); };
    const pa = m.querySelector('#papprove'); if (pa) pa.onclick = () => { moveTask(t, 'done'); t.list = null; r.status = 'done'; r.messages.push({ by: S.session, text: `Approved version ${i + 1}.`, t: Date.now() }); save(); rerender(); closeModal(); toast('Approved. The request is closed.'); };
    const pc = m.querySelector('#pchanges'); if (pc) pc.onclick = () => { moveTask(t, 'doing'); t.list = null; r.messages.push({ by: S.session, text: `Changes requested on version ${i + 1}. See the comments on the design.`, t: Date.now() }); save(); rerender(); closeModal(); toast(`Sent back to ${nm(t.assignee)}`); };
    const cv = m.querySelector('#pcover'); if (cv) cv.onclick = () => { t.cover = { kind: 'img', v: f.v }; save(); rerender(); toast('Card cover updated'); };
  }, 'proof');
}

// ===== Right-click menus =====
let CTX = null;
function closeCtx() { $$('.ctx').forEach(x => x.remove()); CTX = null; }
function showCtx(x, y, items, parentEl) {
  const m = document.createElement('div'); m.className = 'ctx'; m.setAttribute('role', 'menu');
  m.innerHTML = items.map((it, k) => it === '-' ? '<div class="sep"></div>' : it.head ? `<div class="hd">${esc(it.head)}</div>` : `<button class="ci ${it.bad ? 'bad' : ''}" data-k="${k}" role="menuitem" ${it.off ? 'disabled' : ''}>${it.dot ? `<i style="width:10px;height:10px;border-radius:3px;background:${it.dot};flex-shrink:0"></i>` : it.av ? av(it.av, 20) : ic(it.icon || 'Dot', 15)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.label)}</span>${it.items ? `<span class="chev">${ic('ChevronRight', 14)}</span>` : it.on ? `<span class="ck">${ic('Check', 14)}</span>` : it.kbd ? `<span class="chev xs">${esc(it.kbd)}</span>` : ''}</button>`).join('');
  document.body.appendChild(m);
  const W = m.offsetWidth, H = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(x, innerWidth - W - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - H - 8)) + 'px';
  if (parentEl) m.dataset.sub = '1';
  m.querySelectorAll('[data-k]').forEach(b => {
    const it = items[+b.dataset.k];
    const openSub = () => { $$('.ctx[data-sub]').forEach(s => { if (s !== m) s.remove(); }); m.querySelectorAll('.ci.hov').forEach(z => z.classList.remove('hov')); if (it.items) { b.classList.add('hov'); const r = b.getBoundingClientRect(); const sub = showCtx(r.right + 2, r.top - 5, it.items, b); if (r.right + 2 + sub.offsetWidth > innerWidth) sub.style.left = Math.max(8, r.left - sub.offsetWidth - 2) + 'px'; } };
    if (!parentEl) b.addEventListener('mouseenter', openSub);
    b.addEventListener('click', e => { e.stopPropagation(); if (it.items) { openSub(); return; } closeCtx(); it.fn && it.fn(); });
  });
  return m;
}
addEventListener('scroll', closeCtx, true); addEventListener('resize', closeCtx);
document.addEventListener('click', e => { if (!e.target.closest('.ctx')) closeCtx(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeCtx(); });

const copyText = (txt, msg) => { try { navigator.clipboard.writeText(txt).then(() => toast(msg || 'Copied'), () => toast(txt)); } catch (e) { toast(txt); } };
function cardMenu(t) {
  const lead = isLead() && canDept(t.dept), mine = canDept(t.dept) && (!isStaff() || !t.assignee || t.assignee === S.session), tpl = tplOf(t.dept);
  const kan = document.querySelector(`[data-bid]`), b = kan && S.boards.find(x => x.id === kan.dataset.bid);
  const cols = b && b.dept === t.dept ? b.lists.map(l => ({ label: l.name + (l.who ? ' · ' + nm(l.who).split(' ')[0] : ''), dot: l.who ? U(l.who)?.c : l.c, on: listOf(t, b) === l.id, fn: () => { if (l.who && l.who !== t.assignee && !lead && l.who !== S.session) { toast('Only the HOD can give a card to someone else'); return; } dropInto(t, l.id); save(); rerender(); toast('Moved to ' + l.name); } }))
    : (BOARDS[t.dept] || []).map(([k, l, c]) => ({ label: l, dot: c, on: t.status === k, fn: () => { moveTask(t, k); save(); rerender(); toast('Moved to ' + l); } }));
  const items = [{ icon: 'SquareArrowOutUpRight', label: 'Open card', fn: () => openTask(t.id) }];
  if ((t.files || []).length) items.push({ icon: 'MessageSquareDot', label: 'Open proofing', fn: () => openProof(t.id) });
  if (t.requestId) items.push({ icon: 'Link', label: 'Open linked request', fn: () => openRequest(t.requestId) });
  if (mine) {
    items.push('-', { icon: 'ArrowRightLeft', label: 'Move to list', items: cols });
    if (DEPTS[t.dept]?.boards && boardsOf(t.dept).length > 1) items.push({ icon: 'FolderInput', label: 'Move to workspace', items: boardsOf(t.dept).map(x => ({ label: x.name, dot: x.c, on: (t.board || inboxBoard(t.dept).id) === x.id, fn: () => { t.board = x.id; t.list = null; save(); rerender(); toast('Moved to ' + x.name); } })) });
    items.push({ icon: 'UserRound', label: 'Assign to', off: !lead, items: members(t.dept).map(m => ({ label: m.name, av: m.id, on: t.assignee === m.id, fn: () => { t.assignee = m.id; t.list = null; log(`assigned <b>${esc(t.title)}</b> to ${esc(m.name)}`, t.dept); save(); rerender(); toast('Assigned to ' + m.name); } })) });
    items.push({ icon: 'CalendarDays', label: 'Due date', items: [['Today', 0], ['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7]].map(([l, n]) => ({ label: l + ' · ' + fmtD(dd(n)), fn: () => { t.due = dd(n); save(); rerender(); toast('Due ' + fmtD(t.due)); } })).concat([{ label: 'Pick a date…', icon: 'Calendar', fn: () => openTask(t.id) }]) });
    items.push({ icon: 'Flag', label: 'Priority', items: ['Low', 'Medium', 'High', 'Urgent'].map(p => ({ label: p, on: t.prio === p, dot: p === 'Low' ? 'var(--mute2)' : p === 'Medium' ? 'var(--warn)' : 'var(--bad)', fn: () => { t.prio = p; save(); rerender(); } })) });
    if (tpl.labels.length) items.push({ icon: 'Tag', label: 'Labels', items: tpl.labels.map(([n, c]) => ({ label: n, dot: c, on: (t.labels || []).includes(n), fn: () => { t.labels = t.labels || []; const k = t.labels.indexOf(n); k >= 0 ? t.labels.splice(k, 1) : t.labels.push(n); save(); rerender(); } })) });
    items.push({ icon: 'Image', label: 'Cover', items: COVERS.map((c, k) => ({ label: 'Colour ' + (k + 1), dot: c.split(',')[1], fn: () => { t.cover = { kind: 'grad', v: c, text: t.title.split(/[–-]/)[0].trim().toUpperCase().slice(0, 18) }; save(); rerender(); } })).concat((t.files || []).length ? [{ label: 'Latest photo', icon: 'ImagePlus', fn: () => { t.cover = { kind: 'img', v: t.files[t.files.length - 1].v }; save(); rerender(); } }] : [], t.cover ? [{ label: 'Remove cover', icon: 'X', fn: () => { delete t.cover; save(); rerender(); } }] : []) });
    items.push({ icon: 'Link', label: 'Add website link…', fn: () => linkModal(t) });
    items.push('-', { icon: 'Copy', label: 'Duplicate card', fn: () => { const c = JSON.parse(JSON.stringify(t)); delete c.id; delete c.requestId; c.title += ' (copy)'; c.comments = []; const n = newTask(Object.assign(c, { by: S.session })); save(); rerender(); toast('Duplicated as ' + n.id); } });
  }
  items.push({ icon: 'Hash', label: 'Copy card ID', kbd: t.id, fn: () => copyText(t.id, 'Card ID copied') });
  if (lead) items.push('-', { icon: 'Trash2', label: 'Delete card', bad: true, fn: () => modal(`<h2>Delete “${esc(t.title)}”?</h2><p class="small muted">This removes the card, its checklist, comments and photos. ${t.requestId ? 'The linked request stays, so the requester still sees its history.' : ''}</p><div class="bar"><span class="r"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-no" id="dodel">Delete card</button></span></div>`, m => m.querySelector('#dodel').onclick = () => { S.tasks = S.tasks.filter(x => x.id !== t.id); audit(`Deleted card ${t.id} ${t.title}`); save(); closeModal(); closeDrawer(); rerender(); toast('Card deleted'); }) });
  return items;
}
function reqMenu(r) {
  const st = curStep(r), mine = st && st.approver === S.session;
  const items = [{ icon: 'SquareArrowOutUpRight', label: 'Open request', fn: () => openRequest(r.id) }];
  if (mine) {
    items.push('-');
    if (st.assign && DEPTS[r.toDept]?.boards) items.push({ icon: 'UserCheck', label: 'Approve & choose workspace…', fn: () => openRequest(r.id) });
    else if (st.assign) items.push({ icon: 'UserCheck', label: 'Approve & assign to', items: members(r.toDept).map(m => ({ label: `${m.name} · ${openTasks(r.toDept, m.id).length} open`, av: m.id, fn: () => { decide(r, 'approved', '', { assignee: m.id }); save(); rerender(); toast(`Approved and assigned to ${m.name}`); } })) });
    else items.push({ icon: 'Check', label: 'Approve', fn: () => { decide(r, 'approved', ''); save(); rerender(); toast('Approved'); } });
    items.push({ icon: 'X', label: 'Reject with reason…', bad: true, fn: () => openRequest(r.id) });
  }
  if (r.from === S.session && r.status !== 'done' && r.status !== 'rejected') items.push({ icon: 'BellRing', label: 'Send reminder', fn: () => toast(`Reminder sent to ${nm(st ? st.approver : T(r.taskId)?.assignee)}`) });
  const t = T(r.taskId); if (t && (t.files || []).length && canProof(t)) items.push({ icon: 'MessageSquareDot', label: 'Review design', fn: () => openProof(t.id) });
  items.push('-', { icon: 'Hash', label: 'Copy request ID', kbd: r.id, fn: () => copyText(r.id, 'Request ID copied') });
  return items;
}
function listMenu(bid, lid) {
  const b = S.boards.find(x => x.id === bid); if (!b) return [];
  const l = b.lists.find(x => x.id === lid), i = b.lists.indexOf(l), lead = leadOf(b.dept) || isLead();
  const items = [{ icon: 'SquarePlus', label: 'New card here', fn: () => newTaskModal(b.dept, Object.assign({ board: b.id, list: l.id, status: l.role }, l.who ? { assignee: l.who } : {})) }];
  items.push('-', { head: 'List' }, { icon: 'Pencil', label: 'Rename / edit list', off: !lead, fn: () => listModal(bid, lid) }, { icon: 'Columns3', label: 'Add list after', off: !lead, fn: () => listModal(bid, null, lid) },
    { icon: 'ArrowLeft', label: 'Move list left', off: !lead || i === 0, fn: () => moveList(bid, lid, -1) }, { icon: 'ArrowRight', label: 'Move list right', off: !lead || i === b.lists.length - 1, fn: () => moveList(bid, lid, 1) },
    { icon: 'ArrowDownWideNarrow', label: 'Sort cards by due date', fn: () => { const ts = S.tasks.filter(t => t.dept === b.dept && listOf(t, b) === lid).sort((a, z) => (a.due || '9') < (z.due || '9') ? 1 : -1); ts.forEach(t => { S.tasks = S.tasks.filter(x => x !== t); S.tasks.unshift(t); }); save(); rerender(); toast('Sorted by due date'); } },
    '-', { icon: 'Trash2', label: 'Delete list', bad: true, off: !lead, fn: () => deleteList(bid, lid) });
  return items;
}
function wsMenu(b) {
  const lead = leadOf(b.dept);
  return [{ icon: 'SquareArrowOutUpRight', label: 'Open workspace', fn: () => { UI.curBoard = b.id; go('design-board'); } },
    { icon: 'ChartGantt', label: 'Open timeline', fn: () => { UI.dashWs = b.id; UI.dashTab = 'timeline'; go('dashboard'); } }, '-',
    { icon: 'Pencil', label: 'Rename, colour, icon', off: !lead, fn: () => workspaceModal(b.dept, b) },
    { icon: 'Inbox', label: b.inbox ? 'Receives new requests' : 'Receive new requests here', on: !!b.inbox, off: !lead || b.inbox, fn: () => { boardsOf(b.dept).forEach(x => delete x.inbox); b.inbox = true; save(); rerender(); toast(`New requests now land in ${b.name}`); } },
    { icon: 'PenTool', label: 'Card design', off: !lead, fn: () => go('card-design') },
    { icon: 'FolderPlus', label: 'New workspace', off: !lead, fn: () => workspaceModal(b.dept) }, '-',
    { icon: 'Trash2', label: 'Delete workspace', bad: true, off: !lead, fn: () => deleteWorkspace(b) }];
}
document.addEventListener('contextmenu', e => {
  if (!me() || e.target.closest('input, textarea, select, .ctx')) return;
  let items = null;
  const fileEl = e.target.closest('[data-ctxfile]'), card = e.target.closest('[data-task]'), req = e.target.closest('[data-req]'), lh = e.target.closest('[data-lh]'), col = e.target.closest('.col[data-list]'), ws = e.target.closest('[data-wsb]'), dm = e.target.closest('[data-chatwith]'), msg = e.target.closest('[data-msg]');
  const pcm = e.target.closest('[data-pcm]');
  if (pcm) { const [tid, fi, n] = pcm.dataset.pcm.split(':'), t = T(tid), f = t?.files?.[+fi], c = f?.comments.find(x => x.n == n); if (c) { const can = c.by === S.session || leadOf(t.dept); items = [{ icon: c.res ? 'RotateCcw' : 'Check', label: c.res ? 'Reopen comment' : 'Mark resolved', fn: () => { c.res = !c.res; save(); openProof(tid, +fi); } }, { icon: 'Copy', label: 'Copy comment', fn: () => copyText(c.text) }, '-', { icon: 'Trash2', label: 'Delete comment', bad: true, off: !can, fn: () => { f.comments = f.comments.filter(x => x !== c); save(); openProof(tid, +fi); toast('Comment deleted'); } }]; } }
  else if (fileEl) { const [tid, k] = fileEl.dataset.ctxfile.split(':'), t = T(tid), f = t?.files?.[+k]; if (f) items = [{ icon: 'MessageSquareDot', label: 'Open in proofing', fn: () => openProof(tid, +k) }].concat(canDept(t.dept) ? [{ icon: 'Image', label: 'Use as card cover', fn: () => { t.cover = { kind: 'img', v: f.v }; save(); rerender(); toast('Cover updated'); } }, '-', { icon: 'Trash2', label: 'Remove photo', bad: true, fn: () => { t.files.splice(+k, 1); save(); closeModal(); rerender(); openTask(tid); toast('Photo removed'); } }] : []); }
  else if (card && T(card.dataset.task)) items = cardMenu(T(card.dataset.task));
  else if (req && R(req.dataset.req)) items = reqMenu(R(req.dataset.req));
  else if (lh || col) { const k = (lh || col).closest('[data-bid]'); if (k) items = listMenu(k.dataset.bid, (lh ? lh.dataset.lh : col.dataset.col)); }
  else if (ws) { const b = S.boards.find(x => x.id === ws.dataset.wsb); if (b) items = wsMenu(b); }
  else if (dm) { const w = dm.dataset.chatwith, k = chatKey(w); items = [{ icon: 'MessageCircle', label: 'Open chat', fn: () => openDM(w) }, { icon: 'Maximize2', label: 'Open full page', fn: () => { UI.chatWith = w; go('chat'); } }, { icon: 'CheckCheck', label: 'Mark as read', off: !unreadCount(k), fn: () => { (S.reads[S.session] = S.reads[S.session] || {})[k] = (S.chats[k] || []).length; save(); rerender(); } }].concat(w.startsWith('ch:') ? [] : [{ icon: 'UserRound', label: 'View in org chart', fn: () => go('org-chart') }]); }
  else if (msg) { const [k, n] = msg.dataset.msg.split('|#'), m = (S.chats[k] || [])[+n]; if (m) items = [{ icon: 'Copy', label: 'Copy text', fn: () => copyText(m.text) }, { icon: 'Reply', label: 'Reply', fn: () => { const i = $('#chatin'); if (i) { i.value = `@${nm(m.by).split(' ')[0]} `; i.focus(); } } }].concat(m.by === S.session ? ['-', { icon: 'Trash2', label: 'Delete message', bad: true, fn: () => { S.chats[k].splice(+n, 1); save(); rerender(); } }] : []); }
  else if (e.target.closest('[data-ctxboard]')) { const d = e.target.closest('[data-ctxboard]').dataset.ctxboard; items = [{ icon: 'SquarePlus', label: 'New card', fn: () => newTaskModal(d) }]; }
  else if (e.target.closest('#content')) {
    const v = VIEWS[location.hash.slice(1)], d = v?.dept || null;
    items = [];
    if (d && canDept(d)) items.push({ icon: 'SquarePlus', label: DEPTS[d].boards ? 'New card' : 'New task', fn: () => newTaskModal(d) });
    if (d === 'Design' && leadOf('Design')) items.push({ icon: 'FolderPlus', label: 'New workspace', fn: () => workspaceModal('Design') });
    items.push({ icon: 'Send', label: 'Raise a request', fn: () => go('raise') }, { icon: 'Sparkles', label: 'Ask the AI assistant', fn: () => toggleAI(true) }, '-', { icon: 'RefreshCw', label: 'Refresh view', fn: () => rerender() });
  }
  if (!items || !items.length) return;
  e.preventDefault(); closeCtx(); showCtx(e.clientX, e.clientY, items);
});
