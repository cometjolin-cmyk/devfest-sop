{
const M = window.METHODS, KEY = 'devfest-sop-v1', $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LABEL = {job:'找實習、接案或正職',school:'做專題或作品集',work:'提升工作效率',game:'遊戲或 3D',web:'網頁或 App',design:'產品或 UI/UX',ai:'AI 應用'};
const TYPE = {think:'思考方式',method:'做事方法',tool:'工具',know:'技術觀念'};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date()), day = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const add = (s, n) => { const d = day(s); d.setDate(d.getDate()+n); return ymd(d); }, md = s => { const [,m,d] = s.split('-').map(Number); return `${m}/${d}`; };

// ---------- 儲存：只存在這個瀏覽器 ----------
const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s);
const nums = a => Array.isArray(a) ? [...new Set(a.filter(Number.isInteger))] : [];
const picks = (a, ok) => Array.isArray(a) ? a.filter(x => ok.includes(x)) : [];
function clean(o) {
  const s = {me:{goals:[],dirs:[],time:0}, m:{}, pick:{date:'',id:'',skip:[]}};
  if (!o || typeof o !== 'object') return s;
  s.me.goals = picks(o.me?.goals, ['job','school','work']); s.me.dirs = picks(o.me?.dirs, ['game','web','design','ai']);
  s.me.time = [30,60].includes(o.me?.time) ? o.me.time : 0;
  for (const x of M) { const r = o.m?.[x.id]; if (r) s.m[x.id] = {setup:nums(r.setup), loop:nums(r.loop), note:String(r.note||'').slice(0,4000),
    stamps:(Array.isArray(r.stamps)?r.stamps:[]).filter(t => t && isDate(t.d)).map(t => ({d:t.d, note:String(t.note||'').slice(0,4000)}))}; }
  if (o.pick && isDate(o.pick.date)) s.pick = {date:o.pick.date, id:String(o.pick.id||''), skip:picks(o.pick.skip, M.map(x=>x.id))};
  return s;
}
let mem = null, canSave = true;
const load = () => { try { mem = clean(JSON.parse(localStorage.getItem(KEY))); } catch { mem = mem || clean(null); } return mem; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { if (canSave) toast('這個瀏覽器不能儲存，關閉後進度會消失。'); canSave = false; } };
let st = load();
const rec = id => st.m[id] ||= {setup:[],loop:[],note:'',stamps:[]};
let timer; function toast(t) { const e = $('.toast'); if (!e) return; e.textContent = t; clearTimeout(timer); timer = setTimeout(() => e.textContent = '', 3500); }

