// 用法：node build.mjs　把 src/ 的內容產生成 docs/ 裡的網頁
import { methods as M, routes } from './src/methods.mjs';
import { mkdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
const T = {think:'思考方式',method:'做事方法',tool:'工具',know:'技術觀念'};
const TD = {think:'做決定前先想一遍',method:'有步驟，可以反覆做',tool:'裝起來或接上就能用',know:'理解原理'};
const GOAL = [['job','找實習、接案或正職'],['school','做專題或作品集'],['work','提升工作效率']], DIR = [['game','遊戲或 3D'],['web','網頁或 App'],['design','產品或 UI/UX'],['ai','AI 應用']];
const e = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const by = id => M.find(x => x.id === id), every = n => n === 7 ? '每週' : n === 14 ? '每兩週' : n === 21 ? '每三週' : n === 30 ? '每月' : '每季';
const chips = (name, list, type = 'checkbox') => `<div class="chips">${list.map(([v, l]) => `<label><input type="${type}" name="${name}" value="${v}"><span>${l}</span></label>`).join('')}</div>`;
const page = ({title, desc, cur, up = '', body, attr = ''}) => `<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)}</title><meta name="description" content="${e(desc)}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='13' fill='%23f7a6c4' stroke='%23c4122f' stroke-width='3'/%3E%3Cpath d='M9 16l5 5 9-10' fill='none' stroke='%23c4122f' stroke-width='3'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700;900&display=swap"><link rel="stylesheet" href="${up}style.css"></head>
<body${attr}><a class="skip" href="#main">跳到內容</a>
<header class="site"><div class="wrap"><b><a href="${up}index.html">方法集章簿</a></b><nav aria-label="主選單">${[['index.html','今天'],['routes.html','路線'],['record.html','我的紀錄']].map(([h, l]) => `<a href="${up}${h}"${cur === h ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav></div></header>
<main id="main">${body}</main>
<footer><div class="wrap"><p>內容整理自 DevFest Taipei 2026 講者公開分享的簡報，著作權屬於各講者。步驟、範本和求職用法是本站依簡報重點延伸的，不代表講者意見。本站與 Google 及主辦單位無關。</p><p>你的近況和進度只存在這個瀏覽器，不會上傳。</p></div></footer>
<div class="toast" role="status"></div>
<script src="${up}data.js"></script><script src="${up}app.js"></script></body></html>`;

const out = 'docs'; rmSync(out, {recursive:true, force:true}); mkdirSync(out + '/m', {recursive:true});
const w = (f, s) => writeFileSync(`${out}/${f}`, s);
copyFileSync('src/style.css', out + '/style.css'); copyFileSync('src/app.js', out + '/app.js'); w('.nojekyll', '');
w('data.js', 'window.METHODS=' + JSON.stringify(M.map(({id,type,title,one,goals,dirs,every,min,need,setup,loop,done,when,src}) => ({id,type,title,goals,dirs,every,min,need,setup,loop,done,text:[title,one,...when,...src.slice(0,2)].join(' ').toLowerCase()}))) + ';');

w('index.html', page({title:'方法集章簿', desc:'把 DevFest Taipei 2026 的簡報變成可以反覆做的 SOP，每天推薦一步。', cur:'index.html', body:`
<div class="hero"><div class="wrap"><div><h1>今天做這一步</h1><p class="lead">${M.length} 個方法和工具，都拆成可以反覆做的步驟。做完一輪蓋一個章，時間到了再回來做下一輪。</p><p class="lead" id="count" aria-live="polite"></p></div><div class="card" id="today"><div class="top"><h2>正在挑選今天的步驟</h2><p>如果一直沒出現，請開啟 JavaScript，或直接看下方的清單。</p></div></div></div></div>
<section class="band"><div class="wrap"><h2>我的近況</h2><p class="note">改了會立刻重新推薦。可以複選。</p><form id="me" class="me">
<fieldset><legend>我正在</legend>${chips('goals', GOAL)}</fieldset><fieldset><legend>想走的方向</legend>${chips('dirs', DIR)}</fieldset><fieldset><legend>今天有多少時間</legend>${chips('time', [['30','30 分鐘內'],['60','1 小時內'],['0','不限']], 'radio')}</fieldset></form></div></section>
<section class="band"><div class="wrap"><h2>全部方法</h2><form id="filters" class="filters"><div><label for="q" class="note">搜尋方法、情況或講者</label><input type="search" id="q" autocomplete="off"></div>
${chips('type', Object.entries(T))}<div class="chips"><label><input type="checkbox" id="only"><span>只看符合近況的</span></label><label><input type="checkbox" id="free"><span>不需帳號或設備</span></label><label><input type="checkbox" id="due"><span>進行中或到期</span></label></div>
<div class="row"><p id="found" class="note" aria-live="polite"></p><button type="button" class="link" id="clear">清除篩選</button></div></form>
<ul class="list" id="list">${M.map(x => `<li id="li-${x.id}"><div><span class="tag ${x.type}">${T[x.type]}</span></div><div><h3><a href="m/${x.id}.html">${e(x.title)}</a></h3><p>${e(x.one)}</p></div><div class="meta"><span class="state"></span>${every(x.every)}一輪，約 ${x.min} 分鐘</div></li>`).join('')}</ul></div></section>`}));

w('routes.html', page({title:'路線｜方法集章簿', desc:'依目標排好的方法順序：找實習或接案、做作品集、提升工作效率。', cur:'routes.html', body:`<div class="hero"><div class="wrap" style="display:block"><h1>照著目標走</h1><p class="lead">不知道從哪裡開始，就選一條路線，從第一個做起。週次是建議，可以依你的時間調整。</p></div></div>
${routes.map(r => `<section class="band" id="${r.id}"><div class="wrap route"><div><h2>${r.title}</h2><p style="margin-top:10px">${r.lead}</p></div><ol>${r.steps.map(([id, t, d]) => `<li><span>${t}</span><div><h3><a href="m/${id}.html">${e(by(id).title)}</a></h3><p>${e(d)}</p></div></li>`).join('')}</ol></div></section>`).join('')}`}));

w('record.html', page({title:'我的紀錄｜方法集章簿', desc:'已完成的輪次、下次時間與備份。', cur:'record.html', body:`<div class="hero"><div class="wrap" style="display:block"><h1 id="total">我的紀錄</h1><p class="lead">紀錄存在這個瀏覽器。換電腦或清除瀏覽資料之前，先下載備份。</p><div class="row" style="margin-top:18px"><button id="export">下載備份</button><label class="btn alt" for="import" style="position:relative">從備份還原<input type="file" id="import" accept="application/json,.json" style="position:absolute;inset:0;opacity:0;width:100%;cursor:pointer"></label></div></div></div>
<section class="band"><div class="wrap"><h2>接下來</h2><ul class="list" id="up"></ul></div></section><section class="band"><div class="wrap"><h2>做過的每一輪</h2><ul class="list" id="log"></ul></div></section>`}));

const steps = (k, a) => `<ol class="steps">${a.map(([t, d], i) => `<li><label><input type="checkbox" data-k="${k}" data-i="${i}"><span><b>${e(t)}</b><small>${e(d)}</small></span></label></li>`).join('')}</ol>`;
for (const x of M) w(`m/${x.id}.html`, page({title:`${x.title}｜方法集章簿`, desc:x.one, up:'../', attr:` data-method="${x.id}"`, body:`
<div class="mhead ${x.type}"><div class="wrap"><p>${T[x.type]}：${TD[x.type]}</p><h1>${e(x.title)}</h1><p class="one">${e(x.one)}</p></div></div>
<section class="band"><div class="wrap cols"><div>
<section><h2>為什麼有用</h2><p>${e(x.why)}</p>${x.note ? `<p class="note" style="margin-top:10px">${e(x.note)}</p>` : ''}</section>
<section><h2>準備，只做一次</h2>${steps('setup', x.setup)}</section>
<section><h2>${every(x.every)}做一輪</h2>${steps('loop', x.loop)}</section>
<section><h2>${e(x.tpl[0])}</h2><pre id="tpl">${e(x.tpl[1])}</pre><button class="alt" id="copy">複製範本</button></section>
<section><h2>${x.id === 'agent-check' || x.id === 'local-ai' ? '要注意' : x.id === 'ai-rules' || x.goals.includes('job') || x.goals.includes('school') ? '用在作品集、面試或接案' : '實際使用'}</h2><p>${e(x.use)}</p></section>
</div><div class="aside"><section><h2>集章</h2><div id="slots"></div><p id="hint" style="margin:14px 0" aria-live="polite"></p><label for="note"><b>這一輪學到什麼</b></label><textarea id="note" rows="4" style="margin:6px 0 12px"></textarea><div class="row"><button id="stamp" disabled>蓋章，完成這一輪</button><button class="link" id="undo" hidden>取消上一個章</button></div><ul id="past" class="dots" style="margin-top:14px"></ul></section>
<section><h2>什麼時候用</h2><ul class="dots">${x.when.map(t => `<li>${e(t)}</li>`).join('')}</ul></section>
<section><h2>需要準備</h2><p>${x.need ? e(x.need) : '不需要特別的帳號或設備。'}</p><p>每輪約 ${x.min} 分鐘</p></section>
<section><h2>原始簡報</h2><p><a href="${e(x.src[2])}" target="_blank" rel="noopener">${e(x.src[1])}</a><br>${e(x.src[0])}</p>${(x.links || []).map(([l, u]) => `<p><a href="${e(u)}" target="_blank" rel="noopener">${e(l)}</a></p>`).join('')}</section>
<section><h2>接著可以看</h2><ul class="dots">${x.rel.map(id => `<li><a href="${id}.html">${e(by(id).title)}</a></li>`).join('')}</ul></section>
</div></div></section>`}));
console.log(`完成：${M.length} 個方法頁`);
