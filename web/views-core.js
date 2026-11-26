// ===== HOME =====
view('home', {
  title: () => { const h = new Date().getHours(); return (h < 12 ? 'Good morning, ' : h < 18 ? 'Good afternoon, ' : 'Good evening, ') + me().name.split(' ')[0]; },
  crumb: new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  render() {
    const u = me(), pend = pendingFor(u.id), dep = deptsOf(u);
    const mine = S.tasks.filter(t => t.assignee === u.id && t.status !== 'done' && t.status !== 'idea');
    const myReq = S.requests.filter(r => r.from === u.id && !['done', 'rejected'].includes(r.status));
    const review = S.requests.filter(r => r.from === u.id && reqStatus(r)[0] === 'Your review');
    const teamTasks = isLead(u) ? S.tasks.filter(t => dep.includes(t.dept) && inMyScope(t) && t.status !== 'done' && t.status !== 'idea' && t.status !== 'backlog') : mine;
    const od = teamTasks.filter(overdue);
    const att = [];
    pend.forEach(r => att.push(['Inbox', 'var(--warn)', `Approve: ${r.title}`, `${CAT[r.type].name} · from ${nm(r.from)} (${r.fromDept})`, pill('Waiting ' + ago(r.created).replace(' ago', ''), (Date.now() - r.created) > 48 * 36e5 ? 'red' : 'amber'), `<button class="btn btn-teal btn-sm" data-req="${r.id}">Review</button>`]));
    review.forEach(r => att.push(['Eye', 'var(--violet)', `Review: ${r.title}`, `${r.toDept} finished your request`, pill('Your review', 'pink'), `<button class="btn btn-ghost btn-sm" data-req="${r.id}">Open</button>`]));
    od.slice(0, 4).forEach(t => att.push(['CircleAlert', 'var(--bad)', `Overdue: ${t.title}`, `${nm(t.assignee)} · was due ${fmtD(t.due)}`, pill(`${-daysFrom(t.due)} day${-daysFrom(t.due) > 1 ? 's' : ''} late`, 'red'), `<button class="btn btn-ghost btn-sm" data-task="${t.id}">Open</button>`]));
    const feed = S.activity.filter(a => dep.includes(a.dept) || a.who === u.id).slice(0, 7);
    const team = u.role === 'hod' ? teamOf(u.dept).filter(m => m.id !== u.id) : [];
    return `<div class="kpis">
      ${kpi('Waiting for your approval', pend.length, pend.length ? `${pend.filter(r => Date.now() - r.created > 48 * 36e5).length} waiting over 2 days` : 'All clear', pend.length ? 'amber' : 'green', 'Inbox', 'var(--warn)')}
      ${kpi(isLead(u) ? 'Team tasks open' : 'My open tasks', teamTasks.length, `${teamTasks.filter(t => t.due && daysFrom(t.due) >= 0 && daysFrom(t.due) <= 6).length} due this week`, 'blue', 'ListTodo', 'var(--info)')}
      ${kpi('Overdue', od.length, od.length ? 'Needs attention' : 'Nothing late', od.length ? 'red' : 'green', 'CircleAlert', 'var(--bad)')}
      ${kpi('My open requests', myReq.length, review.length ? `${review.length} ready for your review` : 'Track them in My Requests', review.length ? 'pink' : 'gray', 'Send', 'var(--teal)')}
     </div>
     <div class="split3">
      <div class="grid">
       <section class="card"><div class="ch">Needs your attention ${pill(String(att.length), 'pink')}</div>
        <div style="padding:0 8px 8px">${att.length ? att.map(([i, c, t, s, p, b]) => `<div style="display:flex;align-items:center;gap:12px;padding:10px 8px;border-radius:10px;flex-wrap:wrap"><span class="kpi-ic" style="--c:${c};width:36px;height:36px">${ic(i, 17)}</span><div style="flex:1;min-width:180px"><b>${esc(t)}</b><div class="xs muted">${esc(s)}</div></div>${p}${b}</div>`).join('') : empty('PartyPopper', 'Nothing waiting on you', 'New approvals and reviews will show up here.')}</div></section>
       ${team.length ? `<section class="card"><div class="ch">Your team today <span class="sub">${team.length} people report to you</span><span class="r"><a class="btn btn-ghost btn-sm" href="#${DEPTS[u.dept] ? STYLES[styleOf(u.dept, u)].home : 'home'}">Open board</a></span></div>
        <div class="cb" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px">${team.map(m => { const ts = openTasks(u.dept, m.id), cur = ts.find(t => ['doing', 'code', 'qa'].includes(t.status)) || ts[0], load = Math.min(100, ts.length * 14); return `<div class="soft" style="padding:12px"><div style="display:flex;align-items:center;gap:9px">${av(m.id, 32)}<div style="flex:1;min-width:0"><b class="small">${esc(m.name)}</b><div class="xs muted">${ts.length} open</div></div>${pill(load > 80 ? 'High load' : 'OK', load > 80 ? 'red' : 'green')}</div><div class="xs muted" style="margin:10px 0 3px">Working on</div><div class="small" style="font-weight:600">${cur ? esc(cur.title) : '—'}</div><div style="margin-top:10px">${meter(load, load > 80 ? 'var(--bad)' : 'var(--teal)')}</div></div>`; }).join('')}</div></section>` : ''}
       ${!isLead(u) ? `<section class="card"><div class="ch">My tasks<span class="r"><a class="btn btn-ghost btn-sm" href="#my-tasks">See all</a></span></div><div class="tw"><table><tbody>${mine.slice(0, 6).map(t => `<tr class="click" data-task="${t.id}"><td><b>${esc(t.title)}</b></td><td>${dpill(t.dept)}</td><td class="small" style="color:${dueTone(t.due) ? TONE[dueTone(t.due)] : 'inherit'}">${dueTxt(t.due)}</td></tr>`).join('') || `<tr><td>${empty('ListTodo', 'No open tasks')}</td></tr>`}</tbody></table></div></section>` : ''}
      </div>
      <section class="card"><div class="ch">Activity <span class="sub">${u.role === 'boss' ? 'All departments' : dep.join(', ') || 'You'}</span></div>
       <div class="cb" style="display:flex;flex-direction:column;gap:13px">${feed.map(a => `<div style="display:flex;gap:10px;font-size:13px;line-height:1.45">${av(a.who, 30)}<div style="min-width:0"><b>${esc(nm(a.who))}</b> ${a.text}<div class="xs muted">${ago(a.t)}${a.dept ? ' · ' + esc(a.dept) : ''}</div></div></div>`).join('') || '<span class="muted small">No activity yet.</span>'}</div></section>
     </div>`;
  },
});

// ===== APPROVALS =====
view('approvals', {
  title: 'Approvals', crumb: 'Workspace',
  render() {
    const u = me(), all = pendingFor(u.id);
    const types = [...new Set(all.map(r => r.type))];
    const froms = [...new Set(all.map(r => r.fromDept))];
    const list = (UI.reqFilter === 'all' ? all : all.filter(r => r.type === UI.reqFilter)).filter(r => !UI.apFrom || r.fromDept === UI.apFrom);
    const done = S.requests.filter(r => r.steps.some(s => s.by === u.id && (s.status === 'approved' || s.status === 'rejected'))).slice(0, 12);
    if (!list.find(r => r.id === UI.apSel)) UI.apSel = list[0]?.id;
    const sel = R(UI.apSel);
    return `<div class="bar"><div class="seg" role="tablist"><button class="${UI.reqFilter === 'all' ? 'on' : ''}" data-f="all">All (${all.length})</button>${types.map(t => `<button class="${UI.reqFilter === t ? 'on' : ''}" data-f="${t}">${esc(CAT[t].name)} (${all.filter(r => r.type === t).length})</button>`).join('')}</div><div class="seg"><button class="${!UI.apFrom ? 'on' : ''}" data-af="">All departments</button>${froms.map(f => `<button class="${UI.apFrom === f ? 'on' : ''}" data-af="${esc(f)}"><i style="width:8px;height:8px;border-radius:50%;background:${DEPTS[f]?.c || 'var(--mute2)'};display:inline-block"></i>${esc(f)} (${all.filter(r => r.fromDept === f).length})</button>`).join('')}</div></div>
     <div class="split">
      <section class="card"><div class="ch">Waiting for you <span class="sub">oldest first</span></div>
       <div style="padding:0 10px 10px;display:flex;flex-direction:column;gap:8px">${list.length ? list.slice().sort((a, b) => a.created - b.created).map(r => { const late = Date.now() - r.created > 48 * 36e5; return `<button class="soft" data-sel="${r.id}" style="display:flex;align-items:center;gap:12px;padding:11px 12px;text-align:left;width:100%;${r.id === UI.apSel ? 'box-shadow:inset 0 0 0 1.5px var(--accent);background:color-mix(in srgb,var(--accent) 5%,var(--surface))' : ''}">${av(r.from, 34)}<div style="flex:1;min-width:0"><b>${esc(r.title)}</b><div class="xs muted">${esc(r.id)} · ${esc(CAT[r.type].name)} · ${esc(nm(r.from))}</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">${pill(late ? 'Over 2 days' : 'Waiting ' + ago(r.created).replace(' ago', ''), late ? 'red' : 'amber', 1)}<span class="xs muted">${esc(stepLabel(r, curStep(r)))}</span></div></button>`; }).join('') : empty('Inbox', 'No approvals waiting', 'When someone needs your decision it appears here.')}</div>
       ${done.length ? `<div class="ch" style="padding-top:4px">Decided by you</div><div class="tw"><table><tbody>${done.map(r => { const s = r.steps.find(s => s.by === u.id); return `<tr class="click" data-req="${r.id}"><td class="small"><b>${esc(r.title)}</b><div class="xs muted">${esc(r.id)}</div></td><td>${pill(s.status === 'approved' ? 'Approved' : 'Rejected', s.status === 'approved' ? 'green' : 'red')}</td><td class="xs muted">${ago(s.at)}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
      </section>
      <section class="card" style="padding:18px;display:flex;flex-direction:column;gap:14px" id="apdetail">${sel ? `
       <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${dpill(sel.fromDept)}${ic('ArrowRight', 14)}${dpill(sel.toDept)}<span class="xs muted" style="margin-left:auto">${esc(sel.id)} · ${ago(sel.created)}</span></div>
       <div><h2 style="font-size:20px">${esc(sel.title)}</h2><div class="small muted">${esc(CAT[sel.type].name)} · requested by ${esc(nm(sel.from))}, ${esc(U(sel.from).title)}</div></div>
       ${fieldsHTML(sel)}
       <div><div class="sec" style="margin-bottom:10px">Approval chain</div>${chainHTML(sel)}</div>
       ${sel.messages.length ? `<div class="soft small" style="padding:10px 12px"><b>Latest message:</b> ${esc(sel.messages[sel.messages.length - 1].text)}</div>` : ''}
       ${approveBox(sel)}` : empty('MousePointerClick', 'Select a request to review it')}</section>
     </div>`;
  },
  mount(root) {
    root.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { UI.reqFilter = b.dataset.f; rerender(); });
    root.querySelectorAll('[data-af]').forEach(b => b.onclick = () => { UI.apFrom = b.dataset.af; rerender(); });
    root.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { UI.apSel = b.dataset.sel; rerender(); });
    const sel = R(UI.apSel); if (sel) mountApprove(root.querySelector('#apdetail'), sel, () => rerender());
  },
});

// ===== RAISE REQUEST =====
view('raise', {
  title: 'Raise a request', crumb: 'Ask another department for help',
  render() {
    const u = me();
    const types = CATALOG.filter(c => !c.internal && (c.to !== u.dept || c.ownDeptOk));
    const byDept = {}; types.forEach(c => (byDept[c.to] = byDept[c.to] || []).push(c));
    if (!UI.raise || !types.find(t => t.id === UI.raise)) UI.raise = types[0].id;
    const c = CAT[UI.raise];
    const opts = o => o.map(x => [x, x]);
    return `<div class="split3" style="grid-template-columns:minmax(0,.8fr) minmax(0,1.6fr)">
     <section class="card" style="padding:12px;display:flex;flex-direction:column;gap:8px"><div class="sec" style="padding:4px 4px 2px">1 · Choose what you need</div>
      ${Object.entries(byDept).map(([d, list]) => `<div style="border:1px solid var(--line2);border-radius:12px;padding:10px 12px">
       <div style="display:flex;align-items:center;gap:10px"><span class="dsq" style="background:${DEPTS[d].c};width:26px;height:26px">${ic(DEPTS[d].icon, 14)}</span><b>${d}</b></div>
       <div style="display:flex;flex-direction:column;gap:3px;margin-top:8px">${list.map(t => `<button class="btn btn-sm ${t.id === UI.raise ? 'btn-primary' : 'btn-ghost'}" style="justify-content:flex-start" data-type="${t.id}">${ic(t.icon, 14)}${esc(t.name)}<span style="margin-left:auto;font-weight:500;opacity:.7" class="xs">~${esc(t.sla)}</span></button>`).join('')}</div></div>`).join('')}
     </section>
     <div class="grid">
      <form class="card" id="rqf" style="padding:18px;display:flex;flex-direction:column;gap:14px">
       <div class="bar"><div><div class="sec">2 · Details</div><h2 style="font-size:19px;margin-top:4px">${esc(c.to)} · ${esc(c.name)}</h2></div><span class="r xs muted">${ic('Lock', 12)} Form set up by ${esc(c.to)}</span></div>
       ${c.id === 'design-revision' ? `<div class="soft small" style="padding:10px 12px;display:flex;gap:8px">${ic('Info', 15)}<span>A revision goes straight to the designer already working on it. No new approval is needed.</span></div>` : ''}
       <div class="form">${c.fields.map(([k, l, t, req, o]) => k === 'orig' ? field('f_orig', l, 'select', { req, full: 1, options: (() => { const mine = S.requests.filter(x => x.from === S.session && x.toDept === 'Design' && x.taskId && T(x.taskId)); return mine.length ? mine.map(x => [x.id, `${x.title} · ${nm(T(x.taskId).assignee)}`]) : [['', 'You have no design to change yet']]; })() }) : field('f_' + k, l, t, { req, full: t === 'textarea' || k === 'title', options: o ? opts(o) : undefined, value: t === 'date' ? '' : '' })).join('')}
        <div class="fld full"><label for="f_file">Attachments</label><input class="inp" type="file" id="f_file" multiple><span class="hint">Files stay in this browser in the prototype.</span></div></div>
       <div class="err" id="rqerr"></div>
       <div class="bar"><span class="xs muted" style="display:flex;gap:6px;align-items:center">${ic('Lock', 13)}You will see this request’s progress only. ${esc(c.to)}’s own board stays private.</span><span class="r"><button class="btn btn-accent">Submit request ${ic('ArrowRight', 15)}</button></span></div>
      </form>
      <section class="card" style="padding:16px"><div class="sec" style="margin-bottom:12px">3 · Approval route (automatic)</div><div id="routeprev"></div></section>
     </div></div>`;
  },
  mount(root) {
    root.querySelectorAll('[data-type]').forEach(b => b.onclick = () => { UI.raise = b.dataset.type; rerender(); });
    const f = root.querySelector('#rqf'), c = CAT[UI.raise];
    const read = () => { const o = {}; c.fields.forEach(([k]) => o[k] = (f.querySelector('#f_' + k)?.value || '').trim()); return o; };
    const prev = () => {
      const steps = routeFor(c.id, read(), S.session);
      root.querySelector('#routeprev').innerHTML = `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${who(S.session, 'You submit', 26)}${steps.map(s => `<span style="color:var(--mute2)">${ic('ChevronRight', 16)}</span><span class="soft" style="padding:6px 9px;display:inline-flex;gap:7px;align-items:center;${s.status === 'skipped' ? 'opacity:.5' : ''}">${av(s.approver, 24)}<span class="xs"><b>${esc(nm(s.approver))}</b><br><span class="muted">${esc(s.label)}${s.status === 'skipped' ? ' · skipped' : ''}</span></span></span>`).join('')}<span style="color:var(--mute2)">${ic('ChevronRight', 16)}</span>${pill(c.makes === 'task' ? 'Becomes a task in ' + c.to : c.makes === 'payment' ? 'Goes to the payment queue' : c.makes === 'sheetedit' ? 'Written to the sheet' : 'Recorded by ' + c.to, 'green')}</div>${c.id === 'acc-expense' ? `<div class="xs muted" style="margin-top:10px">${ic('Zap', 12)} Amounts above RM 2,000 add the Finance Manager.</div>` : ''}`;
    };
    f.addEventListener('input', prev); prev();
    f.addEventListener('submit', e => {
      e.preventDefault(); const v = read();
      const miss = c.fields.filter(([k, , , req]) => req && !v[k]).map(x => x[1]);
      if (miss.length) { root.querySelector('#rqerr').textContent = 'Please fill in: ' + miss.join(', '); return; }
      if (c.id === 'acc-expense') { v.amount = Number(v.amount); const dup = S.payments.find(p => p.invoice && p.invoice.toLowerCase() === v.invoice.toLowerCase()) || S.requests.find(r => r.type === 'acc-expense' && r.status !== 'rejected' && (r.fields.invoice || '').toLowerCase() === v.invoice.toLowerCase()); if (dup) { root.querySelector('#rqerr').textContent = `Invoice ${v.invoice} was already submitted. Check for a duplicate before sending.`; return; } }
      const r = createRequest(c.id, v); save();
      UI.mySel = r.id; UI.myTab = 'open'; go('my-requests');
      const st = curStep(r); toast(st ? `Sent. ${nm(st.approver)} (${st.label}) will review it first.` : c.makes === 'revision' ? (r.taskId ? `Sent to ${nm(T(r.taskId).assignee)} to revise.` : 'Choose the design to change.') : 'Sent and approved.');
    });
  },
});

// ===== MY REQUESTS =====
view('my-requests', {
  title: 'My Requests', crumb: 'Everything you asked other departments for',
  render() {
    const u = me(), all = S.requests.filter(r => r.from === u.id);
    const tabs = { open: all.filter(r => !['done', 'rejected'].includes(r.status)), action: all.filter(r => reqStatus(r)[0] === 'Your review' || (r.messages.length && r.messages[r.messages.length - 1].by !== u.id && r.status === 'pending')), closed: all.filter(r => ['done', 'rejected'].includes(r.status)) };
    const list = tabs[UI.myTab] || tabs.open;
    if (!list.find(r => r.id === UI.mySel)) UI.mySel = list[0]?.id;
    return `<div class="tabs">${[['open', 'Open'], ['action', 'Needs my action'], ['closed', 'Closed']].map(([k, l]) => `<button class="tab ${UI.myTab === k ? 'on' : ''}" data-tab="${k}">${l} (${tabs[k].length})</button>`).join('')}</div>
     <div class="split" style="grid-template-columns:minmax(0,.9fr) minmax(0,1.4fr)">
      <section class="card" style="padding:10px;display:flex;flex-direction:column;gap:8px">${list.length ? list.map(r => { const [s, tone] = reqStatus(r), t = T(r.taskId); const p = r.status === 'pending' ? 15 + 60 * r.steps.filter(x => x.status !== 'pending').length / Math.max(1, r.steps.length) * .5 : r.status === 'done' ? 100 : t?.status === 'review' ? 90 : 60; return `<button class="soft" data-sel="${r.id}" style="padding:12px;text-align:left;width:100%;display:flex;flex-direction:column;gap:7px;${r.id === UI.mySel ? 'box-shadow:inset 0 0 0 1.5px var(--accent)' : ''}"><div style="display:flex;gap:8px;align-items:center">${dpill(r.toDept)}<span style="margin-left:auto">${pill(s, tone, 1)}</span></div><b>${esc(r.title)}</b><span class="xs muted">${esc(r.id)} · ${ago(r.created)}</span>${meter(p, DEPTS[r.toDept].c)}</button>`; }).join('') : empty('Send', 'Nothing here', 'Use Raise Request to ask another department for help.')}</section>
      <div id="mydetail"></div></div>`;
  },
  mount(root) {
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { UI.myTab = b.dataset.tab; rerender(); });
    root.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { UI.mySel = b.dataset.sel; rerender(); });
    const r = R(UI.mySel); const box = root.querySelector('#mydetail');
    if (!r) { box.innerHTML = `<section class="card">${empty('MousePointerClick', 'Select a request')}</section>`; return; }
    const t = T(r.taskId);
    box.innerHTML = `<section class="card" style="padding:18px;display:flex;flex-direction:column;gap:14px">
     <div class="bar"><div>${dpill(r.toDept)} <span class="xs muted">${esc(r.id)}</span><h2 style="font-size:20px;margin-top:6px">${esc(r.title)}</h2></div><span class="r"><button class="btn btn-ghost btn-sm" id="remind">${ic('BellRing', 14)}Send reminder</button><button class="btn btn-ghost btn-sm" data-req="${r.id}">Full details</button></span></div>
     ${trackHTML(r)}
     <div class="row" style="gap:10px">${[['Waiting on', r.status === 'pending' ? who(curStep(r).approver, stepLabel(r, curStep(r)), 26) : t ? who(t.assignee, 'Handling it', 26) : '—'], ['Expected', t ? `<b>${fmtD(t.due)}</b> ${pill(overdue(t) ? 'Late' : 'On time', overdue(t) ? 'red' : 'green')}` : `<b>~${esc(CAT[r.type].sla)}</b> <span class="xs muted">usual reply</span>`], ['Progress', t ? `<b>${t.check.filter(x => x[0]).length} of ${t.check.length || 0}</b> <span class="xs muted">items</span>` : `<b>${r.steps.filter(s => s.status !== 'pending').length} of ${r.steps.length}</b> <span class="xs muted">approvals</span>`]].concat(t && t.board && S.boards.find(b => b.id === t.board) ? [['Workspace', `<span class="dsq" style="background:${S.boards.find(b => b.id === t.board).c};width:20px;height:20px">${ic(S.boards.find(b => b.id === t.board).icon || 'SquareKanban', 11)}</span><b>${esc(S.boards.find(b => b.id === t.board).name)}</b>`]] : r.status === 'pending' && DEPTS[r.toDept]?.boards ? [['Workspace', '<span class="xs muted">Decided when approved</span>']] : []).map(([l, v]) => `<div class="soft" style="flex:1;min-width:150px;padding:10px 12px"><div class="xs muted">${l}</div><div style="display:flex;align-items:center;gap:8px;margin-top:3px">${v}</div></div>`).join('')}</div>
     ${t && r.status === 'done' && ((t.files || []).length || (t.links || []).length) ? `<div class="card" style="padding:14px;display:flex;flex-direction:column;gap:12px;border-color:color-mix(in srgb,var(--ok) 40%,var(--line))"><b>${ic('CircleCheck', 15)} Final design</b>
      ${(t.files || []).length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">${t.files.slice(-1).concat(t.files.length > 1 ? t.files.slice(0, -1).reverse() : []).slice(0, 4).map(f => { const k = t.files.indexOf(f); return `<div class="soft" style="overflow:hidden;padding:0"><img src="${f.v}" alt="" style="width:100%;height:110px;object-fit:cover;display:block"><div style="padding:7px 9px;display:flex;align-items:center;gap:6px"><span class="xs" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">v${k + 1}${k === t.files.length - 1 ? ' · final' : ''}</span><button class="btn btn-sm btn-ghost" data-dl="${k}" aria-label="Download v${k + 1}">${ic('Download', 13)}</button></div></div>`; }).join('')}</div>` : ''}
      ${(t.links || []).map(l => `<a class="soft" href="${esc(l.url)}" target="_blank" rel="noopener" style="display:flex;gap:10px;align-items:center;padding:9px 11px;text-decoration:none;color:var(--ink)">${ic('Globe', 16)}<span style="flex:1;min-width:0"><b class="small">${esc(l.label || l.url)}</b><br><span class="xs" style="color:var(--info);word-break:break-all">${esc(l.url)}</span></span>${pill(l.state || 'Live', l.state === 'Draft' ? 'amber' : 'green')}${ic('ExternalLink', 14)}</a>`).join('')}</div>` : ''}
     ${t && r.status !== 'done' && (t.links || []).length ? (t.links || []).map(l => `<a class="soft" href="${esc(l.url)}" target="_blank" rel="noopener" style="display:flex;gap:10px;align-items:center;padding:9px 11px;text-decoration:none;color:var(--ink)">${ic('Globe', 16)}<span class="small" style="flex:1"><b>${esc(l.label || l.url)}</b> · <span class="muted">${esc(l.state || '')}</span></span>${ic('ExternalLink', 14)}</a>`).join('') : ''}
     ${t && r.status !== 'done' && (t.files || []).length ? `<button class="soft" id="revdesign" style="display:flex;gap:12px;align-items:center;padding:10px;text-align:left"><img src="${t.files[t.files.length - 1].v}" alt="" style="width:84px;height:62px;object-fit:cover;border-radius:8px"><span style="flex:1"><b>Latest design · v${t.files.length}</b><br><span class="xs muted">Click to open proofing and comment on the image</span></span>${ic('ChevronRight', 18)}</button>` : ''}
     ${reqStatus(r)[0] === 'Your review' ? `<div class="card" style="padding:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-color:color-mix(in srgb,var(--accent) 40%,var(--line))"><b style="flex:1">${esc(nm(t.assignee))} finished. Check the result.</b><button class="btn btn-teal btn-sm" id="acc">${ic('CircleCheck', 14)}Accept & close</button><button class="btn btn-ghost btn-sm" id="chg">Ask for changes</button></div>` : ''}
     ${r.status === 'rejected' ? `<div class="soft small" style="padding:12px;border-color:color-mix(in srgb,var(--bad) 40%,var(--line))"><b style="color:var(--bad)">Rejected by ${esc(nm(r.steps.find(s => s.status === 'rejected').approver))}:</b> ${esc(r.steps.find(s => s.status === 'rejected').note)}</div>` : ''}
     <div><div class="sec" style="margin-bottom:8px">Messages with ${esc(r.toDept)}</div><div style="display:flex;flex-direction:column;gap:8px">${r.messages.map(m => `<div style="display:flex;gap:9px;${m.by === S.session ? 'flex-direction:row-reverse' : ''}">${av(m.by, 26)}<div class="${m.by === S.session ? '' : 'soft'} small" style="padding:9px 12px;border-radius:12px;max-width:80%;${m.by === S.session ? 'background:var(--accent);color:#fff' : ''}">${esc(m.text)}<div class="xs" style="opacity:.7;margin-top:2px">${esc(nm(m.by))} · ${ago(m.t)}</div></div></div>`).join('') || '<span class="small muted">No messages yet.</span>'}</div>
      <form id="mymsg" class="ai-box" style="margin-top:10px"><input id="mym" placeholder="Message ${esc(r.toDept)} about this request" aria-label="Message"><button class="ai-go" style="background:var(--ink);color:var(--surface)" aria-label="Send">${ic('Send', 14)}</button></form></div>
     <div class="xs muted" style="display:flex;gap:6px;align-items:center">${ic('Lock', 12)}You see this request and its messages only. If a step is late for 2 days it is escalated to the director.</div></section>`;
    const rd = box.querySelector('#revdesign'); if (rd) rd.onclick = () => openProof(t.id);
    box.querySelectorAll('[data-dl]').forEach(b => b.onclick = async () => { const f = t.files[+b.dataset.dl]; const bin = atob(f.v.split(',')[1]); const u8 = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k); if (await saveFile(f.name.replace(/\.\w+$/, '') + '.jpg', u8)) toast('Design saved'); });
    box.querySelector('#remind').onclick = () => { const w = r.status === 'pending' ? curStep(r).approver : t?.assignee; toast(`Reminder sent to ${nm(w)}`); };
    box.querySelector('#mymsg').addEventListener('submit', e => { e.preventDefault(); const v = box.querySelector('#mym').value.trim(); if (!v) return; r.messages.push({ by: S.session, text: v, t: Date.now() }); save(); rerender(); });
    const a = box.querySelector('#acc'); if (a) { a.onclick = () => { moveTask(t, 'done'); r.status = 'done'; save(); toast('Accepted. Request closed.'); rerender(); }; box.querySelector('#chg').onclick = () => { moveTask(t, 'doing'); r.messages.push({ by: S.session, text: 'Changes requested. Please see my notes.', t: Date.now() }); save(); toast(`Sent back to ${nm(t.assignee)}`); rerender(); }; }
  },
});

// ===== MY TASKS =====
view('my-tasks', {
  title: 'My Tasks', crumb: 'Workspace',
  render() {
    const u = me(), list = S.tasks.filter(t => t.assignee === u.id);
    const groups = [['Overdue', list.filter(overdue)], ['Due this week', list.filter(t => !overdue(t) && t.status !== 'done' && t.due && daysFrom(t.due) <= 6)], ['Later', list.filter(t => !overdue(t) && t.status !== 'done' && (!t.due || daysFrom(t.due) > 6))], ['Done', list.filter(t => t.status === 'done')]];
    return `<section class="card"><div class="tw"><table><thead><tr><th>Task</th><th>Department</th><th>Status</th><th>Due</th><th>Assigned by</th></tr></thead><tbody>
     ${groups.map(([g, ts]) => ts.length ? `<tr><td colspan="5" style="background:var(--surface2);font-weight:700;font-size:12px">${g.toUpperCase()} · ${ts.length}</td></tr>` + ts.map(t => `<tr class="click" data-task="${t.id}"><td><b>${esc(t.title)}</b>${t.requestId ? `<div class="xs muted">From request ${esc(t.requestId)}</div>` : ''}</td><td>${dpill(t.dept)}</td><td>${pill((BOARDS[t.dept].find(c => c[0] === t.status) || [, t.status])[1], 'blue', 1)}</td><td class="small" style="color:${dueTone(t.due) ? TONE[dueTone(t.due)] : 'inherit'}">${dueTxt(t.due)}</td><td>${who(t.by, '', 22)}</td></tr>`).join('') : '').join('') || `<tr><td colspan="5">${empty('ListTodo', 'No tasks assigned to you')}</td></tr>`}
     </tbody></table></div></section>`;
  },
});

// ===== EXECUTIVE =====
function deptStats(d) {
  const ts = S.tasks.filter(t => t.dept === d);
  const open = ts.filter(t => !['done', 'idea', 'backlog'].includes(t.status)), done = ts.filter(t => t.status === 'done');
  const od = open.filter(overdue).length, stuck = S.requests.filter(r => r.status === 'pending' && curStep(r) && U(curStep(r).approver)?.dept === d && Date.now() - r.created > 48 * 36e5).length;
  const pct = ts.length ? Math.round(done.length / (done.length + open.length || 1) * 100) : 0;
  const status = od >= 2 || stuck >= 2 ? ['At risk', 'amber'] : ['On track', 'green'];
  return { open: open.length, done: done.length, od, stuck, pct, status, inbound: S.requests.filter(r => r.toDept === d).length };
}
view('exec', {
  title: 'Executive Dashboard', crumb: 'Company overview', need: u => seesExec(u),
  render() {
    const u = me(), dep = deptsOf(u);
    if (UI.execDept && dep.includes(UI.execDept)) return execDeptHTML(UI.execDept);
    const tasks = S.tasks.filter(t => dep.includes(t.dept));
    const active = tasks.filter(t => !['done', 'idea', 'backlog'].includes(t.status)).length;
    const pend = S.requests.filter(r => r.status === 'pending' && (dep.includes(r.toDept) || dep.includes(r.fromDept)));
    const stuck = pend.filter(r => Date.now() - r.created > 48 * 36e5);
    const od = tasks.filter(overdue).length;
    const flows = {}; S.requests.filter(r => dep.includes(r.toDept)).forEach(r => { const k = r.fromDept + '→' + r.toDept; flows[k] = (flows[k] || 0) + 1; });
    const flowList = Object.entries(flows).sort((a, b) => b[1] - a[1]).slice(0, 6), fmax = Math.max(1, ...flowList.map(f => f[1]));
    return `<div class="bar"><span class="small muted">${u.role === 'boss' ? 'All departments' : 'Your branch: ' + dep.join(', ')} · live from the system</span></div>
     <div class="kpis">${kpi('Active work', active, `${tasks.filter(t => t.status === 'done').length} finished`, 'green', 'Activity', 'var(--info)')}${kpi('Waiting for approval', pend.length, `${stuck.length} waiting over 2 days`, stuck.length ? 'amber' : 'green', 'Inbox', 'var(--warn)')}${kpi('Overdue tasks', od, od ? 'Across ' + new Set(tasks.filter(overdue).map(t => t.dept)).size + ' departments' : 'Nothing late', od ? 'red' : 'green', 'CircleAlert', 'var(--bad)')}${kpi('Cross-team requests', S.requests.filter(r => dep.includes(r.toDept)).length, 'Raised to these departments', 'gray', 'Repeat', 'var(--violet)')}</div>
     <div class="split3">
      <section class="card"><div class="ch">Department health <span class="sub">click a row for details</span></div><div class="tw"><table><thead><tr><th>Department</th><th>Led by</th><th class="num">Active</th><th style="min-width:140px">Done share</th><th class="num">Overdue</th><th>Stuck approvals</th><th>Status</th></tr></thead><tbody>
       ${dep.map(d => { const s = deptStats(d); return `<tr class="click" data-dept="${d}"><td>${dpill(d)}</td><td style="white-space:nowrap">${av(hodOf(d), 22)} <span class="small">${esc(nm(hodOf(d)))}</span></td><td class="num"><b>${s.open}</b></td><td><div style="display:flex;align-items:center;gap:8px"><div style="flex:1">${meter(s.pct, DEPTS[d].c)}</div><span class="xs muted tnum">${s.pct}%</span></div></td><td class="num">${s.od ? `<b style="color:var(--bad)">${s.od}</b>` : '<span class="muted">0</span>'}</td><td>${s.stuck ? pill(s.stuck + ' over 2 days', 'amber') : '<span class="muted">—</span>'}</td><td>${pill(s.status[0], s.status[1], 1)}</td></tr>`; }).join('')}
      </tbody></table></div>
       <div class="ch" style="padding-top:16px">Work finished vs new work <span class="sub">per week</span></div><div class="cb">${lines([{ d: [58, 62, 66, 64, 71, 74, 78, 82], c: 'var(--teal)', fill: 1 }, { d: [64, 66, 70, 69, 72, 73, 75, 76], c: 'var(--accent)', dash: 1 }], ['W40', 'W41', 'W42', 'W43', 'W44', 'W45', 'W46', 'W47'], { h: 150 })}<div class="xs muted" style="display:flex;gap:14px;margin-top:6px"><span>${ic('Minus', 12)} Finished</span><span style="color:var(--accent)">- - New</span></div></div></section>
      <div class="grid">
       <section class="card"><div class="ch">Stuck approvals ${pill(String(stuck.length), stuck.length ? 'red' : 'green')}</div><div class="cb" style="display:flex;flex-direction:column;gap:10px">${stuck.length ? stuck.slice(0, 6).map(r => `<button class="soft" data-req="${r.id}" style="display:flex;align-items:center;gap:10px;padding:9px 10px;text-align:left">${av(curStep(r).approver, 30)}<div style="flex:1;min-width:0"><b class="small">${esc(r.title)}</b><div class="xs muted">with ${esc(nm(curStep(r).approver))} · ${esc(stepLabel(r, curStep(r)))}</div></div>${pill(ago(r.created).replace(' ago', ''), 'red')}</button>`).join('') : '<span class="small muted">No approval has waited more than 2 days.</span>'}</div></section>
       <section class="card"><div class="ch">Request flow</div><div class="cb" style="display:flex;flex-direction:column;gap:11px">${flowList.map(([k, n]) => { const [a, b] = k.split('→'); return `<div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${DEPTS[a] ? dpill(a) : pill(esc(a), 'gray')}${ic('ArrowRight', 13)}${dpill(b)}<b style="margin-left:auto" class="tnum">${n}</b></div><div style="margin-top:5px">${meter(n / fmax * 100, DEPTS[b].c)}</div></div>`; }).join('') || '<span class="small muted">No requests yet.</span>'}</div></section>
      </div></div>`;
  },
  mount(root) {
    root.querySelectorAll('[data-dept]').forEach(r => r.onclick = () => { UI.execDept = r.dataset.dept; rerender(); });
    const b = root.querySelector('#execback'); if (b) b.onclick = () => { UI.execDept = null; rerender(); };
    root.querySelectorAll('[data-ed]').forEach(x => x.onclick = () => { UI.execDept = x.dataset.ed; rerender(); });
  },
});
function execDeptHTML(d) {
  const s = deptStats(d), ms = teamOf(d), dep = deptsOf();
  const src = {}; S.requests.filter(r => r.toDept === d).forEach(r => src[r.fromDept] = (src[r.fromDept] || 0) + 1);
  const srcL = Object.entries(src).sort((a, b) => b[1] - a[1]);
  const od = S.tasks.filter(t => t.dept === d && overdue(t));
  return `<div class="bar"><button class="btn btn-ghost" id="execback">${ic('ArrowLeft', 15)}All departments</button><div class="seg">${dep.map(x => `<button class="${x === d ? 'on' : ''}" data-ed="${x}">${x}</button>`).join('')}</div></div>
   <div class="kpis"><div class="card kpi" style="display:flex;align-items:center;gap:14px">${av(hodOf(d), 48)}<div><div class="xs muted">Head of department</div><b style="font-size:16px">${esc(nm(hodOf(d)))}</b><div class="xs muted">${esc(U(hodOf(d))?.title || '')}</div></div></div>${kpi('Active tasks', s.open, '', 'gray', 'ListTodo', DEPTS[d].c)}${kpi('Finished', s.done, s.pct + '% of all work', 'green', 'CircleCheck', 'var(--ok)')}${kpi('Overdue', s.od, '', s.od ? 'red' : 'green', 'CircleAlert', 'var(--bad)')}</div>
   <div class="split3"><section class="card"><div class="ch">People and workload</div><div class="cb" style="display:flex;flex-direction:column;gap:16px">${ms.map(m => { const n = openTasks(d, m.id).length, p = Math.min(100, n * 14); return `<div style="display:flex;align-items:center;gap:12px">${av(m.id, 36)}<div style="flex:1;min-width:0"><div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b>${esc(m.name)}</b><span class="xs muted">${esc(m.title)}</span><b style="margin-left:auto" class="tnum">${n} open</b></div><div style="margin-top:7px">${meter(p, p > 80 ? 'var(--bad)' : DEPTS[d].c)}</div></div></div>`; }).join('')}</div></section>
   <div class="grid"><section class="card"><div class="ch">Where requests come from</div><div class="cb" style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">${donut(srcL.map(([k, v]) => [k, v, DEPTS[k]?.c || 'var(--mute2)']), s.inbound, 'requests', 130)}${legend(srcL.map(([k, v]) => [k, DEPTS[k]?.c || 'var(--mute2)', v]))}</div></section>
   <section class="card"><div class="ch">Overdue ${pill(String(od.length), od.length ? 'red' : 'green')}</div><div class="tw"><table><tbody>${od.map(t => `<tr class="click" data-task="${t.id}"><td class="small"><b>${esc(t.title)}</b></td><td>${av(t.assignee, 22)}</td><td>${pill(-daysFrom(t.due) + ' d late', 'red')}</td></tr>`).join('') || `<tr><td class="small muted">Nothing overdue.</td></tr>`}</tbody></table></div></section></div></div>`;
}

// ===== ORG CHART =====
view('org-chart', {
  title: 'Org chart', crumb: 'Company',
  render() {
    const kids = id => S.users.filter(u => u.to === id && u.status !== 'inactive');
    const node = (u, depth) => `<div style="margin-left:${depth ? 22 : 0}px;border-left:${depth ? '2px solid var(--line)' : '0'};padding-left:${depth ? 14 : 0}px">
      <div class="soft" style="display:inline-flex;align-items:center;gap:10px;padding:8px 12px;margin:5px 0;min-width:min(300px,100%)">${av(u.id, 32)}<div style="min-width:0"><b class="small">${esc(u.name)}</b><div class="xs muted">${esc(u.title)}</div></div><span style="margin-left:auto;display:flex;gap:4px">${DEPTS[u.dept] ? dpill(u.dept) : ''}${u.role !== 'staff' ? pill(roleLabel(u.role), u.role === 'boss' ? 'amber' : u.role === 'director' ? 'purple' : 'blue') : ''}</span></div>
      ${kids(u.id).map(k => node(k, depth + 1)).join('')}</div>`;
    return `<section class="card" style="padding:18px"><div class="xs muted" style="margin-bottom:12px">${ic('Info', 12)} Who reports to whom decides what each person can see and approve. HR and IT update it through approved role changes.</div><div style="overflow-x:auto">${node(U('BO'), 0)}</div></section>`;
  },
});

// ===== REQUEST FORMS (HOD config) =====
view('request-forms', {
  title: 'Request forms', crumb: 'What other departments can ask you for', need: u => isLead(u),
  render() {
    const dep = deptsOf();
    const list = CATALOG.filter(c => !c.internal && dep.includes(c.to));
    if (!list.length) return empty('SlidersHorizontal', 'No request forms for your departments');
    const sel = list.find(c => c.id === UI.cfg) || list[0]; UI.cfg = sel.id;
    return `<div class="split3" style="grid-template-columns:minmax(0,.7fr) minmax(0,1.6fr)">
     <section class="card" style="padding:12px;display:flex;flex-direction:column;gap:6px"><div class="sec" style="padding:4px">Your request types</div>${list.map(c => `<button class="btn btn-sm ${c.id === sel.id ? 'btn-primary' : 'btn-ghost'}" style="justify-content:flex-start" data-cfg="${c.id}">${ic(c.icon, 14)}${esc(c.to)} · ${esc(c.name)}</button>`).join('')}</section>
     <div class="grid">
      <section class="card"><div class="ch">Form fields <span class="sub">${esc(sel.name)}</span></div><div class="tw"><table><thead><tr><th>Field</th><th>Type</th><th>Required</th></tr></thead><tbody>${sel.fields.map(([k, l, t, req], i) => `<tr><td><b class="small">${esc(l)}</b></td><td class="small muted">${esc(t)}</td><td><button class="chk ${req ? 'on' : ''}" data-req-i="${i}" style="text-decoration:none"><span class="box">${req ? ic('Check', 12) : ''}</span><span class="small" style="text-decoration:none;color:var(--ink2)">${req ? 'Required' : 'Optional'}</span></button></td></tr>`).join('')}</tbody></table></div>
       <form class="cb" id="addfld" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><input class="inp" style="flex:1;min-width:160px" id="nfl" placeholder="New field label" aria-label="New field label"><select class="inp" id="nft" style="width:auto" aria-label="Field type"><option value="text">Short text</option><option value="textarea">Long text</option><option value="date">Date</option><option value="number">Number</option></select><button class="btn btn-ghost">${ic('Plus', 14)}Add field</button></form></section>
      <section class="card"><div class="ch">Approval steps</div><div class="cb" style="display:flex;flex-direction:column;gap:8px">${sel.route.map((st, i) => `<div class="soft" style="display:flex;align-items:center;gap:12px;padding:10px 12px"><span class="av" style="width:26px;height:26px;background:var(--deep);font-size:12px">${i + 1}</span><div style="flex:1"><b class="small">${esc(st.label)}</b><div class="xs muted">${st.kind === 'reqHOD' ? 'Requester’s own HOD' : st.kind === 'hod' ? 'HOD of ' + (st.dept === '$to' ? sel.to : st.dept) : st.kind === 'director' ? 'Director of the branch' : st.kind === 'user' ? nm(st.user) : 'System admin'}${st.when ? ' · only when ' + st.when.replace('>', ' over RM ') : ''}${st.assign ? ' · picks who does the work' : ''}</div></div>${st.kind === 'reqHOD' ? `<button class="btn btn-sm btn-ghost" data-drop="${i}">Remove</button>` : ic('Lock', 14)}</div>`).join('')}
       ${!sel.route.some(s => s.kind === 'reqHOD') ? `<button class="btn btn-ghost btn-sm" id="addhod" style="align-self:flex-start">${ic('Plus', 14)}Add “Requester’s HOD” step</button>` : ''}
       <div class="fld" style="max-width:260px"><label for="sla">Reply within</label><select class="inp" id="sla">${['4 hours', '1 day', '2 days', '3 days'].map(x => `<option ${x === sel.sla ? 'selected' : ''}>${x}</option>`).join('')}</select><span class="hint">Late requests escalate to the director.</span></div></div></section>
     </div></div>`;
  },
  mount(root) {
    const sel = CAT[UI.cfg]; const keep = () => { S.cfg = S.cfg || {}; S.cfg[sel.id] = { fields: sel.fields, route: sel.route, sla: sel.sla }; save(); rerender(); toast('Saved. New requests use this setup.'); };
    root.querySelectorAll('[data-cfg]').forEach(b => b.onclick = () => { UI.cfg = b.dataset.cfg; rerender(); });
    root.querySelectorAll('[data-req-i]').forEach(b => b.onclick = () => { const f = sel.fields[+b.dataset.reqI]; f[3] = f[3] ? 0 : 1; keep(); });
    root.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => { sel.route.splice(+b.dataset.drop, 1); keep(); });
    const ah = root.querySelector('#addhod'); if (ah) ah.onclick = () => { sel.route.unshift({ kind: 'reqHOD', label: 'Your HOD' }); keep(); };
    root.querySelector('#sla').onchange = e => { sel.sla = e.target.value; keep(); };
    root.querySelector('#addfld').addEventListener('submit', e => { e.preventDefault(); const l = root.querySelector('#nfl').value.trim(); if (!l) return; sel.fields.splice(sel.fields.length - 1, 0, ['x' + Date.now().toString(36), l, root.querySelector('#nft').value, 0]); keep(); });
  },
});
function applyCfg() { Object.entries(S.cfg || {}).forEach(([id, o]) => { if (CAT[id]) Object.assign(CAT[id], o); }); }