// 可用網址帶入近況：#me=job,school;game,web
const h = location.hash.match(/^#me=([\w,]*);([\w,]*)$/);
if (h) { st.me.goals = picks(h[1].split(','), ['job','school','work']); st.me.dirs = picks(h[2].split(','), ['game','web','design','ai']); st.pick.date = ''; save(); history.replaceState(null, '', location.pathname); }

// ---------- 狀態與推薦 ----------
function status(x) {
  const r = st.m[x.id], last = r?.stamps.at(-1)?.d, due = last && add(last, x.every);
  const doing = !!r && (r.loop.length > 0 || (r.setup.length > 0 && !r.stamps.length));
  return {r, n:r?.stamps.length || 0, last, due, doing, over:!!due && due <= today()};
}
function next(x) {
  const r = st.m[x.id] || {setup:[],loop:[]};
  for (const k of ['setup','loop']) for (let i = 0; i < x[k].length; i++) if (!r[k].includes(i)) return {k, i, t:x[k][i]};
  return null;
}
const hash = s => { let n = 7; for (const c of s) n = (n*31 + c.charCodeAt(0)) >>> 0; return n % 1000 / 1000; };
const hit = (a, b) => a.filter(v => b.includes(v));
function score(x) {
  const s = status(x); if (s.due && !s.over && !s.doing) return -99;
  const g = hit(st.me.goals, x.goals), d = hit(st.me.dirs, x.dirs);
  let v = (s.doing ? 12 : 0) + (s.over ? 10 : 0) + hash(today() + x.id) * 4;
  if (st.me.goals.length) v += g.length ? 3 + (x.goals[0] === g[0]) + g.length : -4;
  if (st.me.dirs.length) v += d.length ? 2 + d.length * .4 : -3;
  if (st.me.time) v += x.min <= st.me.time ? 2 : -9;
  return v;
}
function reason(x) {
  const s = status(x), g = hit(st.me.goals, x.goals), d = hit(st.me.dirs, x.dirs);
  if (s.doing) return '你做到一半，先把這一輪做完。';
  if (s.over) return `上次是 ${md(s.last)}，每 ${x.every} 天一輪，該再做一次了。`;
  if (g.length || d.length) return `適合你選的「${[...g, ...d].slice(0, 2).map(k => LABEL[k]).join('」和「')}」。`;
  return '先選你的近況，推薦會更準。';
}
function choose() {
  const p = st.pick, t = today();
  if (p.date !== t) st.pick = {date:t, id:'', skip:[]};
  const cur = M.find(x => x.id === st.pick.id);
  if (cur && !(status(cur).last === t && !status(cur).doing)) return cur;
  let pool = M.filter(x => !st.pick.skip.includes(x.id) && status(x).last !== t);
  if (!pool.length) { st.pick.skip = []; pool = M.filter(x => status(x).last !== t); }
  const best = pool.sort((a, b) => score(b) - score(a))[0] || M[0];
  st.pick.id = best.id; save(); return best;
}
const slots = (stamps, fresh) => { const n = Math.max(6, Math.ceil((stamps.length + 1) / 6) * 6), from = Math.max(0, n - 12);
  return `<div class="slots" role="img" aria-label="已蓋 ${stamps.length} 個章">` + Array.from({length:n - from}, (_, j) => { const i = j + from, s = stamps[i];
    return s ? `<span class="slot on${fresh && i === stamps.length - 1 ? ' new' : ''}">${md(s.d)}</span>` : `<span class="slot">${i + 1}</span>`; }).join('') + '</div>'; };
function stamp(x) { const r = rec(x.id); r.stamps.push({d:today(), note:r.note.trim()}); r.loop = []; r.note = ''; save(); }
const setupDone = x => x.setup.every((_, i) => rec(x.id).setup.includes(i));

// ---------- 首頁 ----------
function hero(fresh) {
  const x = choose(), s = status(x), n = next(x), done = M.filter(m => status(m).last === today()).length;
  $('#today').innerHTML = `<div class="top"><span class="tag ${x.type}">${TYPE[x.type]}</span><h2 style="margin-top:8px"><a href="m/${x.id}.html">${esc(x.title)}</a></h2><p>${esc(reason(x))}</p>${slots(s.r?.stamps || [], fresh)}</div>
  <div class="step">${n ? `<p style="margin:0" class="note">${n.k === 'setup' ? '準備，只做一次' : `第 ${s.n + 1} 輪，步驟 ${n.i + 1} / ${x.loop.length}`}</p><h3>${esc(n.t[0])}</h3><p>${esc(n.t[1])}</p>` : `<h3>這一輪的步驟都完成了</h3><p>確認一下：${esc(x.done)}</p>`}
  <div class="row"><button id="did">${n ? '做完這一步' : '蓋章，完成這一輪'}</button><a class="btn alt" href="m/${x.id}.html">看完整 SOP</a><button class="link" id="swap">換一個推薦</button></div></div>`;
  $('#count').textContent = done ? `今天已經蓋了 ${done} 個章。` : '';
  $('#did').onclick = () => { if (n) { rec(x.id)[n.k].push(n.i); save(); toast('已記下，下一步準備好了。'); hero(); } else { stamp(x); toast(`蓋好章了，${x.every} 天後會再出現在首頁推薦。`); hero(); } list(); $('#did').focus(); };
  $('#swap').onclick = () => { st.pick.skip.push(x.id); st.pick.id = ''; save(); hero(); $('#swap').focus(); };
}
function list() {
  const q = $('#q').value.trim().toLowerCase(), types = $$('[name=type]:checked').map(e => e.value), only = $('#only').checked, free = $('#free').checked, due = $('#due').checked;
  let n = 0; const ul = $('#list');
  const order = [...M].sort((a, b) => (st.me.goals.length || st.me.dirs.length ? fit(b) - fit(a) : 0) || M.indexOf(a) - M.indexOf(b));
  for (const x of order) {
    const li = $('#li-' + x.id), s = status(x);
    const show = (!q || x.text.includes(q)) && (!types.length || types.includes(x.type)) && (!free || !x.need) && (!due || s.over || s.doing)
      && (!only || ((!st.me.goals.length || hit(st.me.goals, x.goals).length) && (!st.me.dirs.length || hit(st.me.dirs, x.dirs).length) && (!st.me.time || x.min <= st.me.time)));
    li.hidden = !show; n += show;
    $('.state', li).textContent = s.doing ? '進行中' : s.over ? '該再做一輪了' : s.due ? `下次 ${md(s.due)}` : '';
    ul.append(li);
  }
  $('#found').textContent = n ? `顯示 ${n} 個，共 ${M.length} 個` : '沒有符合的方法。放寬一個條件，或清除篩選。';
}
const fit = x => hit(st.me.goals, x.goals).length * 2 + hit(st.me.dirs, x.dirs).length;
if ($('#today')) {
  const sync = () => { $$('[name=goals],[name=dirs]').forEach(e => e.checked = st.me[e.name].includes(e.value)); $$('[name=time]').forEach(e => e.checked = +e.value === st.me.time); };
  sync();
  $('#me').onchange = () => { for (const k of ['goals','dirs']) st.me[k] = $$(`[name=${k}]:checked`).map(e => e.value); st.me.time = +($('[name=time]:checked')?.value || 0);
    st.pick = {date:today(), id:'', skip:[]}; save(); hero(); list(); };
  $('#filters').addEventListener('input', list); $('#filters').onsubmit = e => e.preventDefault();
  $('#clear').onclick = () => { $('#filters').reset(); list(); };
  const draw = () => { sync(); hero(); list(); }; draw();
  addEventListener('storage', () => { st = load(); draw(); });
  addEventListener('pageshow', e => { if (e.persisted) { st = load(); draw(); } });
  let seen = today(); document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== seen) { seen = today(); draw(); } });
}

