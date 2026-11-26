const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path');
const SRC = __dirname, D = path.join(__dirname, '..', '.test-out'); fs.mkdirSync(D, { recursive: true });
const page0 = fs.readFileSync(path.join(SRC, '..', 'dist', 'internal-system.html'), 'utf8');
fs.writeFileSync(path.join(D, 'test.html'), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style></head><body>${page0}</body></html>`);
const URL = 'file:///' + path.join(D, 'test.html').replace(/\\/g, '/');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FILE/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await p.goto(URL, { waitUntil: 'networkidle' });
  const ev = (fn, a) => p.evaluate(fn, a);
  const login = async id => { await ev(id => { S.session = id; U(id).mustChange = false; location.hash = 'home'; render(); }, id); };
  const log = [];
  // 1) every route for several roles
  const roles = ['BO', 'ST', 'SL', 'GC', 'LK', 'JH', 'ES', 'LC', 'PW', 'SW', 'ET', 'VW'];
  const routes = await ev(() => Object.keys(VIEWS));
  for (const r of roles) {
    await login(r);
    for (const v of routes) { await ev(v => { location.hash = v; render(); }, v); }
  }
  log.push(`visited ${routes.length} routes x ${roles.length} roles, errors so far: ${errs.length}`);
  // 2) flow: JT raises design request -> VW approves -> SL approves & assigns -> task exists
  await login('JT');
  const rid = await ev(() => { const r = createRequest('design-request', { title: 'TEST banner', vendor: 'Brew Corner', needed: dd(5), sizes: '1080', priority: 'High', brief: 'x' }); save(); return r.id; });
  await login('VW'); await ev(id => { decide(R(id), 'approved', ''); }, rid);
  await login('SL'); await ev(() => { location.hash = 'requests-in'; }); await p.waitForTimeout(150); await ev(id => openRequest(id), rid);
  log.push('approve box: ws=' + await ev(() => document.querySelector('#apws')?.selectedOptions[0]?.textContent) + ' hint=' + await ev(() => document.querySelector('#apws')?.nextElementSibling?.textContent.trim()) + ' putin=' + await ev(() => [...document.querySelectorAll('#assignee option')].map(o => o.textContent).join('|')) + ' listSelect=' + await ev(() => !!document.querySelector('#aplist')) + ' askBtn=' + await ev(() => !!document.querySelector('#dask')) + ' heading=' + await ev(() => document.querySelector('#drawer .card b')?.textContent));
  log.push('labels: SL sees "' + await ev(() => { const r = S.requests.find(x => x.status === 'pending' && x.steps.some(s => s.label === 'Your HOD' && s.status === 'pending')); return r ? reqStatus(r)[0] + '" ; requester sees "' + (() => { const k = S.session; S.session = r.from; const v = reqStatus(r)[0]; S.session = k; return v; })() : 'none'; }) + '"');
  // To do route: no one assigned
  const rid0 = await ev(() => { const k = S.session; S.session = 'JT'; const r = createRequest('design-request', { title: 'TEST todo', vendor: 'X', needed: dd(5), sizes: '1', priority: 'Low', brief: 'x' }); S.session = 'VW'; decide(r, 'approved', ''); S.session = k; save(); return r.id; });
  await ev(id => { closeDrawer(); openRequest(id); }, rid0); await p.waitForTimeout(100);
  log.push('todo hint=' + await ev(() => document.querySelector('#aphint')?.textContent) + ' btn=' + await ev(() => document.querySelector('#dok')?.textContent.trim()));
  await p.click('#dok');
  log.push('todo result: ' + JSON.stringify(await ev(id => { const t = T(R(id).taskId); return { who: t.assignee, list: S.boards.find(b => b.id === t.board).lists.find(l => l.id === t.list)?.name }; }, rid0)));
  await ev(id => openRequest(id), rid); await p.waitForTimeout(100);
  await p.selectOption('#apws', 'b-brand'); await p.selectOption('#assignee', { index: 2 }); log.push('person hint=' + await ev(() => document.querySelector('#aphint')?.textContent)); await p.click('#dok');
  const f1 = await ev(id => { const r = R(id); const t = T(r.taskId); return { status: r.status, board: t && t.board, list: t && S.boards.find(b => b.id === t.board).lists.find(l => l.id === t.list)?.name, who: t && t.assignee, col: t && t.status }; }, rid);
  await login('GC'); log.push('GC sees pending design request: ' + await ev(() => { const r = S.requests.find(x => x.toDept === 'Design' && x.status === 'pending'); openRequest(r.id); const open = !!document.querySelector('#drawer'); closeDrawer(); return open; }) + ' | GC requests page rows: ' + await ev(() => { location.hash = 'requests-in'; render(); return document.querySelectorAll('#content tr.click').length; }));
  await login('JT'); const rv = await ev(id => { const r = createRequest('design-revision', { orig: id, title: 'TEST bigger logo', needed: dd(3), brief: 'logo bigger' }); save(); const t = T(r.taskId); return { status: r.status, taskId: r.taskId, who: t && t.assignee, list: t && S.boards.find(b => b.id === t.board).lists.find(l => l.id === t.list)?.name }; }, rid);
  log.push('revision: ' + JSON.stringify(rv));
  log.push('assigned designer sees revision: ' + await ev(o => { const keep = S.session; S.session = T(o.taskId).assignee; const r = S.requests.find(x => x.type === 'design-revision'); openRequest(r.id); const ok = !!document.querySelector('#drawer'); closeDrawer(); S.session = keep; return ok; }, rv));
  await ev(id => { UI.mySel = id; UI.myTab = 'open'; location.hash = 'my-requests'; }, rid); await p.waitForTimeout(150); log.push('JT sees workspace: ' + await ev(() => [...document.querySelectorAll('#mydetail .soft')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(x => x.startsWith('Workspace')).join('')));
  log.push('design flow: ' + JSON.stringify(f1));
  log.push('board has New requests column: ' + await ev(() => { S.session = 'SL'; UI.curBoard = 'b-vendor'; location.hash = 'design-board'; render(); return document.body.innerText.includes('New requests'); }) + ' | On hold list: ' + await ev(() => !!document.querySelector('.col[data-list] [data-lh]') && [...document.querySelectorAll('.col-h')].some(h => h.textContent.includes('On hold'))));
  // 3) expense > 2000 adds Finance Manager
  await login('IA');
  const ex = await ev(() => { const r = createRequest('acc-expense', { title: 'TEST big', amount: 5000, method: 'Bank transfer', payee: 'X', company: 'Company A', etype: 'Software', invoice: 'T-1' }); return r.steps.map(s => s.label + ':' + nm(s.approver) + ':' + s.status); });
  log.push('expense route: ' + ex.join(' | '));
  // 4) account flow: existing ACC request -> SA approves -> PW activates -> slip -> login new user -> change pw
  const acc = await ev(() => S.requests.find(r => r.type === 'hr-account').id);
  await login('SA'); await ev(id => decide(R(id), 'approved', ''), acc);
  await login('PW'); await ev(id => decide(R(id), 'approved', ''), acc);
  const slip = await ev(id => R(id).slip, acc);
  log.push('account slip: ' + JSON.stringify({ empId: slip && slip.empId, hasTemp: !!(slip && slip.temp) }));
  await ev(() => { S.session = null; location.hash = ''; render(); });
  await p.fill('#emp', slip.empId); await p.fill('#pw', 'wrong'); await p.click('#loginf button');
  const wrongMsg = await p.textContent('#lerr');
  await p.fill('#pw', slip.temp); await p.click('#loginf button');
  const onChange = await p.$('#cpw') !== null;
  await p.fill('#np1', 'Newpass123'); await p.fill('#np2', 'Newpass123'); await p.click('#cpw button.btn-accent');
  const after = await ev(() => ({ user: me()?.name, dept: me()?.dept, hash: location.hash, nav: [...document.querySelectorAll('.side .nav span:not(.nb):not(.dsq)')].map(x => x.textContent).join(',') }));
  log.push(`login: wrong="${wrongMsg}" changeScreen=${onChange} after=${JSON.stringify(after)}`);
  // 4b) all employees on login
  log.push('login cards: ' + await ev(() => document.querySelectorAll('[data-demo]').length) + ' of ' + await ev(() => S.users.filter(u => u.status !== 'inactive').length));
  // 4c) IT sprints: complete active, start approved plan
  await login('JH');
  const sp = await ev(() => { const id = Math.max(...S.sprints.map(s => s.id)) + 1; S.sprints.push({ id, name: 'Sprint ' + id, goal: 'Test goal', start: dd(20), end: dd(33), status: 'draft', by: null }); const t = S.tasks.find(t => t.dept === 'IT' && !t.sprint && !t.tech); t.sprint = id; const r = createRequest('it-sprint', { title: 'plan', kind: 'plan', sprintId: id }, 'JH', { prefix: 'SPR' }); SP(id).status = 'pending'; return { id, rid: r.id }; });
  await login('PW'); await ev(o => decide(R(o.rid), 'approved', ''), sp);
  const spst = await ev(o => SP(o.id).status, sp);
  await login('JH'); await ev(() => { location.hash = 'it-sprint'; render(); });
  await p.click('#completesp'); await p.click('#docomp');
  await ev(o => { UI.sprintSel = o.id; render(); }, sp); await p.click('#startsp');
  log.push('sprint flow: approved=' + spst + ' active now=' + await ev(() => activeSprint()?.name) + ' sprints=' + await ev(() => S.sprints.map(s => s.name + ':' + s.status).join(',')));
  // 4d) design card designer with photo cover
  await login('SL'); await ev(() => { location.hash = 'design-board'; render(); });
  await p.click('.col[data-list] .col-h', { button: 'right' });
  log.push('list menu: ' + await ev(() => [...document.querySelectorAll('.ctx .ci')].map(b => b.textContent.trim()).join(' / ')));
  await p.click('.ctx .ci:has-text("New card here")');
  await p.fill('#nt_title', 'TEST card with photo');
  const png = await ev(async () => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#F97316'; g.fillRect(0, 0, 400, 300); g.fillStyle = '#fff'; g.font = '40px sans-serif'; g.fillText('PHOTO', 100, 160); return c.toDataURL('image/png').split(',')[1]; });
  await p.setInputFiles('#nt_cov', { name: 'cover.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await p.waitForTimeout(400);
  await p.click('[data-nl="Urgent"]');
  await p.click('#ntf button.btn-accent');
  log.push('design card: ' + JSON.stringify(await ev(() => { const t = S.tasks.find(t => t.title === 'TEST card with photo'); return t && { cover: t.cover?.kind, labels: t.labels }; })));
  // 4d2) workspace create, list rename, card right-click move, proofing comment
  await ev(() => workspaceModal('Design')); await p.fill('#ws_n', 'TEST workspace'); await p.click('#wsf button.btn-accent');
  log.push('workspace: ' + await ev(() => curBoard().name + ' lists=' + curBoard().lists.length + ' sidebar=' + document.querySelectorAll('[data-wsb]').length));
  await ev(() => { UI.curBoard = 'b-vendor'; location.hash = 'design-board'; render(); });
  await p.dblclick('.col[data-list] .col-h'); await p.fill('#l_n', 'Briefed'); await p.click('#lf button.btn-accent');
  log.push('renamed list: ' + await ev(() => S.boards.find(b => b.id === 'b-vendor').lists[0].name));
  const tid = await ev(() => S.tasks.find(t => t.title === 'Year-end sale key visual').id);
  await p.click(`.tk[data-task="${tid}"]`, { button: 'right' });
  log.push('card menu: ' + await ev(() => [...document.querySelectorAll('.ctx .ci')].map(b => b.textContent.trim()).join(' / ')));
  await p.hover('.ctx .ci:has-text("Move to list")'); await p.click('.ctx[data-sub] .ci:has-text("Vanessa")');
  log.push('after move: ' + await ev(t => { const x = T(t); return x.assignee + ':' + x.status; }, tid));
  await ev(t => openProof(t), tid); await p.waitForTimeout(200);
  const ib = await (await p.$('#pimg img')).boundingBox();
  await p.mouse.move(ib.x + 60, ib.y + 60); await p.mouse.down(); await p.mouse.move(ib.x + 200, ib.y + 140, { steps: 5 }); await p.mouse.up();
  await p.fill('#pc', 'TEST box'); await p.click('.pform button.btn-accent');
  log.push('box comment: ' + JSON.stringify(await ev(t => { const c = T(t).files[2].comments.slice(-1)[0]; return { w: c.w > 0, h: c.h > 0, text: c.text }; }, tid)));
  await p.click('#pimg [data-pcm]', { button: 'right' }); log.push('comment menu: ' + await ev(() => [...document.querySelectorAll('.ctx .ci')].map(b => b.textContent.trim()).join(' / ')));
  await p.click('.ctx .ci:has-text("Delete comment")');
  log.push('after delete: ' + await ev(t => T(t).files[2].comments.length, tid));
  await p.mouse.click(ib.x + ib.width - 30, ib.y + ib.height - 160); await p.fill('#pc', 'TEST pin'); await p.click('.pform button.btn-accent');
  log.push('proof comments v3: ' + await ev(t => T(t).files[2].comments.map(c => c.text).join(' | '), tid));
  await p.screenshot({ path: path.join(D, 'shot-proof.png') }); await ev(() => closeModal());
  // 4d3) dashboard timeline resize + scales
  await ev(() => { UI.dashTab = 'timeline'; UI.tlScale = 'week'; location.hash = 'dashboard'; render(); });
  const gb = await p.$('[data-gt]'); const gid = await gb.getAttribute('data-gt'); const before = await ev(i => T(i).due, gid);
  const hb = await (await p.$(`[data-gt="${gid}"] .g-h.r`)).boundingBox(); await p.mouse.move(hb.x + 3, hb.y + 10); await p.mouse.down(); await p.mouse.move(hb.x + 140, hb.y + 10, { steps: 6 }); await p.mouse.up();
  log.push('resize due: ' + before + ' -> ' + await ev(i => T(i).due, gid));
  for (const sc of ['month', 'year']) { await ev(s => { UI.tlScale = s; render(); }, sc); }
  await p.screenshot({ path: path.join(D, 'shot-timeline.png') }); await ev(() => { UI.tlScale = 'week'; });
  // 4d4) floating DM
  await ev(() => { location.hash = 'design-board'; render(); }); await p.click('#dmball'); await p.click('.dm-row'); await p.fill('#dmin', 'float hello'); await p.press('#dmin', 'Enter');
  log.push('floating dm: ' + await ev(() => S.chats['ch:Design'].slice(-1)[0].text)); await p.screenshot({ path: path.join(D, 'shot-dm.png') }); await ev(() => { DM.open = false; renderDM(); });
  // 4e) chat
  await login('GC'); await ev(() => { UI.chatWith = 'ch:Design'; location.hash = 'chat'; render(); });
  await p.fill('#chatin', 'hello team'); await p.press('#chatin', 'Enter');
  log.push('chat: ' + await ev(() => S.chats['ch:Design'].slice(-1)[0].text) + ' | dm list=' + await ev(() => document.querySelectorAll('.dmi').length));
  log.push('mojibake in DOM: ' + await ev(() => /\u00c2|\u00e2\u20ac/.test(document.body.innerText)));
  // 4f) levels: who sees whom
  const lv = await ev(() => ({ GC: visiblePeople(U('GC')), ES: visiblePeople(U('ES')), SL: visiblePeople(U('SL')), CH: visiblePeople(U('CH')), ST: visiblePeople(U('ST')).length, BO: visiblePeople(U('BO')).length }));
  log.push('levels: ' + JSON.stringify(lv));
  await login('GC'); await ev(() => { UI.dashTab = 'timeline'; UI.board.dash = ''; location.hash = 'dashboard'; render(); });
  log.push('GC timeline people: ' + await ev(() => [...document.querySelectorAll('.g-row .g-name b, .g-row .g-name')].filter(e => e.querySelector('.av')).map(e => e.textContent.trim().slice(0, 14)).join(',')) + ' | person filter: ' + await ev(() => !!document.querySelector('[data-pf]')));
  await ev(() => { UI.dashTab = 'workload'; render(); });
  log.push('GC workload rows: ' + await ev(() => [...document.querySelectorAll('.heat .who b')].map(e => e.textContent).join(',')));
  const vlTask = await ev(() => S.tasks.find(t => t.dept === 'Design' && t.assignee === 'VL' && t.status !== 'done').id);
  await ev(t => openTask(t), vlTask); log.push('GC opens VL card read-only: ' + await ev(() => document.querySelector('#tst').disabled)); await ev(() => closeDrawer());
  log.push('GC AI context mentions Vanessa workload: ' + await ev(() => /Vanessa Liew \(/.test(aiContext())));
  await login('SL'); await ev(() => { UI.dashTab = 'workload'; location.hash = 'dashboard'; render(); });
  log.push('SL workload rows: ' + await ev(() => [...document.querySelectorAll('.heat .who b')].map(e => e.textContent).join(',')));
  await login('CH'); await ev(() => { UI.dashTab = 'workload'; location.hash = 'dashboard'; render(); });
  log.push('CH workload rows: ' + await ev(() => [...document.querySelectorAll('.heat .who b')].map(e => e.textContent).join(',')));
  await login('ES'); await ev(() => { UI.dashTab = 'workload'; location.hash = 'dashboard'; render(); });
  log.push('ES workload rows: ' + await ev(() => [...document.querySelectorAll('.heat .who b')].map(e => e.textContent).join(',')));
  await login('GC'); await ev(() => { location.hash = 'access'; render(); }); await p.screenshot({ path: path.join(D, 'shot-access.png') });
  // 5) staff cannot open other dept
  await login('GC'); await ev(() => { location.hash = 'acc-payments'; render(); });
  log.push('GC on acc-payments blocked: ' + await ev(() => document.querySelector('#content').textContent.includes('don’t have access')));
  // 6) AI local answer + UI
  await login('SL'); await ev(() => { location.hash = 'home'; render(); toggleAI(true); });
  await p.click('[data-chip]'); await p.waitForTimeout(700);
  log.push('AI reply: ' + (await ev(() => AI.turns.map(t => t.role + ':' + t.content.slice(0, 80)).join(' || '))));
  await p.screenshot({ path: path.join(D, 'shot-home-ai.png') });
  // screenshots
  await login('SL'); await ev(() => { const k = S.session; for (let i = 0; i < 40; i++) { S.session = ['JT','VW','ES','LC'][i % 4]; createRequest('design-request', { title: 'Bulk ' + i, vendor: 'V' + (i % 5), needed: dd(i % 9 - 2), sizes: '1', priority: 'Low', brief: 'x' }, S.session, { silent: true }); } S.session = k; save(); UI.rqf = null; location.hash = 'requests-in'; render(); });
  await p.waitForTimeout(150);
  log.push('inbox tabs: ' + await ev(() => [...document.querySelectorAll('[data-rtab]')].map(b => b.textContent.trim()).join(' / ')) + ' | rows=' + await ev(() => document.querySelectorAll('.rq-t tbody tr').length) + ' | foot=' + await ev(() => document.querySelector('.rq-foot')?.textContent.trim()));
  await ev(() => { document.querySelector('[data-rtab="waiting"]').click(); }); await p.fill('#rqq', 'Bulk 1'); await p.waitForTimeout(400);
  log.push('inbox search: rows=' + await ev(() => document.querySelectorAll('.rq-t tbody tr').length) + ' focus=' + await ev(() => document.activeElement?.id));
  await p.selectOption('[data-rq="from"]', 'Marketing'); await p.waitForTimeout(100); log.push('inbox from filter: rows=' + await ev(() => document.querySelectorAll('.rq-t tbody tr').length) + ' clear=' + await ev(() => document.querySelector('#rqclear')?.textContent.trim()));
  await ev(() => document.querySelector('#rqclear').click()); await p.waitForTimeout(100); await p.screenshot({ path: path.join(D, 'shot-inbox.png') });
  const shots = [['SL', 'design-board'], ['SL', 'requests-in'], ['SL', 'dashboard'], ['JT', 'my-requests']];
  for (const [u, v] of shots) { await login(u); await ev(() => toggleAI(false)); await ev(v => { location.hash = v; render(); }, v); await p.waitForTimeout(150); await p.screenshot({ path: path.join(D, `shot-${v}.png`) }); }
  await login('SL'); await ev(() => { UI.curBoard = 'b-vendor'; location.hash = 'design-board'; render(); });
  const c2 = await p.$('.tk[data-task]'); const bb = await c2.boundingBox(); await p.mouse.click(bb.x + 40, bb.y + 40, { button: 'right' }); await p.hover('.ctx .ci:has-text("Move to list")'); await p.waitForTimeout(150); await p.screenshot({ path: path.join(D, 'shot-ctx.png') }); await ev(() => closeCtx());
  await ev(() => { S.session = null; location.hash = ''; render(); }); await p.screenshot({ path: path.join(D, 'shot-login.png') });
  // phone + dark
  await p.setViewportSize({ width: 390, height: 844 }); await login('SL'); await ev(() => { location.hash = 'design-board'; render(); }); await p.screenshot({ path: path.join(D, 'shot-phone.png') });
  const hscroll = await ev(() => document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth);
  log.push('phone horizontal page scroll: ' + hscroll);
  await p.setViewportSize({ width: 1440, height: 900 }); await p.emulateMedia({ colorScheme: 'dark' }); await login('BO'); await ev(() => { location.hash = 'home'; render(); }); await p.screenshot({ path: path.join(D, 'shot-dark.png') });
  console.log(log.join('\n')); console.log('ERRORS:', errs.length ? [...new Set(errs)].join('\n') : 'none');
  await b.close();
})().catch(e => { console.error('TEST FAIL', e); process.exit(1); });