// ===== USERS & ROLES (system admin) =====
view('admin-users', {
  title: 'Users & roles', crumb: 'System admin', need: u => hasPerm(u, 'sysadmin') || u.role === 'boss',
  render() {
    const admin = hasPerm(me(), 'sysadmin');
    const tab = UI.admTab || 'users';
    const q = (UI.admQ || '').toLowerCase();
    const users = S.users.filter(u => !q || (u.name + u.empId + u.dept + u.title).toLowerCase().includes(q));
    return `<div class="tabs">${[['users', 'Accounts'], ['audit', 'Audit log']].map(([k, l]) => `<button class="tab ${tab === k ? 'on' : ''}" data-at="${k}">${l}</button>`).join('')}</div>
     ${!admin ? `<div class="soft small" style="padding:10px 12px">${ic('Eye', 14)} View only. Changes are made by the system admin.</div>` : ''}
     ${tab === 'users' ? `<div class="bar"><input class="inp" id="admq" style="max-width:300px" placeholder="Search name, ID or department" value="${esc(UI.admQ || '')}" aria-label="Search users"><span class="r xs muted">New accounts come from HR onboarding and go through approval.</span></div>
     <section class="card"><div class="tw"><table><thead><tr><th>Person</th><th>Employee ID</th><th>Department</th><th>Role</th><th>Status</th><th>Last sign-in</th><th></th></tr></thead><tbody>
      ${users.map(u => `<tr><td>${who(u.id, u.title, 30)}</td><td class="small tnum">${esc(u.empId)}</td><td>${DEPTS[u.dept] ? dpill(u.dept) : `<span class="small">${esc(u.dept)}</span>`}</td><td>${pill(roleLabel(u.role), u.role === 'staff' ? 'gray' : u.role === 'hod' ? 'blue' : u.role === 'director' ? 'purple' : 'amber')}${(u.perms || []).length ? ` <span class="xs muted">+${u.perms.length} extra</span>` : ''}</td><td>${u.status === 'active' ? (u.mustChange ? pill('Must set password', 'amber', 1) : pill('Active', 'green', 1)) : u.status === 'locked' ? pill('Locked', 'red', 1) : pill('Inactive', 'gray', 1)}</td><td class="xs muted">${u.lastLogin ? ago(u.lastLogin) : 'Never'}</td>
       <td style="white-space:nowrap">${admin && u.id !== S.session ? `${u.status === 'locked' ? `<button class="btn btn-sm btn-ghost" data-ua="unlock" data-u="${u.id}">Unlock</button> ` : ''}<button class="btn btn-sm btn-ghost" data-ua="reset" data-u="${u.id}">Reset password</button> <button class="btn btn-sm btn-ghost" data-ua="role" data-u="${u.id}">Change role</button> ${u.status !== 'inactive' ? `<button class="btn btn-sm btn-no" data-ua="off" data-u="${u.id}">Switch off</button>` : ''}` : ''}</td></tr>`).join('')}
     </tbody></table></div></section>` : `<section class="card"><div class="tw"><table><thead><tr><th>When</th><th>Who</th><th>What happened</th></tr></thead><tbody>${S.audit.slice(0, 80).map(a => `<tr><td class="xs muted" style="white-space:nowrap">${new Date(a.t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${who(a.who, '', 22)}</td><td class="small">${esc(a.text)}</td></tr>`).join('')}</tbody></table></div></section>`}`;
  },
  mount(root) {
    root.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { UI.admTab = b.dataset.at; rerender(); });
    const q = root.querySelector('#admq'); if (q) q.addEventListener('change', () => { UI.admQ = q.value; rerender(); });
    root.querySelectorAll('[data-ua]').forEach(b => b.onclick = () => {
      const u = U(b.dataset.u), a = b.dataset.ua;
      if (a === 'unlock') { u.status = 'active'; u.fails = 0; audit(`Unlocked ${u.empId} (${u.name})`); save(); rerender(); toast(`${u.name} can sign in again`); }
      if (a === 'reset') { const p = tempPassword(); u.password = p; u.mustChange = true; u.status = u.status === 'locked' ? 'active' : u.status; u.fails = 0; audit(`Reset password for ${u.empId} (${u.name})`); save(); rerender(); modal(`<h2>New one-time password</h2><div class="slip"><div class="xs muted">Give this to ${esc(u.name)} in person. It is shown once, and they must change it at the next sign-in.</div><div class="row" style="gap:24px"><div><div class="xs muted">Employee ID</div><div class="cred">${esc(u.empId)}</div></div><div><div class="xs muted">One-time password</div><div class="cred">${esc(p)}</div></div></div></div><div class="bar"><span class="r"><button class="btn btn-primary" data-close>Done</button></span></div>`); }
      if (a === 'off') modal(`<h2>Switch off ${esc(u.name)}’s account?</h2><p class="muted small">Use this when someone leaves. They can no longer sign in. Their tasks and history stay in the system.</p><div class="bar"><span class="r"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-no" id="dooff">Switch off</button></span></div>`, m => m.querySelector('#dooff').onclick = () => { u.status = 'inactive'; audit(`Switched off ${u.empId} (${u.name})`); save(); closeModal(); rerender(); toast('Account switched off'); });
      if (a === 'role') modal(`<h2>Change role · ${esc(u.name)}</h2><p class="small muted">Role changes go through approval: HOD, then director, then system admin applies it.</p><form id="rcf" class="form">${field('rc_role', 'New role', 'select', { options: [['staff', 'Staff'], ['hod', 'HOD'], ['director', 'Director']], value: u.role })}${field('rc_title', 'Job title', 'text', { value: u.title })}${field('rc_why', 'Reason', 'textarea', { full: 1, req: 1 })}<div class="bar full"><span class="r"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-accent">Send for approval</button></span></div></form>`, m => m.querySelector('#rcf').addEventListener('submit', e => { e.preventDefault(); const f = formData(e.target); const r = createRequest('hr-role', { title: `Role change: ${u.name} → ${roleLabel(f.rc_role)}`, userId: u.id, dept: DEPTS[u.dept] ? u.dept : 'HR', role: f.rc_role, jobTitle: f.rc_title, brief: f.rc_why }, S.session, { prefix: 'ROLE' }); audit(`Requested role change for ${u.name}`); save(); closeModal(); rerender(); toast(`Sent to ${nm(curStep(r)?.approver)} for approval`); }));
    });
  },
});

