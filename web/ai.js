// ===== Floating AI assistant =====
let AI = { open: false, turns: [], busy: false, ctl: null, sample: undefined };
(async () => { try { AI.sample = await window.claude?.use?.('sample') || null; } catch (e) { AI.sample = null; } })();

function renderAIButton() {
  const w = $('#aiwrap'); if (!me() || me().mustChange) { w.innerHTML = ''; return; }
  w.innerHTML = `<div class="ai-fab"><button class="ai-ball" title="Ask the AI assistant" id="aiball" aria-label="${AI.open ? 'Close AI assistant' : 'Open AI assistant'}">${AI.open ? ic('X', 24) : ic('Sparkles', 26)}</button></div>${AI.open ? aiPanelHTML() : ''}`;
  $('#aiball').onclick = () => { toggleAI(!AI.open); if (AI.open && DM.open) { DM.open = false; renderDM(); } };
  if (AI.open) mountAIPanel();
}
function toggleAI(v) { AI.open = v; if (!v) AI.ctl?.abort(); renderAIButton(); }
function scopeText(u = me()) { return u.role === 'boss' ? 'Everyone' : u.role === 'director' ? 'Your branch' : u.role === 'hod' ? `You + ${reportsOf(u.id).length} people below you` : 'Only your own work'; return u.role === 'director' ? 'Your branch: ' + u.branch.join(', ') : isLead(u) ? `${u.dept} department (${members(u.dept).length} people)` : 'Your own tasks and requests'; }
const AI_CHIPS = () => isLead() ? ['Who in my team is overloaded?', 'What is overdue?', 'What is waiting for my approval?', 'Draft my weekly report'] : ['What is due for me this week?', 'Where are my requests?', 'What is overdue?', 'Summarise my week'];
function aiPanelHTML() {
  const u = me();
  return `<section class="ai-panel" aria-label="AI Assistant"><div class="ai-head"><span class="ai-av">${ic('Sparkles', 18)}</span><div style="flex:1;min-width:0"><b style="font-size:14.5px">AI Assistant</b><div style="font-size:11.5px;color:var(--deep-mute);display:flex;gap:5px;align-items:center">${ic('Lock', 11)}${esc(scopeText(u))}</div></div><button class="iconbtn" style="background:transparent;border-color:rgba(255,255,255,.2);color:#fff;width:32px;height:32px" id="aiclear" aria-label="New chat" title="New chat">${ic('RotateCcw', 15)}</button></div>
   <div class="ai-body" id="aibody">${!AI.turns.length ? `<div class="bub ai">Hi ${esc(u.name.split(' ')[0])}! Ask me about your work${isLead(u) ? ', your team’s workload' : ''} or your requests. I only use what your access lets you see.</div>` : ''}${AI.turns.map(t => `<div class="bub ${t.role === 'user' ? 'me' : 'ai'}">${t.role === 'user' ? esc(t.content) : md(t.content)}</div>`).join('')}${AI.busy ? `<div class="bub ai" id="aistream"><span class="muted">Thinking…</span></div>` : ''}</div>
   <div class="ai-in"><div class="chips">${AI_CHIPS().map(c => `<button class="chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <form class="ai-box" id="aiform"><span style="color:var(--accent)">${ic('Sparkles', 15)}</span><input id="aiq" placeholder="Ask about your work…" aria-label="Ask the AI assistant" autocomplete="off" ${AI.busy ? 'disabled' : ''}>${AI.busy ? `<button type="button" class="ai-go" id="aistop" aria-label="Stop" style="background:var(--ink);color:var(--surface)">${ic('Square', 13)}</button>` : `<button class="ai-go" aria-label="Send">${ic('ArrowUp', 16)}</button>`}</form>
    <div class="xs muted">${AI.sample === null ? 'Offline answers from the system data.' : 'Answers come from live system data, limited to your access.'}</div></div></section>`;
}
function mountAIPanel() {
  const body = $('#aibody'); body.scrollTop = body.scrollHeight;
  $('#aiform').addEventListener('submit', e => { e.preventDefault(); const q = $('#aiq').value.trim(); if (q) ask(q); });
  $$('[data-chip]').forEach(c => c.onclick = () => ask(c.dataset.chip));
  $('#aiclear').onclick = () => { AI.ctl?.abort(); AI.turns = []; AI.busy = false; renderAIButton(); };
  const st = $('#aistop'); if (st) st.onclick = () => AI.ctl?.abort();
  if (!AI.busy) $('#aiq').focus();
}
function md(s) {
  const lines = esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n');
  let out = '', list = false, tbl = [];
  const flushT = () => { if (!tbl.length) return; const rows = tbl.filter(r => !/^\|?\s*:?-{2,}/.test(r)).map(r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim())); out += `<div class="tw"><table>${rows.map((r, i) => `<tr>${r.map(c => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table></div>`; tbl = []; };
  lines.forEach(l => {
    if (/^\s*\|/.test(l)) { if (list) { out += '</ul>'; list = false; } tbl.push(l.trim()); return; } flushT();
    if (/^\s*[-•*]\s+/.test(l)) { if (!list) { out += '<ul>'; list = true; } out += `<li>${l.replace(/^\s*[-•*]\s+/, '')}</li>`; return; }
    if (list) { out += '</ul>'; list = false; }
    if (/^#{1,3}\s/.test(l)) out += `<b>${l.replace(/^#{1,3}\s/, '')}</b><br>`; else if (l.trim()) out += l + '<br>';
  });
  flushT(); if (list) out += '</ul>';
  return out.replace(/(<br>)+$/, '');
}
function taskLine(t) { const col = (BOARDS[t.dept].find(c => c[0] === t.status) || [, t.status])[1]; return `- ${t.title} | ${t.dept} | owner: ${nm(t.assignee)} | status: ${col} | due: ${t.due}${overdue(t) ? ' (OVERDUE)' : ''} | priority: ${t.prio}`; }
function aiContext(u = me()) {
  const dep = deptsOf(u), L = [];
  L.push(`Today: ${dd(0)}. Viewer: ${u.name}, ${u.title}, role ${roleLabel(u.role)}, department ${u.dept}.`);
  L.push(`Viewer level: ${levelName(u)}. Viewer can see the work of: ${isStaff(u) ? 'only themselves' : visiblePeople(u).map(nm).join(', ')}. Nobody else's workload, tasks or timeline may be revealed.`);
  if (isLead(u)) {
    dep.forEach(d => {
      const ts = S.tasks.filter(t => t.dept === d && t.status !== 'done');
      L.push(`\n## ${d} (HOD ${nm(hodOf(d))})`);
      teamOf(d).forEach(m => { const o = ts.filter(t => t.assignee === m.id); L.push(`${m.name} (${m.title}): ${o.length} open, ${o.filter(overdue).length} overdue, ${o.filter(t => daysFrom(t.due) >= 0 && daysFrom(t.due) <= 6).length} due this week`); });
      ts.filter(t => inMyScope(t)).slice(0, 40).forEach(t => L.push(taskLine(t)));
      const inc = S.requests.filter(r => r.toDept === d && r.status === 'pending');
      if (inc.length) { L.push(`Incoming requests waiting approval:`); inc.forEach(r => L.push(`- ${r.id} ${r.title} from ${nm(r.from)} (${r.fromDept}), waiting on ${stepLabel(r, curStep(r))} (${nm(curStep(r).approver)}), raised ${ago(r.created)}`)); }
    });
  } else {
    L.push(`\n## My tasks`); S.tasks.filter(t => t.assignee === u.id).forEach(t => L.push(taskLine(t)));
  }
  const ap = pendingFor(u.id);
  L.push(`\n## Waiting for the viewer's approval (${ap.length})`); ap.forEach(r => L.push(`- ${r.id} ${r.title} (${CAT[r.type].name}) from ${nm(r.from)}, ${r.fromDept}, raised ${ago(r.created)}${r.fields.amount ? ', ' + rm(r.fields.amount) : ''}`));
  L.push(`\n## Requests the viewer raised`); S.requests.filter(r => r.from === u.id).forEach(r => L.push(`- ${r.id} ${r.title} to ${r.toDept}: ${reqStatus(r)[0]}`));
  return L.join('\n').slice(0, 24000);
}
const AI_RULES = `You are the AI assistant inside Internal System, the company's internal management system.
Rules:
- Answer ONLY from the DATA block. Never invent people, tasks or numbers.
- The viewer may only see what is in DATA. If they ask about a department, person or work that is not in DATA, say you can't see it with their access, and suggest Raise Request or asking that department's HOD.
- Keep answers short: a sentence or two, then a bullet list or a small markdown table when useful. No headings.
- When someone looks overloaded, suggest a concrete reassignment to the person with the fewest open tasks in the same department.
- Reply in the language of the question (Chinese or English).`;
async function ask(q) {
  if (AI.busy) return;
  AI.turns.push({ role: 'user', content: q }); AI.busy = true; renderAIButton();
  const done = text => { AI.turns.push({ role: 'assistant', content: text }); AI.busy = false; renderAIButton(); };
  if (!AI.sample) { setTimeout(() => done(localAnswer(q)), 350); return; }
  AI.ctl = new AbortController();
  const ctx = aiContext();
  const history = AI.turns.slice(-8);
  try {
    const { text } = await AI.sample([{ role: 'user', content: AI_RULES + '\n\nDATA:\n' + ctx }, { role: 'assistant', content: 'Understood. I will answer only from that data.' }, ...history], {
      cache: false, modelTier: 'quick', signal: AI.ctl.signal,
      onText: ({ text }) => { const el = $('#aistream'); if (el) { el.innerHTML = md(text); const b = $('#aibody'); b.scrollTop = b.scrollHeight; } },
    });
    done(text);
  } catch (e) {
    if (e?.code === 'cancelled') { done(e.text || '_Stopped._'); return; }
    if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(e?.code)) AI.sample = null;
    done((e?.text ? e.text + '\n\n' : '') + (e?.code === 'rate_limited' ? 'Too many questions at once. Try again in a moment.\n\n' : '') + localAnswer(q));
  }
}
// Built-in answers when Claude is not available in this view
function localAnswer(q) {
  const u = me(), s = q.toLowerCase(), dep = deptsOf(u);
  const scopeTasks = isLead(u) ? S.tasks.filter(t => dep.includes(t.dept) && inMyScope(t)) : S.tasks.filter(t => t.assignee === u.id);
  const other = DEPT_KEYS.find(d => s.includes(d.toLowerCase()) && !dep.includes(d) && d !== u.dept);
  if (other) return `I can’t see ${other}’s work with your access. You can follow your own requests to ${other} in **My Requests**, or use **Raise Request** to ask them for something.`;
  if (/overload|busy|workload|忙|工作量/.test(s) && isLead(u)) {
    const d = u.role === 'hod' ? u.dept : dep[0];
    const rows = teamOf(d).map(m => [m.name, openTasks(d, m.id).length, openTasks(d, m.id).filter(overdue).length]).sort((a, b) => b[1] - a[1]);
    return `${rows[0][0]} has the most open work in ${d}.\n| Person | Open | Overdue |\n|---|---|---|\n${rows.map(r => `| ${r[0]} | ${r[1]} | ${r[2]} |`).join('\n')}\n${rows.length > 1 ? `Consider moving a lower-priority task from ${rows[0][0].split(' ')[0]} to ${rows[rows.length - 1][0].split(' ')[0]}.` : ''}`;
  }
  if (/approv|批/.test(s)) { const ap = pendingFor(u.id); return ap.length ? `**${ap.length}** waiting for you:\n${ap.map(r => `- ${r.title} · ${nm(r.from)} (${r.fromDept}), ${ago(r.created)}`).join('\n')}` : 'Nothing is waiting for your approval.'; }
  if (/request|申请|进度/.test(s)) { const rs = S.requests.filter(r => r.from === u.id); return rs.length ? rs.map(r => `- **${r.title}** → ${r.toDept}: ${reqStatus(r)[0]}`).join('\n') : 'You have not raised any requests yet.'; }
  if (/overdue|late|逾期/.test(s)) { const od = scopeTasks.filter(overdue); return od.length ? `**${od.length}** overdue:\n${od.map(t => `- ${t.title} · ${nm(t.assignee)} · due ${fmtD(t.due)}`).join('\n')}` : 'Nothing is overdue. Nice.'; }
  if (/report|summar|总结|报告|week|本周/.test(s)) { const done = scopeTasks.filter(t => t.status === 'done').length, open = scopeTasks.filter(t => t.status !== 'done'); return `**This week (${isLead(u) ? dep.join(', ') : 'you'})**\n- Finished: ${done}\n- Open: ${open.length}, of which ${open.filter(overdue).length} overdue\n- Due in the next 7 days: ${open.filter(t => daysFrom(t.due) >= 0 && daysFrom(t.due) <= 6).map(t => t.title).slice(0, 5).join(', ') || 'nothing'}\n- Waiting for your approval: ${pendingFor(u.id).length}`; }
  const wk = scopeTasks.filter(t => t.status !== 'done' && daysFrom(t.due) <= 6);
  return wk.length ? `Due within 7 days:\n${wk.map(t => `- ${t.title} · ${nm(t.assignee)} · ${dueTxt(t.due)}`).join('\n')}` : 'Nothing due in the next 7 days.';
}