// ---------- 方法頁 ----------
const page = document.body.dataset.method;
if (page) {
  const x = M.find(m => m.id === page);
  const draw = fresh => {
    const r = rec(x.id), s = status(x);
    $$('.steps input').forEach(e => e.checked = r[e.dataset.k].includes(+e.dataset.i));
    $('#slots').innerHTML = slots(r.stamps, fresh);
    const all = x.loop.every((_, i) => r.loop.includes(i)) && setupDone(x);
    $('#stamp').disabled = !all; $('#undo').hidden = !r.stamps.length;
    $('#hint').textContent = all ? `確認一下：${x.done}` : s.doing || !s.due ? `第 ${s.n + 1} 輪。準備和每輪步驟都勾完，就能蓋章。` : s.over ? '該再做一輪了。' : `下次是 ${md(s.due)}，想提早做也可以。`;
    if (document.activeElement !== $('#note')) $('#note').value = r.note;
    $('#past').innerHTML = r.stamps.map((t, i) => t.note ? `<li><b>第 ${i + 1} 輪，${md(t.d)}</b><br>${esc(t.note).replace(/\n/g, '<br>')}</li>` : '').reverse().join('');
  };
  $$('.steps input').forEach(e => e.onchange = () => { const r = rec(x.id), a = r[e.dataset.k], i = +e.dataset.i; r[e.dataset.k] = e.checked ? [...a, i] : a.filter(v => v !== i); save(); draw(); });
  $('#note').oninput = e => { rec(x.id).note = e.target.value; save(); };
  $('#stamp').onclick = () => { stamp(x); $('#note').value = ''; draw(true); toast(`蓋好章了，${x.every} 天後會再出現在首頁推薦。`); };
  $('#undo').onclick = () => { const r = rec(x.id), t = r.stamps.pop(); r.loop = x.loop.map((_, i) => i); if (t.note && !r.note) r.note = t.note; save(); draw(); toast('已取消上一個章。'); };
  $('#copy').onclick = async () => { const t = $('#tpl').textContent; try { await navigator.clipboard.writeText(t); toast('已複製。'); } catch { const g = getSelection(); g.selectAllChildren($('#tpl')); toast('已選取，請按 Ctrl+C 或長按複製。'); } };
  draw(); addEventListener('storage', () => { st = load(); draw(); }); addEventListener('pageshow', e => { if (e.persisted) { st = load(); draw(); } });
}

// ---------- 紀錄頁 ----------
if ($('#log')) {
  const draw = () => {
    const rows = M.flatMap(x => (st.m[x.id]?.stamps || []).map((t, i) => ({x, t, i}))).sort((a, b) => b.t.d.localeCompare(a.t.d));
    const up = M.map(x => ({x, s:status(x)})).filter(o => o.s.due || o.s.doing).sort((a, b) => (a.s.due || '').localeCompare(b.s.due || ''));
    $('#total').textContent = rows.length ? `一共 ${rows.length} 個章` : '還沒有章';
    $('#up').innerHTML = up.map(({x, s}) => `<li><div><span class="tag ${x.type}">${TYPE[x.type]}</span></div><h3><a href="m/${x.id}.html">${esc(x.title)}</a></h3><div class="meta">${s.doing ? '<span class="state">進行中</span>' : s.over ? '<span class="state">該再做一輪了</span>' : `下次 ${md(s.due)}`}</div></li>`).join('') || '<li><span></span><p>從首頁的今日推薦開始，做完一輪就會出現在這裡。</p></li>';
    $('#log').innerHTML = rows.map(({x, t, i}) => `<li><div>${t.d}</div><div><h3><a href="m/${x.id}.html">${esc(x.title)}</a></h3><p>${esc(t.note).replace(/\n/g, '<br>')}</p></div><div class="meta">第 ${i + 1} 輪</div></li>`).join('');
  };
  $('#export').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st, null, 1)], {type:'application/json'})); a.download = `sop-backup-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  $('#import').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (!o || !o.m || !o.me) throw 0; if (confirm('要用備份取代這個瀏覽器目前的紀錄嗎？')) { mem = st = clean(o); save(); draw(); toast('已還原備份。'); } } catch { toast('這個檔案不是本站的備份，紀錄沒有變動。'); } e.target.value = ''; };
  draw();
}
}