// ===== DIRECT MESSAGES (Discord-style) =====
view('chat', {
  title: () => { const w = UI.chatWith || ('ch:' + me().dept); return w.startsWith('ch:') ? '# ' + teamName(w.slice(3)) : nm(w); },
  crumb: () => (UI.chatWith || '').startsWith('ch:') || !UI.chatWith ? 'Team channel' : 'Direct message',
  render() {
    const u = me();
    let w = UI.chatWith || ('ch:' + u.dept);
    if (!w.startsWith('ch:') && !chatPeers(u).some(p => p.id === w)) w = 'ch:' + u.dept;
    if (w.startsWith('ch:') && w !== 'ch:' + u.dept) w = 'ch:' + u.dept;
    UI.chatWith = w;
    const key = chatKey(w), msgs = S.chats[key] || [];
    (S.reads[S.session] = S.reads[S.session] || {})[key] = msgs.length;
    const ch = w.startsWith('ch:'), mem = ch ? S.users.filter(x => x.dept === u.dept && x.status === 'active') : [U(w), u];
    let last = null;
    const rows = msgs.map((m, mi) => { const grouped = last && last.by === m.by && m.t - last.t < 5 * 6e4; last = m; const time = new Date(m.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      return grouped ? `<div class="msg cont" data-msg="${key}|#${mi}"><span class="xs muted mtime">${time}</span><div>${esc(m.text)}</div></div>` : `<div class="msg" data-msg="${key}|#${mi}">${av(m.by, 36)}<div style="min-width:0"><div><b>${esc(nm(m.by))}</b> <span class="xs muted">${new Date(m.t).toDateString() === new Date().toDateString() ? 'Today' : fmtD(iso(m.t))} ${time}</span></div><div>${esc(m.text)}</div></div></div>`; }).join('');
    return `<section class="card chatwin">
     <div style="display:flex;flex-direction:column;min-width:0;min-height:540px">
      <div style="padding:12px 16px;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:10px;flex-wrap:wrap">${ch ? `<span class="kpi-ic" style="--c:${DEPTS[u.dept]?.c || 'var(--mute)'}">${ic('Hash', 16)}</span><div><b>${esc(teamName(u.dept))}</b><div class="xs muted">Everyone in ${esc(u.dept)} · ${mem.length} members</div></div>` : `${who(w, U(w)?.title, 32)}`}<span class="xs muted" style="margin-left:auto;display:flex;gap:5px;align-items:center">${ic('Lock', 12)}${ch ? 'Only your department can read this channel' : 'Only the two of you can read this'}</span></div>
      <div id="chatlog" style="flex:1;padding:14px 16px;display:flex;flex-direction:column;gap:2px;overflow-y:auto;max-height:calc(100vh - 290px)">${rows || `<div class="empty">${ic('MessageCircle', 28)}<b>Start the conversation</b></div>`}
       <div class="soft xs" style="padding:8px 10px;align-self:center;margin-top:12px">${ic('Info', 12)} Need work from another department? Use Raise Request so the approval stays on record.</div></div>
      <form id="chatf" class="ai-box" style="margin:12px"><input id="chatin" placeholder="Message ${ch ? '#' + esc(teamName(u.dept)) : esc(nm(w))}" aria-label="Message" autocomplete="off"><button class="ai-go" aria-label="Send">${ic('Send', 14)}</button></form>
     </div>
     <aside style="border-left:1px solid var(--line);padding:14px;display:flex;flex-direction:column;gap:6px" class="chatside"><div class="sec">${ch ? 'Members' : 'About'}</div>
      ${mem.map(p => `<div style="display:flex;align-items:center;gap:9px;padding:4px 0"><span style="position:relative;display:inline-flex">${av(p.id, 30)}<i class="pres ${isOnline(p.id) ? 'on' : ''}" style="border-color:var(--surface)"></i></span><span style="min-width:0"><b class="small">${esc(p.name)}</b><br><span class="xs muted">${esc(p.title)}</span></span></div>`).join('')}</aside></section>`;
  },
  mount(root) {
    const lg = root.querySelector('#chatlog'); lg.scrollTop = lg.scrollHeight;
    root.querySelector('#chatf').addEventListener('submit', e => { e.preventDefault(); const v = root.querySelector('#chatin').value.trim(); if (!v) return; const k = chatKey(UI.chatWith); (S.chats[k] = S.chats[k] || []).push({ by: S.session, text: v, t: Date.now() }); save(); rerender(); setTimeout(() => $('#chatin')?.focus(), 0); });
    root.querySelector('#chatin').focus();
  },
});

// ===== CARD DESIGN (HOD) =====
view('card-design', {
  title: 'Card design', crumb: () => (UI.ws || '') + ' · what every card has', need: u => isLead(u),
  render() {
    const d = wsDept(); if (!d || !leadOf(d)) return empty('Lock', 'Only the HOD can design cards');
    const tpl = tplOf(d);
    const sample = { id: 'SAMPLE', dept: d, title: 'Sample card title', assignee: members(d)[0]?.id, due: dd(3), prio: 'High', cover: { kind: 'grad', v: COVERS[0], text: 'SAMPLE' }, labels: tpl.labels.slice(0, 2).map(l => l[0]), cf: Object.fromEntries(tpl.fields.map(([k, l, ty, o]) => [k, ty === 'select' ? (o || [])[0] || '' : 'Example'])), files: [], check: [[1, 'First step'], [0, 'Second step']], comments: [], tags: [] };
    return `<div class="split3"><div class="grid">
     <section class="card"><div class="ch">Card fields <span class="sub">shown on every ${esc(d)} card</span></div><div class="tw"><table><thead><tr><th>Field</th><th>Type</th><th>Options</th><th></th></tr></thead><tbody>
      ${tpl.fields.map(([k, l, ty, o], i) => `<tr><td><b class="small">${esc(l)}</b></td><td class="small muted">${{ text: 'Short text', textarea: 'Long text', date: 'Date', number: 'Number', select: 'Dropdown' }[ty] || ty}</td><td class="xs muted">${esc((o || []).join(', '))}</td><td style="white-space:nowrap"><button class="btn btn-sm btn-ghost" data-fup="${i}" aria-label="Move up">${ic('ArrowUp', 13)}</button> <button class="btn btn-sm btn-ghost" data-fdel="${i}">Remove</button></td></tr>`).join('') || `<tr><td colspan="4" class="small muted">No custom fields yet.</td></tr>`}</tbody></table></div>
      <form id="addf" class="cb" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><input class="inp" id="fl" placeholder="Field name, e.g. Platform" style="flex:1;min-width:150px" aria-label="Field name"><select class="inp" id="ft" style="width:auto" aria-label="Field type"><option value="text">Short text</option><option value="select">Dropdown</option><option value="date">Date</option><option value="number">Number</option><option value="textarea">Long text</option></select><input class="inp" id="fo" placeholder="Dropdown options, comma separated" style="flex:1;min-width:180px" aria-label="Options"><button class="btn btn-primary">${ic('Plus', 14)}Add field</button></form></section>
     <section class="card"><div class="ch">Labels</div><div class="cb" style="display:flex;gap:8px;flex-wrap:wrap">${tpl.labels.map(([n, c], i) => `<span class="lbl" style="background:${c};padding:4px 6px 4px 10px;display:inline-flex;gap:6px;align-items:center">${esc(n)}<button class="ldel" data-ldel="${i}" aria-label="Remove ${esc(n)}">${ic('X', 11)}</button></span>`).join('')}</div>
      <form id="addl" class="cb" style="display:flex;gap:8px;flex-wrap:wrap"><input class="inp" id="ln" placeholder="Label name" style="flex:1;min-width:150px" aria-label="Label name"><div style="display:flex;gap:5px;align-items:center">${LABEL_COLORS.map((c, i) => `<label style="cursor:pointer"><input type="radio" name="lc" value="${c}" ${i === 0 ? 'checked' : ''} class="hide"><span class="sw" style="background:${c};display:block"></span></label>`).join('')}</div><button class="btn btn-primary">${ic('Plus', 14)}Add label</button></form></section>
     </div>
     <section class="card" style="padding:16px"><div class="sec" style="margin-bottom:10px">Preview</div><div style="background:var(--sunken);border-radius:12px;padding:10px;max-width:300px;pointer-events:none">${tkCard(sample)}</div><div class="xs muted" style="margin-top:12px">Changes apply to all ${esc(d)} cards straight away. Anyone in the team can add a cover photo or attachments to a card.</div></section></div>`;
  },
  mount(root) {
    const d = wsDept(); if (!d) return; const tpl = tplOf(d); const done = m => { save(); rerender(); toast(m); };
    root.querySelectorAll('[data-fdel]').forEach(b => b.onclick = () => { tpl.fields.splice(+b.dataset.fdel, 1); done('Field removed'); });
    root.querySelectorAll('[data-fup]').forEach(b => b.onclick = () => { const i = +b.dataset.fup; if (i) { [tpl.fields[i - 1], tpl.fields[i]] = [tpl.fields[i], tpl.fields[i - 1]]; done('Order saved'); } });
    root.querySelectorAll('[data-ldel]').forEach(b => b.onclick = () => { tpl.labels.splice(+b.dataset.ldel, 1); done('Label removed'); });
    root.querySelector('#addf')?.addEventListener('submit', e => { e.preventDefault(); const l = root.querySelector('#fl').value.trim(); if (!l) return; const ty = root.querySelector('#ft').value; tpl.fields.push(['f' + Date.now().toString(36), l, ty, ty === 'select' ? root.querySelector('#fo').value.split(',').map(x => x.trim()).filter(Boolean) : undefined]); done('Field added'); });
    root.querySelector('#addl')?.addEventListener('submit', e => { e.preventDefault(); const n = root.querySelector('#ln').value.trim(); if (!n) return; tpl.labels.push([n, (root.querySelector('[name=lc]:checked') || {}).value || LABEL_COLORS[0]]); done('Label added'); });
  },
});

// ===== DEPARTMENT DASHBOARD (overview, timeline, workload) =====
view('dashboard', {
  title: () => isStaff() ? 'My dashboard' : 'Dashboard', crumb: () => UI.ws || '', wide: true, need: u => deptsOf(u).length > 0,
  render() {
    const d = wsDept(); if (!d) return '';
    const tab = UI.dashTab || 'overview';
    const ws = DEPTS[d].boards ? boardsOf(d) : [];
    const wsSel = ws.find(b => b.id === UI.dashWs) ? UI.dashWs : '';
    const inScope = t => t.dept === d && inMyScope(t) && (!wsSel || (t.board || inboxBoard(d)?.id) === wsSel);
    const ts = S.tasks.filter(inScope);
    const open = ts.filter(t => !['done', 'idea', 'backlog'].includes(t.status));
    const head = `<div class="bar"><div class="seg">${[['overview', 'Overview', 'LayoutDashboard'], ['timeline', 'Timeline', 'ChartGantt'], ['workload', 'Workload', 'ChartColumn']].map(([k, l, i]) => `<button data-dt="${k}" class="${tab === k ? 'on' : ''}">${ic(i, 14)}${l}</button>`).join('')}</div>
      ${ws.length ? `<select class="inp" style="width:auto" id="dashws" aria-label="Workspace"><option value="">All workspaces</option>${ws.map(b => `<option value="${b.id}" ${b.id === wsSel ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>` : ''}
      ${tab === 'timeline' ? personFilter(d, 'dash') + tlScaleSeg() : ''}<span class="pill" style="--c:var(--teal)">${ic('Lock', 11)}${isStaff() ? 'Only your own work' : me().role === 'hod' ? 'You and ' + reportsOf(S.session).length + ' people who report to you' : me().role === 'director' ? 'Your branch' : 'Everyone'}</span><span class="r xs muted" style="align-self:center">${tab === 'timeline' ? `${ic('MousePointerClick', 13)} Drag a bar to move it, drag its ends to shorten or lengthen` : ''}</span></div>`;
    if (tab === 'timeline') {
      const ppl = teamOf(d).concat(isStaff() || members(d).some(m => m.id === S.session) ? [] : []).filter(m => !UI.board.dash || m.id === UI.board.dash);
      const groups = ppl.map(m => ({ head: `${av(m.id, 22)} ${esc(m.name)} ${openTasks(d, m.id).length >= 5 ? pill('High load', 'red') : ''}`, items: open.filter(t => t.assignee === m.id && t.due).map(t => ({ name: t.title, start: t.start, due: t.due, c: BARC[t.status] || DEPTS[d].c, task: t.id, tag: t.requestId ? dpill(R(t.requestId).fromDept) : '' })) })).filter(g => g.items.length);
      const pend = pendingTo(d).filter(r => r.fields.needed);
      if (pend.length && !UI.board.dash && !isStaff()) groups.push({ head: `${ic('Clock', 15)} Waiting for approval`, items: pend.map(r => ({ name: r.title, start: dd(0), due: r.fields.needed, c: '#D97706', dash: 1, req: r.id, label: 'Waiting for approval' })) });
      return head + (groups.length ? ganttHTML(groups) : `<section class="card">${empty('ChartGantt', 'Nothing with dates yet')}</section>`) + `<div class="xs muted" style="display:flex;gap:14px;flex-wrap:wrap"><span>${ic('Info', 12)} Click a bar to open the card. Right-click it for more.</span><span style="display:flex;gap:6px;align-items:center"><i style="width:12px;height:12px;border-radius:3px;border:2px dashed var(--warn)"></i>Waiting for approval</span><span style="display:flex;gap:6px;align-items:center"><i style="width:2px;height:12px;background:var(--accent)"></i>Today</span></div>`;
    }
    if (tab === 'workload') {
      const { days, map } = hoursMap(d, 10, inScope);
      const tot = Object.entries(map).map(([id, a]) => [id, a.reduce((x, y) => x + y, 0)]).sort((a, z) => z[1] - a[1]);
      const busy = tot[0], free = tot[tot.length - 1];
      const movable = busy && open.find(t => t.assignee === busy[0] && ['todo', 'ready'].includes(t.status));
      return head + `<section class="card"><div class="ch">Planned hours per day <span class="sub">8 h is a full day</span></div><div class="cb tw">
       <div class="heat" style="grid-template-columns:190px repeat(${days.length},minmax(44px,1fr));min-width:680px"><span></span>${days.map(x => `<span class="xs muted" style="text-align:center;font-weight:600">${'SMTWTFS'[new Date(x + 'T00:00:00').getDay()]} ${new Date(x + 'T00:00:00').getDate()}</span>`).join('')}
       ${Object.entries(map).map(([id, a]) => `<span>${who(id, a.reduce((x, y) => x + y, 0) + ' h · ' + openTasks(d, id).length + ' open', 28)}</span>${a.map(h => `<span class="c" style="background:${heatC(h)};color:${h >= 3 ? '#fff' : 'var(--ink2)'}">${h}h</span>`).join('')}`).join('')}</div>
       ${movable && free && busy[0] !== free[0] ? `<div class="soft" style="margin-top:16px;padding:12px 14px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">${ic('TriangleAlert', 18)}<div style="flex:1;min-width:200px"><b>${esc(nm(busy[0]))} has the most planned hours.</b><div class="small muted">Move “${esc(movable.title)}” to ${esc(nm(free[0]))}, who has the most free time.</div></div><button class="btn btn-teal" id="rebal" data-t="${movable.id}" data-to="${free[0]}">${ic('Repeat', 14)}Move to ${esc(nm(free[0]).split(' ')[0])}</button></div>` : ''}</div></section>`;
    }
    const src = {}; S.requests.filter(r => r.toDept === d).forEach(r => src[r.fromDept] = (src[r.fromDept] || 0) + 1);
    const cols = DEPTS[d].boards && wsSel ? S.boards.find(b => b.id === wsSel).lists.map(l => [l.role, l.name + (l.who ? ' · ' + nm(l.who).split(' ')[0] : ''), l.who ? U(l.who).c : l.c, l.who]) : (BOARDS[d] || []).map(c => [c[0], c[1], c[2]]);
    return head + `<div class="kpis">${kpi('Open work', open.length, `${open.filter(t => t.due && daysFrom(t.due) >= 0 && daysFrom(t.due) <= 6).length} due this week`, 'blue', 'ListTodo', DEPTS[d].c)}${kpi('Overdue', open.filter(overdue).length, '', open.filter(overdue).length ? 'red' : 'green', 'CircleAlert', 'var(--bad)')}${isStaff() ? kpi('My open requests', S.requests.filter(r => r.from === S.session && !['done', 'rejected'].includes(r.status)).length, 'Raised to other teams', 'gray', 'Send', 'var(--teal)') : kpi('Requests waiting', pendingTo(d).length, 'To be approved', 'amber', 'Inbox', 'var(--warn)')}${kpi('Finished', ts.filter(t => t.status === 'done').length, '', 'green', 'CircleCheck', 'var(--ok)')}</div>
     <div class="split3"><section class="card"><div class="ch">Where the work is</div><div class="cb" style="display:flex;flex-direction:column;gap:10px">${cols.map(([role, l, c, w]) => { const n = ts.filter(t => t.status === role && (!w || t.assignee === w)).length; return `<div style="display:flex;align-items:center;gap:10px"><span class="small" style="width:190px;display:flex;gap:6px;align-items:center"><i style="width:9px;height:9px;border-radius:3px;background:${c}"></i>${esc(l)}</span><div style="flex:1">${meter(n / Math.max(1, ts.length) * 100 * 2.5, c)}</div><b class="tnum" style="width:26px;text-align:right">${n}</b></div>`; }).join('')}</div>
      <div class="ch">Due this week</div><div class="tw"><table><tbody>${open.filter(t => t.due && daysFrom(t.due) <= 6).sort((a, z) => a.due < z.due ? -1 : 1).slice(0, 8).map(t => `<tr class="click" data-task="${t.id}"><td class="small"><b>${esc(t.title)}</b></td><td>${av(t.assignee, 22)}</td><td class="small" style="color:${dueTone(t.due) ? TONE[dueTone(t.due)] : 'inherit'}">${dueTxt(t.due)}</td></tr>`).join('') || '<tr><td class="small muted">Nothing due this week.</td></tr>'}</tbody></table></div></section>
     <div class="grid">${isStaff() ? '' : `<section class="card"><div class="ch">Requests by department</div><div class="cb" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${donut(Object.entries(src).map(([k, v]) => [k, v, DEPTS[k]?.c || 'var(--mute2)']), Object.values(src).reduce((a, z) => a + z, 0), 'requests', 130)}${legend(Object.entries(src).map(([k, v]) => [k, DEPTS[k]?.c || 'var(--mute2)', v]))}</div></section>`}
      ${isStaff() ? '' : `<section class="card"><div class="ch">Your team</div><div class="cb" style="display:flex;flex-direction:column;gap:10px">${teamOf(d).map(m => { const n = openTasks(d, m.id).length; return `<div style="display:flex;align-items:center;gap:10px">${av(m.id, 26)}<span class="small" style="flex:1">${esc(m.name)}</span>${pill(n + ' open', n >= 5 ? 'red' : 'gray')}</div>`; }).join('')}</div></section>`}</div></div>`;
  },
  mount(root) {
    root.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => { UI.dashTab = b.dataset.dt; rerender(); });
    const w = root.querySelector('#dashws'); if (w) w.onchange = () => { UI.dashWs = w.value; rerender(); };
    mountPF(root); mountTlScale(root); mountGantt(root);
    const bt = root.querySelector('#rebal'); if (bt) bt.onclick = () => { const t = T(bt.dataset.t); t.assignee = bt.dataset.to; t.list = null; log(`moved <b>${esc(t.title)}</b> to ${esc(nm(t.assignee))}`, t.dept); save(); rerender(); toast(`${t.title} moved to ${nm(t.assignee)}`); };
  },
});

// ===== INCOMING REQUESTS, classified =====
view('requests-in', {
  title: () => isStaff() ? 'Requests assigned to me' : 'Requests', crumb: () => 'Sent to ' + (UI.ws || 'your team'), need: u => deptsOf(u).length > 0,
  render() {
    const d = wsDept(); if (!d) return '';
    const all = S.requests.filter(r => r.toDept === d && (!isStaff() || T(r.taskId)?.assignee === S.session));
    const mine = r => r.status === 'pending' && curStep(r)?.approver === S.session;
    const stOf = r => r.status === 'pending' ? 'Waiting approval' : r.status === 'rejected' ? 'Rejected' : r.status === 'done' ? 'Done' : reqStatus(r)[0] === 'Your review' ? 'In review' : 'In progress';
    // Tabs answer "what do I need to look at"; the toolbar narrows within a tab.
    const TABS = (isStaff() ? [] : [['action', 'Needs my action', mine], ['waiting', 'Waiting approval', r => r.status === 'pending' && !mine(r)]])
      .concat([['active', 'Active', r => stOf(r) === 'In progress' || stOf(r) === 'In review'], ['closed', 'Closed', r => r.status === 'done' || r.status === 'rejected'], ['all', 'All', () => true]]);
    const F = UI.rqf = UI.rqf || {};
    if (!F.tab || !TABS.some(t => t[0] === F.tab)) F.tab = !isStaff() && all.some(mine) ? 'action' : 'active';
    const inTab = all.filter(TABS.find(t => t[0] === F.tab)[2]);
    const q = (F.q || '').toLowerCase().trim();
    let list = inTab.filter(r => (!F.from || r.fromDept === F.from) && (!F.type || r.type === F.type) && (!F.who || (F.who === '-' ? !T(r.taskId)?.assignee : T(r.taskId)?.assignee === F.who))
      && (!q || (r.title + ' ' + r.id + ' ' + nm(r.from) + ' ' + (r.fields.vendor || '')).toLowerCase().includes(q)));
    const due = r => r.fields.needed || '9999';
    const SORTS = { new: ['Newest first', (a, b) => b.created - a.created], due: ['Needed soonest', (a, b) => due(a) < due(b) ? -1 : due(a) > due(b) ? 1 : 0], old: ['Oldest first', (a, b) => a.created - b.created] };
    F.sort = SORTS[F.sort] ? F.sort : 'new'; list = list.slice().sort(SORTS[F.sort][1]);
    const PAGE = 25, shown = list.slice(0, (F.more || 1) * PAGE);
    const cnt = (fn) => inTab.filter(fn).length;
    const froms = [...new Set(inTab.map(r => r.fromDept))].sort(), types = [...new Set(inTab.map(r => r.type))], whos = [...new Set(inTab.map(r => T(r.taskId)?.assignee).filter(Boolean))];
    const sel = (k, lab, opts) => `<select class="inp rq-sel" data-rq="${k}" aria-label="${lab}"><option value="">${lab}: all</option>${opts.map(([v, l, n]) => `<option value="${esc(v)}" ${F[k] === v ? 'selected' : ''}>${esc(l)} (${n})</option>`).join('')}</select>`;
    const active = ['from', 'type', 'who'].filter(k => F[k]).length + (q ? 1 : 0);
    const stPill = r => { const s = stOf(r); return pill(s === 'Waiting approval' ? (mine(r) ? 'Your decision' : 'Waiting: ' + stepLabel(r, curStep(r))) : s, mine(r) ? 'pink' : { 'Waiting approval': 'amber', 'In progress': 'blue', 'In review': 'purple', Done: 'green', Rejected: 'red' }[s], 1); };
    const late = r => r.fields.needed && r.fields.needed < dd(0) && !['done', 'rejected'].includes(r.status);
    return `<div class="rq-top"><div class="seg" role="tablist">${TABS.map(([k, l, fn]) => { const n = all.filter(fn).length; return `<button role="tab" class="${F.tab === k ? 'on' : ''}" data-rtab="${k}">${l}<span class="rq-n ${k === 'action' && n ? 'hot' : ''}">${n}</span></button>`; }).join('')}</div></div>
     <section class="card"><div class="rq-bar">
       <label class="rq-search">${ic('Search', 15)}<input class="inp" id="rqq" placeholder="Search title, ID, requester or vendor" value="${esc(F.q || '')}"></label>
       ${froms.length > 1 || F.from ? sel('from', 'From', froms.map(f => [f, f, cnt(r => r.fromDept === f)])) : ''}
       ${types.length > 1 || F.type ? sel('type', 'Type', types.map(t => [t, CAT[t].name, cnt(r => r.type === t)])) : ''}
       ${!isStaff() && (whos.length || F.who) ? sel('who', 'Handled by', [['-', 'Not assigned', cnt(r => !T(r.taskId)?.assignee)]].concat(whos.map(w => [w, nm(w), cnt(r => T(r.taskId)?.assignee === w)]))) : ''}
       <select class="inp rq-sel" data-rq="sort" aria-label="Sort">${Object.entries(SORTS).map(([k, [l]]) => `<option value="${k}" ${F.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
       ${active ? `<button class="btn btn-ghost btn-sm" id="rqclear">${ic('X', 13)}Clear ${active}</button>` : ''}
     </div>
     ${list.length ? `<div class="tw"><table class="rq-t"><thead><tr><th>Request</th><th>From</th><th>Type</th><th>Needed by</th><th>Status</th><th>Handled by</th></tr></thead><tbody>${shown.map(r => { const t = T(r.taskId), b = t && S.boards.find(x => x.id === t.board); return `<tr class="click" data-req="${r.id}"><td><b class="small">${esc(r.title)}</b><div class="xs muted">${esc(r.id)} · ${ago(r.created)}${r.fields.vendor ? ' · ' + esc(r.fields.vendor) : ''}</div></td>
        <td style="white-space:nowrap">${av(r.from, 22)} <span class="small">${esc(nm(r.from))}</span><div>${DEPTS[r.fromDept] ? dpill(r.fromDept) : ''}</div></td><td class="small">${esc(CAT[r.type].name)}</td>
        <td class="small" style="white-space:nowrap;${late(r) ? 'color:var(--bad);font-weight:600' : ''}">${r.fields.needed ? fmtD(r.fields.needed) : '—'}</td><td>${stPill(r)}</td>
        <td style="white-space:nowrap">${t ? (t.assignee ? av(t.assignee, 22) + ' <span class="small">' + esc(nm(t.assignee).split(' ')[0]) + '</span>' : '<span class="xs muted">To do · no one yet</span>') + (b ? `<div class="xs muted">${esc(b.name)}</div>` : '') : mine(r) ? `<button class="btn btn-sm btn-accent">Review</button>` : '<span class="xs muted">—</span>'}</td></tr>`; }).join('')}</tbody></table></div>
       <div class="rq-foot"><span class="xs muted">Showing ${shown.length} of ${list.length}</span>${shown.length < list.length ? `<button class="btn btn-ghost btn-sm" id="rqmore">Show ${Math.min(PAGE, list.length - shown.length)} more</button>` : ''}</div>`
       : empty('Inbox', F.tab === 'action' && !active ? 'Nothing waiting on you' : 'No requests match these filters')}
     </section>
     <div class="xs muted">${ic('MousePointerClick', 12)} Right-click a request to approve, assign or copy its ID.</div>`;
  },
  mount(root) {
    const F = UI.rqf;
    root.querySelectorAll('[data-rtab]').forEach(b => b.onclick = () => { F.tab = b.dataset.rtab; F.more = 1; rerender(); });
    root.querySelectorAll('[data-rq]').forEach(s => s.onchange = () => { F[s.dataset.rq] = s.value; F.more = 1; rerender(); });
    const qi = root.querySelector('#rqq'); let tm;
    if (qi) qi.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { F.q = qi.value; F.more = 1; rerender(); const n = $('#rqq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 180); };
    const cl = root.querySelector('#rqclear'); if (cl) cl.onclick = () => { F.from = F.type = F.who = F.q = ''; rerender(); };
    const mo = root.querySelector('#rqmore'); if (mo) mo.onclick = () => { F.more = (F.more || 1) + 1; rerender(); };
  },
});

// ===== WHO CAN SEE WHAT =====
view('access', {
  title: 'Who can see what', crumb: 'Access levels follow the org chart', wide: true,
  render() {
    const u = me(), vis = visiblePeople(u).filter(id => id !== u.id), admin = hasPerm(u, 'sysadmin') || u.role === 'boss';
    const Y = t => `<span class="pill" style="--c:var(--ok)">${ic('Check', 11)}${t || 'Yes'}</span>`, N = t => `<span class="pill" style="--c:var(--mute)">${ic('X', 11)}${t || 'No'}</span>`, P = t => `<span class="pill" style="--c:var(--warn)">${t}</span>`;
    const rows = [
      ['Own tasks, own requests, own timeline and workload', Y(), Y(), Y(), Y()],
      ['Teammates’ cards on the department board', staffBoards() ? P('See only, can’t edit') : N('Own cards only'), Y('Own department'), Y('Branch'), Y('All')],
      ['Team timeline and workload', N('Own only'), Y('People below them'), Y('Whole branch'), Y('Everyone')],
      ['Department dashboard numbers', N('Own work only'), Y('Their team'), Y('Branch'), Y('All')],
      ['Assign and reassign cards', N('Only to themselves'), Y('Their team'), Y('Branch'), Y('All')],
      ['Approve requests', P('Only when named in a route, e.g. Account check'), Y('Their department'), Y('Big items: hires, sprints, large payments'), Y()],
      ['Create workspaces, edit lists, card design, request forms', N(), Y('Own department'), Y('Branch'), Y()],
      ['Other departments’ boards', N('Use Raise Request'), N('Use Raise Request'), Y('Departments in their branch'), Y('All')],
      ['Executive Dashboard', N(), N(), Y('Branch only'), Y('All')],
      ['Direct messages', Y('Own department + their manager'), Y('Own department + their team'), Y('Their team'), Y('Their team')],
      ['AI assistant answers about', N('Own work only'), Y('Their team'), Y('Branch'), Y('Everyone')],
      ['Users, roles, password resets', N(), N(), N('System admin only'), Y('View only')],
    ];
    const col = r => ({ staff: 1, hod: 2, director: 3, boss: 4 }[r]);
    return `<section class="card" style="padding:18px;display:flex;gap:16px;align-items:center;flex-wrap:wrap">${av(u.id, 48)}<div style="flex:1;min-width:220px"><div class="xs muted">You are signed in as</div><b style="font-size:17px">${esc(u.name)}</b><div class="small muted">${esc(u.title)} · level <b style="color:var(--ink)">${levelName(u)}</b></div></div>
      <div style="flex:2;min-width:260px"><div class="sec" style="margin-bottom:8px">You can see the work of</div>${u.role === 'staff' ? `<span class="small">Only yourself. Your HOD sees your work.</span>` : u.role === 'boss' ? `<span class="small">Everyone in the company (${S.users.length - 1} people).</span>` : `<div style="display:flex;gap:6px;flex-wrap:wrap">${vis.map(id => `<span class="pill" style="--c:var(--ink2);padding:2px 9px 2px 3px">${av(id, 18)}${esc(nm(id))}</span>`).join('')}</div><div class="xs muted" style="margin-top:6px">${vis.length} people report to you, directly or through someone else.</div>`}</div></section>
     <section class="card"><div class="tw"><table><thead><tr><th style="min-width:240px">What</th>${['Executive', 'HOD / Manager', 'Director', 'Big boss'].map((h, i) => `<th style="${i + 1 === col(u.role) ? 'color:var(--accent)' : ''}">${h}${i + 1 === col(u.role) ? ' (you)' : ''}</th>`).join('')}</tr></thead><tbody>
      ${rows.map(r => `<tr><td class="small"><b>${esc(r[0])}</b></td>${r.slice(1).map((c, i) => `<td style="${i + 1 === col(u.role) ? 'background:color-mix(in srgb,var(--accent) 5%,var(--surface))' : ''}">${c}</td>`).join('')}</tr>`).join('')}
     </tbody></table></div></section>
     <section class="card" style="padding:16px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:240px"><b>Can Executives see teammates’ cards on the board?</b><div class="small muted">Turn this off if Executives should only ever see their own cards. Timeline, workload and dashboards always show Executives only their own work.</div></div>${admin ? `<div class="seg"><button data-sb="1" class="${staffBoards() ? 'on' : ''}">Yes, see only</button><button data-sb="0" class="${!staffBoards() ? 'on' : ''}">No, own cards only</button></div>` : pill(staffBoards() ? 'Yes, see only' : 'Own cards only', 'gray')}</section>
     <div class="xs muted">${ic('Info', 12)} Levels come from each person’s role and who they report to in the org chart. Changing a role goes through approval (HOD → Director → system admin).</div>`;
  },
  mount(root) { root.querySelectorAll('[data-sb]').forEach(b => b.onclick = () => { S.policy.staffBoards = b.dataset.sb === '1'; audit(`Executives ${S.policy.staffBoards ? 'can' : 'cannot'} see teammates’ cards`); save(); rerender(); toast('Saved'); }); },
});
