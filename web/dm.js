// ===== Floating direct messages (every department) =====
let DM = { open: false, with: null };
function dmTotalUnread() { const u = me(); if (!u) return 0; return unreadCount('ch:' + u.dept) + chatPeers(u).reduce((a, p) => a + unreadCount(chatKey(p.id)), 0); }
function openDM(w) { DM.open = true; DM.with = w || null; if (AI.open) { AI.open = false; renderAIButton(); } renderDM(); }
function renderDM() {
  const box = $('#dmwrap'); if (!box) return;
  if (!me() || me().mustChange) { box.innerHTML = ''; return; }
  const u = me(), n = dmTotalUnread();
  let h = `<button class="dm-ball" id="dmball" aria-label="${DM.open ? 'Close messages' : 'Open messages'}" title="Direct messages">${DM.open ? ic('X', 20) : ic('MessageCircle', 22)}${!DM.open && n ? `<span class="dm-n">${n}</span>` : ''}</button>`;
  if (DM.open) {
    if (!DM.with) {
      const peers = chatPeers(u);
      h += `<section class="dm-panel" aria-label="Direct messages"><div class="dm-head"><b>Messages</b><span class="r" style="margin-left:auto;display:flex;gap:4px"><button class="iconbtn" id="dmfull" style="width:30px;height:30px;background:transparent;border-color:rgba(255,255,255,.2);color:#fff" title="Open full page" aria-label="Open full page">${ic('Maximize2', 14)}</button></span></div>
       <div class="dm-list">${[['ch:' + u.dept, null]].concat(peers.map(p => [p.id, p])).map(([w, p]) => { const k = chatKey(w), last = (S.chats[k] || []).slice(-1)[0], un = unreadCount(k); return `<button class="dm-row" data-dmw="${esc(w)}" data-chatwith="${esc(w)}">${p ? `<span style="position:relative;display:inline-flex">${av(p.id, 34)}<i class="pres ${isOnline(p.id) ? 'on' : ''}" style="border-color:var(--surface)"></i></span>` : `<span class="kpi-ic" style="width:34px;height:34px;--c:${DEPTS[u.dept]?.c || 'var(--mute)'}">${ic('Hash', 16)}</span>`}<span style="flex:1;min-width:0;text-align:left"><b class="small">${p ? esc(p.name) : esc(teamName(u.dept))}</b><br><span class="xs muted" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${last ? esc((last.by === u.id ? 'You: ' : '') + last.text) : 'No messages yet'}</span></span>${un ? `<span class="dm-n" style="position:static">${un}</span>` : last ? `<span class="xs muted">${ago(last.t).replace(' ago', '')}</span>` : ''}</button>`; }).join('')}</div></section>`;
    } else {
      const w = DM.with, ch = w.startsWith('ch:'), k = chatKey(w), msgs = S.chats[k] || [];
      (S.reads[S.session] = S.reads[S.session] || {})[k] = msgs.length;
      let last = null;
      h += `<section class="dm-panel" aria-label="Conversation"><div class="dm-head"><button class="iconbtn" id="dmback" style="width:30px;height:30px;background:transparent;border-color:rgba(255,255,255,.2);color:#fff" aria-label="Back">${ic('ArrowLeft', 15)}</button>${ch ? `<b># ${esc(teamName(u.dept))}</b>` : `${av(w, 28)}<span style="min-width:0"><b style="font-size:13.5px">${esc(nm(w))}</b><div style="font-size:11px;color:var(--deep-mute)">${isOnline(w) ? 'Online' : 'Away'}</div></span>`}<span style="margin-left:auto;display:flex;gap:4px"><button class="iconbtn" id="dmfull" style="width:30px;height:30px;background:transparent;border-color:rgba(255,255,255,.2);color:#fff" title="Open full page" aria-label="Open full page">${ic('Maximize2', 14)}</button></span></div>
       <div class="dm-body" id="dmbody">${msgs.map((m, mi) => { const g = last && last.by === m.by && m.t - last.t < 5 * 6e4; last = m; return `<div class="dm-msg ${m.by === u.id ? 'mine' : ''} ${g ? 'g' : ''}" data-msg="${k}|#${mi}">${!g && m.by !== u.id && ch ? `<span class="xs muted" style="margin-left:4px">${esc(nm(m.by))}</span>` : ''}<div class="dm-b">${esc(m.text)}</div></div>`; }).join('') || `<div class="empty small">${ic('MessageCircle', 22)}Say hello</div>`}</div>
       <form class="ai-box" id="dmform" style="margin:10px"><input id="dmin" placeholder="Message ${ch ? '#' + esc(teamName(u.dept)) : esc(nm(w).split(' ')[0])}" aria-label="Message" autocomplete="off"><button class="ai-go" aria-label="Send">${ic('Send', 14)}</button></form></section>`;
    }
  }
  box.innerHTML = h;
  $('#dmball').onclick = () => { DM.open = !DM.open; if (DM.open && AI.open) { AI.open = false; renderAIButton(); } renderDM(); };
  const full = $('#dmfull'); if (full) full.onclick = () => { UI.chatWith = DM.with || ('ch:' + u.dept); DM.open = false; renderDM(); go('chat'); };
  const back = $('#dmback'); if (back) back.onclick = () => { DM.with = null; renderDM(); };
  $$('[data-dmw]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); DM.with = b.dataset.dmw; renderDM(); });
  const f = $('#dmform'); if (f) { const b = $('#dmbody'); b.scrollTop = b.scrollHeight; $('#dmin').focus(); f.addEventListener('submit', e => { e.preventDefault(); const v = $('#dmin').value.trim(); if (!v) return; const k = chatKey(DM.with); (S.chats[k] = S.chats[k] || []).push({ by: S.session, text: v, t: Date.now() }); save(); renderDM(); }); }
}
