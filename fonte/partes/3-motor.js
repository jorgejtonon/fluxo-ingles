
/* ============================================================
   Utilidades
   ============================================================ */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const plain = s => String(s ?? '').replace(/\*\*/g, '').trim();
const enc = s => encodeURIComponent(plain(s));
const today = (d=new Date()) => d.toLocaleDateString('en-CA');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return today(d); };
const fmtDate = iso => { try { return new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', {day:'2-digit', month:'short'}).replace('.', ''); } catch { return iso; } };
const fmtTime = ts => { try { return new Date(ts).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}); } catch { return ''; } };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LS = {
  get(k, d=''){ try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
  set(k, v){ try { v === '' || v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
  json(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  setJSON(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

function toast(msg){
  const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800);
}
function sheet(html, onMount){
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => bg.remove();
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  document.body.appendChild(bg); onMount && onMount(bg.firstElementChild, close); return close;
}
function confirmSheet(text, okLabel, onOk){
  sheet(`<h3>${esc(text)}</h3><div class="row"><button class="btn primary" data-ok>${esc(okLabel)}</button><button class="btn" data-close>Cancelar</button></div>`,
    (el, close) => el.querySelector('[data-ok]').onclick = () => { close(); onOk(); });
}
async function copyText(text, el){
  try { await navigator.clipboard.writeText(text); toast('Copiado'); }
  catch {
    if (el) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    toast('Texto selecionado: toque em Copiar');
  }
}
async function downloadText(name, text, type='text/plain'){
  if (window.claude && window.claude.use) {
    try { const d = await window.claude.use('downloads'); if (d) { await d.save({filename:name, data:text}); return; } } catch (e) { toast('Download não concluído'); return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {type}));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* Frase no padrão: inglês → leitura → tradução */
function ph(p, {size='', say=true, hidePt=false, slow=true}={}){
  if (!p) return '';
  return `<div class="ph ${size} ${hidePt ? 'hide-pt' : ''}">
    <p class="en">${md(p.en)}</p>
    ${p.reading ? `<p class="rd">${md(p.reading)}</p>` : ''}
    ${p.pt ? `<p class="pt">${md(p.pt)}</p>` : ''}
    ${say ? sayBtns(p.en, slow) : ''}
  </div>`;
}
function sayBtns(en, slow=true){
  if (!TTS.ok) return '';
  return `<div class="say"><button type="button" data-say="${enc(en)}">${ico('speaker')}Ouvir</button>${slow ? `<button type="button" data-say="${enc(en)}" data-slow="1">${ico('slow')}Lenta</button>` : ''}</div>`;
}
function chunksOf(s){
  const words = plain(s).split(/\s+/); const out = []; let cur = [];
  words.forEach(w => { cur.push(w); if (cur.length >= 3 && (/[,.;?!]$/.test(w) || cur.length >= 4)) { out.push(cur.join(' ')); cur = []; } });
  if (cur.length) { if (cur.length === 1 && out.length) out[out.length-1] += ' ' + cur[0]; else out.push(cur.join(' ')); }
  return out;
}

/* ============================================================
   Estado (v2) — migra sozinho do app anterior (fluxo.v1)
   ============================================================ */
const KEY = 'fluxo.v2';
function defaults(){
  return {
    v:2, updatedAt:0,
    profile:{name:'Jorge', lessonId:'1A', mode:'laminar', pt:'apoio', rate:'normal', voice:'', autoSpeak:true, minutes:20, newPerDay:6, theme:'auto', local:'', explain:'auto', onboarded:false},
    learn:{unit:'u1'},
    cards:{}, errors:[], history:[], lessons:{},
    stats:{days:{}, sounds:{}, usage:{}},
    session:null
  };
}
function merge(base, inc){
  const out = {...base, ...inc};
  out.profile = {...base.profile, ...(inc.profile||{})};
  out.learn = {...base.learn, ...(inc.learn||{})};
  out.stats = {...base.stats, ...(inc.stats||{})};
  if (Array.isArray(out.stats.days)) out.stats.days = {};
  return out;
}
function fromV1(o){
  const s = defaults();
  const p = o.profile || {};
  ['name','lessonId','mode','pt','rate','voice','autoSpeak'].forEach(k => { if (p[k] !== undefined) s.profile[k] = p[k]; });
  Object.entries(o.cards || {}).forEach(([id, c]) => {
    if (!c || !c.en) return;
    if (c.src === 'inicial' && !(c.box > 0)) return; // cartões-semente nunca estudados: não entram como revisão
    s.cards[id] = {en:c.en, reading:c.reading||'', pt:c.pt||'', src:c.src||'v1', box:Math.min(7, c.box||0), due:c.due||today(), added:c.added||today(), seen:0, lapses:0};
  });
  s.errors = Array.isArray(o.errors) ? o.errors : [];
  s.history = Array.isArray(o.history) ? o.history : [];
  s.lessons = o.lessons || {};
  const xp = (o.stats && o.stats.xp) || {};
  ((o.stats && o.stats.days) || []).forEach(d => { s.stats.days[d] = {min:0, said:0, ok:0, rev:0, neu:0, sess:0, xp:xp[d]||0}; });
  s.stats.usage = (o.stats && o.stats.usage) || {};
  s.profile.onboarded = !!(Object.keys(s.cards).length || s.history.length);
  return s;
}
function loadState(){
  try { const raw = localStorage.getItem(KEY); if (raw) return merge(defaults(), JSON.parse(raw)); } catch {}
  try { const r1 = localStorage.getItem('fluxo.v1'); if (r1) { const s = fromV1(JSON.parse(r1)); s.updatedAt = Date.now(); return s; } } catch {}
  return defaults();
}
let S = loadState();
function persistLocal(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
function save(){ S.updatedAt = Date.now(); persistLocal(); Sync.schedule(); }
function saveSoon(){ clearTimeout(saveSoon.t); saveSoon.t = setTimeout(save, 2500); }
function applyTheme(){ const t = S.profile.theme; if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; }

/* Estatística do dia e tempo de estudo de verdade (só conta enquanto você usa) */
function day(d=today()){ return S.stats.days[d] || (S.stats.days[d] = {min:0, said:0, ok:0, rev:0, neu:0, sess:0}); }
function bump(k, n=1){ const x = day(); x[k] = (x[k]||0) + n; saveSoon(); }
function addTime(ms){ if (!(ms > 0)) return; const x = day(); x.min = Math.round(((x.min||0) + Math.min(ms, 120000) / 60000) * 100) / 100; saveSoon(); }
const Activity = {
  last:0,
  ping(){ const n = Date.now(); if (this.last && n - this.last < 90000) addTime(n - this.last); this.last = n; }
};
function active(d){ const x = S.stats.days[d]; return !!x && ((x.min||0) >= 1 || x.sess > 0 || x.rev > 0 || x.said > 0); }
function streak(){
  let d = today(), n = 0;
  if (!active(d)) d = addDays(d, -1);
  while (active(d)) { n++; d = addDays(d, -1); }
  return n;
}
function logHistory(type, title, detail){
  S.history.unshift({d:today(), at:Date.now(), type, title, detail:detail||''});
  S.history = S.history.slice(0, 200); save();
}

/* ============================================================
   Revisão espaçada (recordar antes de ver)
   Intervalos: 1, 3, 7, 14, 30, 60, 120 dias
   ============================================================ */
const IVL = [0, 1, 3, 7, 14, 30, 60, 120];
const cardId = en => hash(plain(en).toLowerCase().replace(/[^a-z0-9' ]/g, ''));
function addCard(p, src='aula', due=addDays(today(), 1)){
  if (!p || !p.en) return false;
  const id = cardId(p.en);
  if (S.cards[id]) return false;
  S.cards[id] = {en:p.en, reading:p.reading||'', pt:p.pt||'', src, box:0, due, added:today(), seen:0, lapses:0};
  return true;
}
function dueCards(limit=999){
  const t = today();
  return Object.entries(S.cards).filter(([, c]) => c.due <= t && c.pt)
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || a[1].box - b[1].box)
    .slice(0, limit).map(([id, c]) => ({id, ...c}));
}
function gradeCard(id, g){
  const c = S.cards[id]; if (!c) return;
  c.seen = (c.seen||0) + 1; c.last = today();
  if (g === 0) { c.lapses = (c.lapses||0) + 1; c.box = Math.max(0, Math.min(c.box, 1) - 1); c.due = addDays(today(), 1); }
  else if (g === 1) { c.box = Math.max(1, c.box); c.due = addDays(today(), Math.max(1, Math.round(IVL[c.box] / 2))); }
  else { c.box = Math.min(7, c.box + 1); c.due = addDays(today(), IVL[c.box]); }
  bump('rev');
}
const learnedCount = () => Object.values(S.cards).filter(c => c.box >= 3).length;
function unitProgress(uid){
  const items = coreById(uid).items;
  const k = items.filter(([en]) => S.cards[cardId(en)]).length;
  return {k, n:items.length, pct:Math.round(k / items.length * 100)};
}
function nextNew(n){
  const idx = Math.max(0, CORE.findIndex(u => u.id === S.learn.unit));
  const order = CORE.slice(idx).concat(CORE.slice(0, idx));
  const out = [];
  for (const u of order) for (const [en, reading, pt] of u.items) {
    if (out.length >= n) return out;
    if (!S.cards[cardId(en)]) out.push({en, reading, pt, u:u.id});
  }
  return out;
}
function logError(fx){
  if (!fx || !fx.right) return;
  const k = plain(fx.right).toLowerCase();
  const e = S.errors.find(x => plain(x.right).toLowerCase() === k);
  if (e) { e.n++; e.last = today(); e.wrong = fx.wrong || e.wrong; }
  else S.errors.unshift({wrong:fx.wrong||'', right:fx.right, reading:fx.reading||'', pt:fx.pt||'', why:fx.why||'', n:1, last:today()});
  S.errors = S.errors.slice(0, 150);
  addCard({en:fx.right, reading:fx.reading, pt:fx.pt}, 'erro');
}
function soundStat(id, ok){
  const s = S.stats.sounds[id] || (S.stats.sounds[id] = {n:0, ok:0, recent:[]});
  s.n++; if (ok) s.ok++;
  s.recent = [...(s.recent||[]), ok ? 1 : 0].slice(-20);
}
function weakestSound(){
  const score = (s, k) => { const r = (S.stats.sounds[s.id]||{}).recent || []; return r.length < 6 ? -1 + k * .01 : r.reduce((a, b) => a + b, 0) / r.length; };
  return SOUNDS.map((s, k) => [s, score(s, k)]).sort((a, b) => a[1] - b[1])[0][0];
}

/* ============================================================
   Diagnóstico: o que a IA respondeu, quanto demorou, que erro deu
   ============================================================ */
const Diag = {
  items: LS.json('fluxo.diag', []),
  add(x){ this.items.unshift({at:Date.now(), ...x}); this.items = this.items.slice(0, 80); LS.setJSON('fluxo.diag', this.items); },
  clear(){ this.items = []; LS.setJSON('fluxo.diag', []); }
};
window.addEventListener('error', e => Diag.add({eng:'app', ok:false, code:'js', msg:String(e.message||'').slice(0, 140)}));
window.addEventListener('unhandledrejection', e => { const r = e.reason; if (r && r.code) return; Diag.add({eng:'app', ok:false, code:'promise', msg:String((r && r.message) || r || '').slice(0, 140)}); });

/* ============================================================
   Voz: ouvir (síntese) e falar (reconhecimento) — sempre com tempo máximo
   ============================================================ */
const TTS = {
  ok: typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined',
  voices: [], all: [], gen:0,
  init(){
    if (!this.ok) return;
    const load = () => { try { this.all = speechSynthesis.getVoices(); this.voices = this.all.filter(v => /^en[-_]/i.test(v.lang)); } catch {} };
    load(); try { speechSynthesis.addEventListener('voiceschanged', load); } catch {}
  },
  ptVoice(){ return this.all.find(v => /^pt[-_]BR/i.test(v.lang)) || this.all.find(v => /^pt/i.test(v.lang)) || null; },
  pick(){
    const want = S.profile.voice;
    let v = this.voices.find(v => v.name === want);
    if (!v) v = this.voices.find(v => /en-US/i.test(v.lang) && /Google|Samantha|Aria|Jenny|Natural/i.test(v.name)) || this.voices.find(v => /en-US/i.test(v.lang)) || this.voices[0];
    return v || null;
  },
  /* Várias vozes (sotaques diferentes) para treinar o ouvido */
  variety(){
    const byLang = {};
    this.voices.forEach(v => { const k = v.lang.toLowerCase(); (byLang[k] = byLang[k] || []).push(v); });
    const out = Object.values(byLang).map(a => a[0]);
    this.voices.forEach(v => { if (out.length < 5 && !out.includes(v)) out.push(v); });
    return out.length ? out : [null];
  },
  speak(text, {slow=false, voice=null, rate=null, onStart, onEnd}={}){
    const t = plain(text);
    if (!this.ok || !t) { onEnd && onEnd(); return Promise.resolve(); }
    try { speechSynthesis.cancel(); } catch {}
    Activity.ping();
    const gen = ++this.gen;
    const parts = (t.match(/[^.!?]+[.!?]*/g) || [t]).map(s => s.trim()).filter(Boolean);
    const r = rate || (slow ? 0.7 : (S.profile.rate === 'slow' ? 0.84 : 0.96));
    return new Promise(res => {
      let i = 0, settled = false; onStart && onStart();
      const words = t.split(/\s+/).length;
      const guard = setTimeout(() => finish(), 3500 + words * 520 / r);
      function finish(){ if (settled) return; settled = true; clearTimeout(guard); onEnd && onEnd(); res(); }
      const next = () => {
        if (gen !== TTS.gen) return finish();
        if (i >= parts.length) return finish();
        const u = new SpeechSynthesisUtterance(parts[i++]);
        const v = voice || TTS.pick();
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
        u.rate = r;
        u.onend = next; u.onerror = finish;
        try { speechSynthesis.speak(u); } catch { finish(); }
      };
      next();
    });
  },
  stop(){ this.gen++; if (this.ok) try { speechSynthesis.cancel(); } catch {} }
};
const STT = {
  Ctor: window.SpeechRecognition || window.webkitSpeechRecognition || null,
  blocked:false, cur:null,
  get ok(){ return !!this.Ctor && !this.blocked; },
  listen(onPartial, {maxMs=12000}={}){
    return new Promise((resolve, reject) => {
      let r; try { r = new this.Ctor(); } catch { this.blocked = true; return reject({code:'mic'}); }
      r.lang = 'en-US'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false;
      let text = '', settled = false;
      const end = (err) => { if (settled) return; settled = true; clearTimeout(t1); clearTimeout(t2); if (this.cur === r) this.cur = null; err ? reject(err) : resolve(text.trim()); };
      const t1 = setTimeout(() => { try { r.stop(); } catch {} }, maxMs);
      const t2 = setTimeout(() => { try { r.abort(); } catch {} end(); }, maxMs + 2500);
      r.onresult = e => { text = Array.from(e.results).map(x => x[0].transcript).join(' '); onPartial && onPartial(text); };
      r.onerror = e => {
        if (e.error === 'no-speech' || e.error === 'aborted') return;
        if (['not-allowed','service-not-allowed','audio-capture'].includes(e.error)) this.blocked = true;
        end({code:e.error});
      };
      r.onend = () => end();
      try { r.start(); this.cur = r; } catch { this.blocked = true; end({code:'start'}); }
    });
  },
  /* Fala longa (fluência): reinicia sozinho quando o celular para de ouvir, até acabar o tempo */
  stream(onText, ms){
    let finals = '', stopped = false; const until = Date.now() + ms;
    const done = (async () => {
      while (!stopped && Date.now() < until - 600) {
        let part = '';
        try { part = await this.listen(t => onText((finals + ' ' + t).trim()), {maxMs:Math.max(1500, until - Date.now())}); }
        catch { if (this.blocked) break; await sleep(300); }
        if (part) { finals = (finals + ' ' + part).trim(); onText(finals); }
      }
      return finals;
    })();
    return {done, stop:() => { stopped = true; this.stop(); }};
  },
  stop(){ try { this.cur && this.cur.stop(); } catch {} }
};

/* Nota de pronúncia: compara o que foi dito (ou ditado) com a frase-alvo, palavra por palavra */
const CONTR = {"i'm":"i am","you're":"you are","he's":"he is","she's":"she is","it's":"it is","we're":"we are","they're":"they are","what's":"what is","where's":"where is","that's":"that is","there's":"there is","don't":"do not","doesn't":"does not","didn't":"did not","can't":"can not","cannot":"can not","won't":"will not","isn't":"is not","aren't":"are not","wasn't":"was not","weren't":"were not","i'd":"i would","i'll":"i will","let's":"let us","i've":"i have","you've":"you have","we've":"we have","couldn't":"could not","wouldn't":"would not","haven't":"have not","hasn't":"has not","how's":"how is","who's":"who is","we'll":"we will","you'll":"you will","it'll":"it will","they'll":"they will","there're":"there are"};
function normWords(s){
  return plain(s).toLowerCase().replace(/[’`´]/g, "'").replace(/[^a-z0-9'\s-]/g, ' ').split(/[\s-]+/)
    .map(w => w.replace(/^'+|'+$/g, '')).filter(Boolean).flatMap(w => (CONTR[w]||w).split(' '));
}
function lev(a, b){
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({length:n+1}, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j]+1, cur[j-1]+1, prev[j-1] + (a[i-1] === b[j-1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);
function scoreSpeech(target, said){
  const tokens = plain(target).split(/\s+/).filter(Boolean);
  const T = [], owner = [];
  tokens.forEach((tok, i) => normWords(tok).forEach(w => { T.push(w); owner.push(i); }));
  const U = normWords(said);
  const n = T.length, m = U.length;
  const dp = Array.from({length:n+1}, () => new Float64Array(m+1));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const s = sim(T[i-1], U[j-1]); dp[i][j] = Math.max(dp[i-1][j], dp[i][j-1], dp[i-1][j-1] + (s >= .5 ? s : 0));
  }
  const best = new Array(n).fill(0); let i = n, j = m;
  while (i > 0 && j > 0) {
    const s = sim(T[i-1], U[j-1]);
    if (s >= .5 && Math.abs(dp[i][j] - (dp[i-1][j-1] + s)) < 1e-9) { best[i-1] = s; i--; j--; }
    else if (dp[i-1][j] >= dp[i][j-1]) i--; else j--;
  }
  const tokScore = tokens.map(() => 1);
  best.forEach((s, k) => { tokScore[owner[k]] = Math.min(tokScore[owner[k]], s); });
  const words = tokens.map((t, k) => ({t, s: normWords(t).length ? tokScore[k] : 1}));
  const total = words.length || 1;
  const pts = words.reduce((a, w) => a + (w.s >= .99 ? 1 : w.s >= .6 ? .5 : 0), 0);
  return {pct: Math.round(pts / total * 100), words};
}
function scoreHTML(r){
  return `<div class="between"><div class="score">${r.words.map(w => `<span class="${w.s >= .99 ? 'ok' : w.s >= .6 ? 'close' : 'miss'}">${esc(w.t)}</span>`).join('')}</div><div class="pct">${r.pct}<small style="font-size:1rem">%</small></div></div>`;
}

/* ============================================================
   Explicar o erro em português (sem IA): compara palavra por palavra
   e reconhece os erros mais comuns de quem fala português
   ============================================================ */
const WD = {
  be:['am','is','are','was','were','be','been'],
  subj:['i','you','he','she','it','we','they','there'],
  prep:['in','on','at','from','of','for','with','by','about','into','until','after','before'],
  freq:['always','usually','often','sometimes','never','rarely'],
  time:['today','tomorrow','yesterday','tonight','now','later','soon','morning','week','day','year','month'],
  adj:['big','small','new','old','good','bad','deep','long','short','high','low','main','next','last','first','civil','technical','safe','ready','late','early','busy','important','great','nice','free','full','wet','dry','clean','open','closed','heavy','cheap','expensive','fast','slow','easy','hard','final','public','local','international','sanitary','concrete','plastic'],
  wh:['what','where','when','who','how','why','which'],
  voiced:['the','this','that','they','there','then','those','these','though','them','their','with','other','mother','father','brother','weather']
};
const IRREG = {went:'go', had:'have', was:'be', were:'be', did:'do', saw:'see', made:'make', took:'take', came:'come', got:'get', said:'say', bought:'buy', wrote:'write', met:'meet', left:'leave', began:'begin', built:'build', found:'find', gave:'give', knew:'know', thought:'think', told:'tell', spoke:'speak', sent:'send', paid:'pay', spent:'spend', brought:'bring', ate:'eat', drank:'drink', drove:'drive', flew:'fly', slept:'sleep', woke:'wake', felt:'feel', heard:'hear', kept:'keep', lost:'lose', ran:'run', sold:'sell', stood:'stand', understood:'understand', became:'become', chose:'choose', fell:'fall', forgot:'forget', taught:'teach', caught:'catch', broke:'break', dug:'dig', laid:'lay', led:'lead', meant:'mean', rode:'ride', won:'win', sat:'sit', wore:'wear'};
const HOMO = [['where','were','wear'],['their','there'],['to','two','too'],['for','four'],['right','write'],['hear','here'],['know','no'],['meet','meat'],['week','weak'],['by','buy','bye'],['one','won'],['our','hour'],['see','sea'],['wait','weight'],['whole','hole'],['new','knew'],['road','rode'],['eight','ate'],['plain','plane'],['piece','peace']];
const PREP_HINT = {
  at:'"At" é para hora e lugar exato: "at 8 o\'clock", "at the site", "at work".',
  in:'"In" é para cidade, país, mês, ano e dentro de algo: "in Brazil", "in May", "in the trench".',
  on:'"On" é para dias e datas: "on Monday", "on May 5th"; e sobre uma superfície: "on the table".',
  from:'"From" indica origem: "I\'m from Brazil", "from 8 to 5".',
  for:'"For" indica finalidade ou duração: "for the meeting", "for two years".',
  with:'"With" é "com": "I work with water systems".',
  of:'"Of" é "de" no sentido de parte ou posse: "the end of the day".',
  to:'"To" indica destino: "go to the site", "send it to me".',
  about:'"About" é "sobre": "talk about the project".',
  by:'"By" é "por/até": "by Friday" (até sexta).'
};
function alignOps(T, U){
  const n = T.length, m = U.length;
  const D = Array.from({length:n+1}, (_, i) => { const r = new Float64Array(m+1); r[0] = i; return r; });
  for (let j = 0; j <= m; j++) D[0][j] = j;
  const cost = (a, b) => a === b ? 0 : (sim(a, b) >= .5 ? .6 + (1 - sim(a, b)) * .4 : 1.4);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i-1][j] + 1, D[i][j-1] + 1, D[i-1][j-1] + cost(T[i-1], U[j-1]));
  const ops = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && Math.abs(D[i][j] - (D[i-1][j-1] + cost(T[i-1], U[j-1]))) < 1e-9) { ops.push({op: T[i-1] === U[j-1] ? 'ok' : 'sub', t:T[i-1], u:U[j-1], ti:i-1}); i--; j--; }
    else if (i > 0 && Math.abs(D[i][j] - (D[i-1][j] + 1)) < 1e-9) { ops.push({op:'del', t:T[i-1], ti:i-1}); i--; }
    else { ops.push({op:'ins', u:U[j-1], ti:i}); j--; }
  }
  return ops.reverse();
}
function soundPair(t, u){
  const S1 = id => SOUNDS.find(s => s.id === id);
  if (/^th/.test(t) && /^[tfsd]/.test(u) && !/^th/.test(u)) return S1(WD.voiced.includes(t) ? 'dh' : 'th');
  if (/th/.test(t) && !/th/.test(u) && sim(t.replace('th', 'f'), u) >= .6) return S1('th');
  if (/^r/.test(t) && /^h/.test(u) && sim(t.slice(1), u.slice(1)) >= .6) return S1('r');
  const pr = SOUNDS.find(s => s.pairs.some(([a, b]) => (a === t && b === u) || (a === u && b === t)));
  if (pr) return pr;
  if (t.length > 2 && u.length > 2 && t.slice(0, -1) === u.slice(0, -1) && /[mn]$/.test(t) && /[mn]$/.test(u)) return S1('mn');
  if (/(ee|ea)/.test(t) && sim(t.replace(/ee|ea/, 'i'), u) >= .75) return S1('i');
  return null;
}
function explainLocal(target, said, how='typed'){
  const T = normWords(target), U = normWords(said);
  if (!U.length || !T.length) return [];
  const out = [];
  const add = (k, msg) => { if (!out.some(o => o.k === k)) out.push({k, msg}); };
  const sU = ' ' + U.join(' ') + ' ', sT = ' ' + T.join(' ') + ' ';
  const isQ = /\?\s*$/.test(plain(target));
  const sc = scoreSpeech(target, said).pct;
  // erros clássicos de brasileiro, olhando a frase inteira
  if (/ have [a-z0-9]+ years? /.test(sU) && / years? old /.test(sT)) add('age', 'Idade em inglês usa o verbo **be**: "I\'m 45 years old" (eu **estou com** 45 anos). "I have 45 years" é tradução literal do português.');
  if (/ (am|is|are) agree /.test(sU)) add('agree', '"Agree" já é verbo: diga "I agree" (eu concordo), sem "am".');
  if (/ people is /.test(sU)) add('people', '"People" é plural em inglês: "people **are**".');
  if (/ (informations|advices|equipments|furnitures|knowledges) /.test(sU)) add('unc', 'Information, advice, equipment e knowledge não têm plural em inglês: nunca com -s.');
  if (/ explain me /.test(sU)) add('explain', 'Diga "explain it **to** me" ou "can you explain this?". "Explain me" não existe.');
  if (/ depends? of /.test(sU)) add('depend', 'Em inglês é "depend **on**", não "depend of".');
  if (/ married with /.test(sU)) add('married', 'Em inglês é "married **to**" (casado com).');
  if (/ more (big|small|cheap|fast|long|short|deep|high|low|old|new|good|bad|easy|hard) /.test(sU)) add('comp', 'Adjetivo curto compara com **-er**: "bigger", "cheaper", "deeper" (não "more big"). "Good" vira "better"; "bad" vira "worse".');
  if (sc < 35 && !out.length) {
    add('far', how === 'mic' ? 'O microfone entendeu uma frase bem diferente. Ouça a versão lenta, repita em blocos curtos (os botões de cada pedaço) e fale de novo, mais devagar e mais perto do celular.'
      : 'A frase ficou bem diferente da certa. Leia a frase certa, ouça na lenta e escreva de novo, pedaço por pedaço.');
    return out;
  }
  // mesmas palavras em outra ordem
  const bag = a => a.slice().sort().join(' ');
  if (bag(T) === bag(U) && T.join(' ') !== U.join(' ')) { add('order', orderMsg(T, U, isQ)); return out; }
  const ops = alignOps(T, U);
  const has = k => out.some(x => x.k === k);
  ops.forEach((o, k) => {
    if (has('age') && (o.u === 'have' || o.t === 'old' || WD.be.includes(o.t))) return;
    if (has('agree') && o.op === 'ins' && WD.be.includes(o.u)) return;
    if (o.op === 'sub') subMsg(o, T, how, add);
    else if (o.op === 'del') delMsg(o.t, T, add, isQ);
    else if (o.op === 'ins') insMsg(o.u, ops[k + 1], add);
  });
  const diffs = ops.filter(o => o.op !== 'ok').length;
  if (out.length > 3) return out.slice(0, 3).concat([{k:'more', msg:`E mais ${out.length - 3} diferença(s): compare palavra por palavra com a frase certa.`}]);
  if (!out.length && diffs) add('cmp', 'Compare com a frase certa: as palavras em vermelho e amarelo mostram onde mudou.');
  return out;
}
function subMsg(o, T, how, add){
  const {t, u} = o; const prev = T[o.ti - 1] || '';
  if (WD.be.includes(t) && WD.be.includes(u)) { add('be-form', `Aqui é **${t}**, não "${u}". Com I → **am**; com he/she/it → **is**; com you/we/they → **are**.${['was','were'].includes(t) ? ' No passado: I/he/she/it → **was**; you/we/they → **were**.' : ''}`); return; }
  if ((t === 'an' && u === 'a') || (t === 'a' && u === 'an')) { add('a-an', 'Antes de **som de vogal** use **an** (an engineer, an hour); antes de som de consoante, **a** (a pipe, a university).'); return; }
  if (PREP_HINT[t] && (PREP_HINT[u] || WD.prep.includes(u))) { add('prep-' + t, `Aqui é "**${t}**", não "${u}". ${PREP_HINT[t]}`); return; }
  if (u + 's' === t || u + 'es' === t) { add('s', /^(he|she|it)$/.test(prev) || /s$/.test(t) && !WD.subj.includes(prev) ? `"${t}" leva **-s**. No presente, com **he/she/it** (ou um nome no singular, como "the pump"), o verbo ganha -s: "it work**s**", "she need**s**". Se for substantivo, é o plural.` : `"${t}" leva **-s** no fim (plural).`); return; }
  if (t + 's' === u || t + 'es' === u) { add('s-extra', `Sem -s aqui: "${t}". O -s no verbo só vai com he/she/it; com I/you/we/they, não ("I work", "we need").`); return; }
  if (/ed$/.test(t) && [t.slice(0, -2), t.slice(0, -1), t.replace(/ied$/, 'y')].includes(u)) { add('ed', `Isso já aconteceu, então o verbo vai para o passado: "**${t}**" (com -ed). Na fala, o -ed quase não tem vogal: não diga "${t.slice(0, -2)}-i-di".`); return; }
  if (IRREG[t] && (IRREG[t] === u || u === IRREG[t] + 'ed' || u === IRREG[t] + 'd')) { add('irr-' + t, `O passado de "${IRREG[t]}" é "**${t}**" (verbo irregular, não leva -ed). Vale decorar: ${IRREG[t]} → ${t}.`); return; }
  if (['make','made','makes'].includes(t) && ['do','did','does'].includes(u) || ['do','did','does'].includes(t) && ['make','made','makes'].includes(u)) { add('make-do', '"Make" é fabricar, criar, produzir (make a plan, make a decision); "do" é fazer tarefa ou atividade (do the work, do a test).'); return; }
  if (['say','said','says'].includes(t) && ['tell','told','tells'].includes(u) || ['tell','told','tells'].includes(t) && ['say','said','says'].includes(u)) { add('say-tell', '"Tell" pede a pessoa logo depois (tell **me**, tell **the client**); "say" não (say hello, say that…).'); return; }
  if (HOMO.some(g => g.includes(t) && g.includes(u))) { add('homo-' + t, `"${u}" e "${t}" têm o **mesmo som**. Pelo sentido, aqui é "**${t}**".`); return; }
  const pr = soundPair(t, u);
  if (pr) { add('snd-' + pr.id, `${how === 'mic' ? `"${t}" saiu como "${u}"` : `Você escreveu "${u}" no lugar de "${t}"`}. ${pr.tip}`); return; }
  if (how === 'mic' && sim(t, u) >= .45) { add('pron-' + t, `A palavra "**${t}**" saiu como "${u}". Ouça na lenta e repita só ela, devagar, três vezes.${/[bcdfgkpt]$/.test(t) ? ` Termine no som de consoante: "${t}", sem pôr "i" no final.` : ''}`); return; }
  if (sim(t, u) >= .6) { add('spell-' + t, `Quase: "${u}" → "**${t}**" (atenção à escrita).`); return; }
  add('word-' + t, `Você usou "${u}" onde vai "**${t}**".`);
}
function delMsg(t, T, add, isQ){
  if (WD.be.includes(t)) return add('be', `Faltou o verbo **be** ("${t}"). Em português às vezes ele some ("eu, engenheiro"), mas em inglês é obrigatório: "I **am** an engineer", "The pipe **is** ready".`);
  if (t === 'it' || t === 'there') return add('subj-' + t, `Faltou "**${t}**". Em inglês a frase precisa de sujeito mesmo quando o português não tem: "**It** is raining" (está chovendo), "**There** is a problem" (tem um problema).`);
  if (WD.subj.includes(t)) return add('subj', `Faltou o sujeito "**${t}**". Em inglês o sujeito é obrigatório: "**I** work", nunca só "work".`);
  if (['do','does','did'].includes(t)) return add('aux', isQ ? `Faltou o auxiliar "**${t}**". Pergunta com verbo comum precisa dele antes do sujeito: "Where **do** you work?", "**Did** you finish?".` : `Faltou o auxiliar "**${t}**". A negativa com verbo comum usa do/does/did + not: "I **don't** know", "It **doesn't** work".`);
  if (t === 'not') return add('neg', 'Faltou o "**not**" (não). Sem ele, a frase fica afirmativa.');
  if (t === 'a' || t === 'an') return add('art-a', `Faltou o artigo "**${t}**". Profissão e coisa contável no singular pedem a/an: "I'm **an** engineer", "We need **a** pump".`);
  if (t === 'the') return add('art-the', 'Faltou "**the**" (o, a, os, as). Use quando a coisa é específica, já conhecida: "**the** report", "**the** meeting".');
  if (t === 'to') return add('to', 'Faltou "**to**". Depois de want, need, have, like e go, o verbo vem com to: "I need **to** check", "I want **to** learn"; e "go **to** the site".');
  if (PREP_HINT[t]) return add('prep-' + t, `Faltou a preposição "**${t}**". ${PREP_HINT[t]}`);
  if (t === 'will') return add('will', 'Faltou "**will**", que marca o futuro: "I **will** call you".');
  if (['can','could','would','should'].includes(t)) return add('modal', `Faltou "**${t}**" antes do verbo.`);
  if (t === 'old' && T.includes('years')) return add('age', 'Idade em inglês: "I\'m 45 years **old**", com o verbo be e "old" no fim.');
  add('miss-' + t, `Faltou a palavra "**${t}**".`);
}
function insMsg(u, next, add){
  const nt = next && next.t;
  if (WD.be.includes(u)) return add('be-extra', `Sobrou "${u}". ${nt && /^(agree|like|need|want|work|live|know|think|have|go|start|finish)$/.test(nt) ? `"${nt}" já é verbo: não use am/is/are junto ("I ${nt}").` : 'Aqui não precisa do verbo be.'}`);
  if (u === 'the') return add('the-extra', 'Aqui não vai "the". Falando de algo em geral (life, people, water, work), o inglês não usa artigo: "Water is important".');
  if (u === 'to') return add('to-extra', 'Sobrou "to". Depois de can, could, should, must e will, o verbo vem sem to: "I can help", "We should check".');
  if (['do','does','did'].includes(u)) return add('aux-extra', `Sobrou "${u}". Com o verbo be a pergunta não usa do: "Are you ready?", não "Do you are ready?".`);
  if (u === 'of' || u === 'for') return add('prep-extra-' + u, `Sobrou "${u}" (tradução literal do português). Compare com a frase certa.`);
  add('extra-' + u, `Sobrou a palavra "${u}", que não vai nessa frase.`);
}
function orderMsg(T, U, isQ){
  if (isQ && WD.wh.includes(T[0])) {
    const vi = T.findIndex((w, k) => k > 0 && (WD.be.includes(w) || ['do','does','did','can','will'].includes(w)));
    if (vi > 0 && U.indexOf(T[vi]) > U.indexOf(T[vi + 1])) return `Em pergunta, a ordem é: palavra de pergunta + **${T[vi]}** + sujeito. Fica "${T.slice(0, vi + 2).join(' ')}…", como em "Where **are you** from?" e "What **do you** do?".`;
  }
  if (isQ && (WD.be.includes(T[0]) || ['do','does','did','can','will','could'].includes(T[0])) && U[0] !== T[0]) return `Pergunta de sim/não começa com o verbo: "**${T[0]}** ${T[1]}…", como em "**Are** you ready?", "**Do** you work here?".`;
  for (let k = 0; k < T.length - 1; k++) {
    const a = T[k], b = T[k + 1];
    const ua = U.indexOf(a), ub = U.indexOf(b);
    if (ua > ub && ub >= 0) {
      if (WD.freq.includes(a) || WD.freq.includes(b)) return `Palavras como always, usually, often e never ficam **antes do verbo** ("I **usually** start at 7") e **depois** de am/is/are ("I'm **always** busy").`;
      if (WD.adj.includes(a)) return `Em inglês o adjetivo vem **antes** do substantivo: "**${a} ${b}**" (ao contrário do português).`;
      if (WD.subj.includes(a) && !isQ) return `Em frase afirmativa a ordem é **sujeito + verbo + complemento**: comece com "${a} ${b}…".`;
      break;
    }
  }
  const last = T[T.length - 1];
  if (WD.time.includes(last) && U[U.length - 1] !== last) return `Expressões de tempo (today, tomorrow, every day) costumam ficar **no fim** da frase em inglês.`;
  return `As palavras estão certas, mas a ordem não. Em inglês a ordem é fixa: **sujeito + verbo + complemento**. Fica: "${T.join(' ')}".`;
}

/* ============================================================
   Professora (IA) — toda chamada tem tempo máximo, troca de modelo,
   respeito ao limite grátis e registro no diagnóstico
   ============================================================ */
const getKey = () => LS.get('fluxo.apikey');
const setKey = k => LS.set('fluxo.apikey', k);
const getGModel = () => LS.get('fluxo.gmodel');
const setGModel = k => LS.set('fluxo.gmodel', k);
function keyKind(k = getKey()){
  k = String(k || '').trim();
  if (!k) return '';
  if (/^AIza[0-9A-Za-z_-]{20,}$/.test(k)) return 'google';
  if (/^sk-ant-(usr|oat|sid|ort|admin)/i.test(k)) return 'notapi';
  if (/^sk-ant-/.test(k)) return 'anthropic';
  if (k.length < 30) return 'short';
  return 'google';
}
async function blobToB64(b){ return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b); }); }
function looseJSON(t){
  t = String(t || '');
  try { return JSON.parse(t); } catch {}
  const f = t.match(/```(?:json)?\s*([\s\S]*?)```/); if (f) { try { return JSON.parse(f[1]); } catch {} }
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b+1)); } catch {} }
  throw {code:'invalid_json'};
}
function withTimeout(ms, outer){
  const ctl = new AbortController(); const st = {timedOut:false};
  const t = setTimeout(() => { st.timedOut = true; ctl.abort(); }, ms);
  const onAbort = () => ctl.abort();
  if (outer) { if (outer.aborted) ctl.abort(); else outer.addEventListener('abort', onAbort, {once:true}); }
  return {signal:ctl.signal, st, done(){ clearTimeout(t); if (outer) outer.removeEventListener('abort', onAbort); }};
}
const abortable = (p, signal) => !signal ? p : new Promise((res, rej) => {
  if (signal.aborted) return rej({code:'cancelled'});
  signal.addEventListener('abort', () => rej({code:'cancelled'}), {once:true});
  p.then(res, rej);
});
/* Fim do dia do plano grátis do Google: meia-noite do Pacífico (≈ 5h em Brasília) */
function nextPacificMidnight(){
  const now = new Date();
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone:'America/Los_Angeles', hourCycle:'h23', hour:'2-digit', minute:'2-digit', second:'2-digit'}).formatToParts(now).map(x => [x.type, x.value]));
    const left = ((24 - (+p.hour % 24)) * 3600 - (+p.minute) * 60 - (+p.second)) * 1000;
    return now.getTime() + left + 60000;
  } catch { return now.getTime() + 6 * 3600000; }
}

/* Google Gemini (plano gratuito). Flash-Lite primeiro: ~500 pedidos/dia; o Flash comum tem só ~20/dia. */
const GEM = {
  chain:{quick:['gemini-3.5-flash-lite','gemini-3.1-flash-lite'], default:['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-3.8-flash']},
  cool: LS.json('fluxo.gcool', {}),
  lastAt:{}, noThink:{}, lock:Promise.resolve(),
  gap: m => /lite/.test(m) ? 4300 : 12500,
  setCool(m, until){ this.cool[m] = until; LS.setJSON('fluxo.gcool', this.cool); },
  cooling(m){ return (this.cool[m] || 0) > Date.now(); },
  models(tier){
    let c = (this.chain[tier] || this.chain.default).slice();
    const custom = getGModel(); if (custom) c = [custom, ...c.filter(m => m !== custom)];
    return c;
  },
  soonest(tier){ return Math.min(...this.models(tier).map(m => this.cool[m] || 0)); }
};
function geminiCall(prompt, opts){
  const run = () => geminiRun(prompt, opts);
  const p = GEM.lock.then(run, run);
  GEM.lock = p.catch(() => {});
  return p;
}
async function geminiRun(prompt, {tier='quick', images, signal, maxTokens}){
  const parts = [];
  for (const img of (images||[])) parts.push({inline_data:{mime_type: img.type || 'image/jpeg', data: await blobToB64(img)}});
  parts.push({text: prompt + '\n\nResponda somente com o objeto JSON.'});
  const models = GEM.models(tier).filter(m => !GEM.cooling(m));
  if (!models.length) throw {code:'quota', until: GEM.soonest(tier)};
  let last = {code:'upstream_error'};
  for (const model of models) {
    const wait = (GEM.lastAt[model] || 0) + GEM.gap(model) - Date.now();
    if (wait > 0) await abortable(sleep(wait), signal);
    for (let attempt = 0; attempt < 2; attempt++) {
      const gc = {responseMimeType:'application/json', maxOutputTokens: maxTokens || (tier === 'quick' ? 2048 : 6144), temperature:.6};
      if (!GEM.noThink[model]) gc.thinkingConfig = {thinkingLevel: tier === 'quick' ? 'minimal' : 'low'};
      GEM.lastAt[model] = Date.now();
      let r;
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {method:'POST', signal,
          headers:{'content-type':'application/json','x-goog-api-key':getKey()},
          body: JSON.stringify({contents:[{role:'user', parts}], generationConfig:gc})});
      } catch (e) { throw {code: e && e.name === 'AbortError' ? 'cancelled' : (navigator.onLine === false ? 'offline' : 'network'), model}; }
      if (!r.ok) {
        let msg = '', status = '', retry = 0;
        try {
          const j = await r.json(); msg = (j.error && j.error.message) || ''; status = (j.error && j.error.status) || '';
          const ri = ((j.error && j.error.details) || []).find(d => d.retryDelay); if (ri) retry = parseFloat(ri.retryDelay) || 0;
        } catch {}
        const m = msg.toLowerCase();
        if (r.status === 400 && /thinking/.test(m) && !GEM.noThink[model]) { GEM.noThink[model] = true; continue; }
        if (r.status === 400 && /api key|api_key/.test(m)) throw {code:'bad_key', model};
        if (/location|region|country/.test(m)) throw {code:'region', model};
        if (r.status === 401 || r.status === 403) throw {code:'bad_key', model};
        if (r.status === 429 || status === 'RESOURCE_EXHAUSTED') {
          const daily = /per ?day|daily|perday/.test(m);
          GEM.setCool(model, daily ? nextPacificMidnight() : Date.now() + Math.max(20, Math.min(retry || 60, 300)) * 1000);
          last = {code:'quota', model, until: GEM.soonest(tier)}; break;
        }
        if (r.status === 404 || /not found|not supported|is not available/.test(m)) { GEM.setCool(model, Date.now() + 24 * 3600000); last = {code:'upstream_error', model}; break; }
        if (r.status === 503 || r.status === 500 || r.status === 502) { last = {code:'overloaded', model}; break; }
        throw {code:'upstream_error', model, msg:msg.slice(0, 120)};
      }
      const d = await r.json();
      const c = (d.candidates || [])[0];
      if (!c) { if (d.promptFeedback && d.promptFeedback.blockReason) throw {code:'refused', model}; last = {code:'empty_completion', model}; break; }
      const text = ((c.content && c.content.parts) || []).filter(x => x.text && !x.thought).map(x => x.text).join('');
      if (!text) { if (/SAFETY|PROHIBITED|BLOCK/.test(c.finishReason || '')) throw {code:'refused', model}; last = {code:'empty_completion', model}; break; }
      AI.lastModel = model;
      try { return looseJSON(text); } catch (e) { last = {code: c.finishReason === 'MAX_TOKENS' ? 'too_long' : 'invalid_json', model}; break; }
    }
  }
  if (last.code === 'quota') last.until = GEM.soonest(tier);
  throw last;
}
async function anthropicCall(prompt, {tier='quick', images, signal, maxTokens}){
  const content = [];
  for (const img of (images||[])) content.push({type:'image', source:{type:'base64', media_type:img.type || 'image/jpeg', data: await blobToB64(img)}});
  content.push({type:'text', text: prompt + '\n\nResponda somente com o objeto JSON.'});
  const model = tier === 'quick' ? 'claude-haiku-5-5' : 'claude-sonnet-5-5';
  let r;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {method:'POST', signal,
      headers:{'content-type':'application/json','x-api-key':getKey(),'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      body: JSON.stringify({model, max_tokens: maxTokens || (tier === 'quick' ? 1500 : 6000), messages:[{role:'user', content}]})});
  } catch (e) { throw {code: e && e.name === 'AbortError' ? 'cancelled' : (navigator.onLine === false ? 'offline' : 'network'), model}; }
  if (!r.ok) {
    let msg = ''; try { msg = ((await r.json()).error || {}).message || ''; } catch {}
    const m = msg.toLowerCase();
    if (/credit|balance|billing/.test(m)) throw {code:'no_credit', model};
    if (/workspace/.test(m)) throw {code:'workspace', model};
    throw {code: r.status === 429 ? 'rate_limited' : r.status === 401 || r.status === 403 ? 'bad_key' : r.status === 529 || r.status === 503 ? 'overloaded' : 'upstream_error', model};
  }
  const d = await r.json();
  AI.lastModel = model;
  return looseJSON((d.content||[]).filter(b => b.type === 'text').map(b => b.text).join(''));
}

/* IA no próprio computador (opcional): Gemini Nano do Chrome ou Ollama */
const Nano = {
  s:null,
  opts(){ return {expectedInputs:[{type:'text', languages:['en']}], expectedOutputs:[{type:'text', languages:['en']}]}; },
  get exists(){ return typeof self.LanguageModel !== 'undefined'; },
  async availability(){ if (!this.exists) return 'unsupported'; try { return await self.LanguageModel.availability(this.opts()); } catch { return 'unavailable'; } },
  async ready(onProgress){
    if (this.s) return this.s;
    this.s = await self.LanguageModel.create({...this.opts(), monitor(m){ m.addEventListener('downloadprogress', e => onProgress && onProgress(e.loaded)); }});
    return this.s;
  },
  async call(prompt, {signal, images}){
    if (images && images.length) throw {code:'images_local'};
    if (!this.exists) throw {code:'local_off'};
    let s;
    try {
      const base = await this.ready(); s = await base.clone();
      const t = await s.prompt(prompt + '\n\nResponda somente com o objeto JSON.', {signal});
      AI.lastModel = 'gemini-nano';
      return looseJSON(t);
    } catch (e) {
      if (e && e.code) throw e;
      throw {code: e && e.name === 'AbortError' ? 'cancelled' : 'local_off', msg:String((e && e.message) || '').slice(0, 120)};
    } finally { try { s && s.destroy(); } catch {} }
  }
};
const Olla = {
  get url(){ return LS.get('fluxo.ollama', 'http://localhost:11434').replace(/\/+$/, ''); },
  get model(){ return LS.get('fluxo.ollamaModel'); },
  async tags(ms=3500){
    const tm = withTimeout(ms);
    try { const r = await fetch(this.url + '/api/tags', {signal:tm.signal}); if (!r.ok) return null; const d = await r.json(); return (d.models || []).map(m => m.name); }
    catch { return null; } finally { tm.done(); }
  },
  async call(prompt, {signal, images}){
    let model = this.model;
    if (!model) { const t = await this.tags(); model = t && t[0]; if (!model) throw {code:'local_off'}; LS.set('fluxo.ollamaModel', model); }
    const msg = {role:'user', content: prompt + '\n\nResponda somente com o objeto JSON.'};
    if (images && images.length) msg.images = await Promise.all(images.map(blobToB64));
    let r;
    try {
      r = await fetch(this.url + '/api/chat', {method:'POST', signal, headers:{'content-type':'application/json'},
        body: JSON.stringify({model, stream:false, format:'json', messages:[msg], options:{temperature:.5, num_ctx:8192}})});
    } catch (e) { throw {code: e && e.name === 'AbortError' ? 'cancelled' : 'local_off', model}; }
    if (!r.ok) throw {code: r.status === 404 ? 'local_model' : 'local_off', model};
    const d = await r.json();
    AI.lastModel = model;
    return looseJSON((d.message && d.message.content) || '');
  }
};

const ENG_NAME = {claude:'Claude', google:'Google Gemini', anthropic:'Anthropic', chrome:'IA do Chrome', ollama:'Ollama (PC)'};
const TIMEOUT = {
  claude:{quick:45000, default:90000}, google:{quick:30000, default:75000}, anthropic:{quick:30000, default:75000},
  chrome:{quick:60000, default:120000}, ollama:{quick:90000, default:180000}
};
const AI = {
  sample:null, ready:false, lastModel:'', st:{s:'idle', code:''},
  async init(){
    if (window.claude && window.claude.use) { try { this.sample = await raceMs(window.claude.use('sample'), 8000); } catch {} }
    this.ready = true; this.paint();
  },
  primary(){
    if (this.sample) return 'claude';
    const k = keyKind();
    if (k === 'google' || k === 'anthropic') return k;
    return '';
  },
  order(){
    const o = []; const p = this.primary(); if (p) o.push(p);
    if (S.profile.local === 'chrome' || S.profile.local === 'ollama') o.push(S.profile.local);
    return o;
  },
  get on(){ return this.order().length > 0; },
  keyIssue(){ const k = keyKind(); return k === 'notapi' ? 'notapi' : k === 'short' ? 'bad_key' : ''; },
  async json(prompt, opts={}){
    const tier = opts.tier || 'quick';
    const order = this.order();
    if (!order.length) throw {code: this.keyIssue() || 'no_engine'};
    let last = {code:'no_engine'};
    for (const eng of order) {
      if (opts.signal && opts.signal.aborted) throw {code:'cancelled'};
      const ms = opts.timeout || (TIMEOUT[eng] || {})[tier] || 60000;
      const tm = withTimeout(ms, opts.signal);
      const t0 = Date.now();
      if (eng === 'google' && GEM.models(tier).every(m => GEM.cooling(m))) { last = {code:'quota', until:GEM.soonest(tier)}; Diag.add({eng, ok:false, code:'quota', ms:0, tier}); continue; }
      this.setSt('busy');
      try {
        const o = {...opts, tier, signal:tm.signal};
        let out;
        if (eng === 'claude') {
          const so = {cache:false, modelTier: tier === 'quick' ? 'quick' : 'default', signal:tm.signal};
          if (opts.images && opts.images.length) so.images = opts.images;
          out = await abortable(this.sample.json(prompt, so), tm.signal);
          this.lastModel = 'claude';
        }
        else if (eng === 'google') out = await geminiCall(prompt, o);
        else if (eng === 'anthropic') out = await anthropicCall(prompt, o);
        else if (eng === 'chrome') out = await Nano.call(prompt, o);
        else if (eng === 'ollama') out = await Olla.call(prompt, o);
        tm.done();
        if (!out || typeof out !== 'object') throw {code:'invalid_json'};
        Diag.add({eng, ok:true, ms:Date.now() - t0, model:this.lastModel, tier});
        const u = S.stats.usage[today()] || (S.stats.usage[today()] = {calls:0}); u.calls++; u[eng] = (u[eng]||0) + 1; saveSoon();
        this.setSt('ok', '', eng);
        return out;
      } catch (e0) {
        tm.done();
        let e = e0 && e0.code ? e0 : {code:'network', msg:String((e0 && e0.message) || e0 || '').slice(0, 120)};
        if (e.code === 'cancelled' && tm.st.timedOut) e = {...e, code:'timeout'};
        Diag.add({eng, ok:false, code:e.code, ms:Date.now() - t0, model:e.model || '', tier, msg:e.msg || ''});
        if (e.code === 'cancelled') { this.setSt('idle'); throw e; }
        last = e;
        if (['refused','prompt_too_large','image_rejected'].includes(e.code)) { this.setSt('ok'); throw e; }
        this.setSt(['bad_key','notapi','no_credit','workspace','region'].includes(e.code) ? 'bad' : 'wait', e.code, eng);
      }
    }
    throw last;
  },
  setSt(s, code='', eng=''){ this.st = {s, code, eng, at:Date.now()}; this.paint(); },
  label(){
    const p = this.primary(), iss = this.keyIssue();
    if (!this.ready) return {s:'wait', t:'Conectando'};
    if (!p && !S.profile.local) return iss ? {s:'bad', t:'Chave inválida'} : {s:'', t:'Sem IA'};
    if (this.st.s === 'busy') return {s:'wait', t:'Pensando…'};
    if (this.st.code === 'quota') return {s:'wait', t:'IA volta ' + fmtTime(GEM.soonest('quick'))};
    if (this.st.s === 'bad') return {s:'bad', t:'IA com erro'};
    if (this.st.s === 'wait') return {s:'wait', t:'IA instável'};
    const name = p === 'claude' ? 'Claude' : p === 'google' ? 'Google' : p === 'anthropic' ? 'Anthropic' : (S.profile.local === 'chrome' ? 'IA do Chrome' : 'Ollama');
    return {s: this.st.s === 'ok' ? 'ok' : '', t:name};
  },
  paint(){ try { paintEngine(); } catch {} }
};
function raceMs(p, ms){ return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({code:'timeout'}), ms))]); }

const ERRMSG = {
  not_granted:'Você não liberou a professora nesta página. Toque em Liberar e permita o uso do Claude.',
  sampling_disabled:'O Claude não está disponível nesta conta.',
  rate_limited:'Muitas chamadas seguidas. Espere um minuto e tente de novo.',
  session_expired:'Sua sessão do Claude expirou. Entre de novo e tente outra vez.',
  refused:'A professora não respondeu a esse pedido. Escreva de outro jeito e tente de novo.',
  invalid_json:'A resposta veio incompleta. Toque em Tentar de novo.',
  too_long:'A resposta ficou grande demais e veio cortada. Tente de novo ou peça algo menor.',
  empty_completion:'A resposta veio vazia. Toque em Tentar de novo.',
  prompt_too_large:'O texto ficou grande demais. Envie um trecho menor.',
  image_rejected:'Não consegui usar essa foto. Tire outra, mais perto e com boa luz.',
  images_unavailable:'Esta visualização não envia fotos.',
  images_local:'A IA do Chrome não lê fotos. Para foto, use a chave do Google.',
  no_engine:'Esta parte precisa da IA. O treino do dia funciona sem ela. Para ligar, cole uma chave grátis do Google em Ajustes.',
  notapi:'A chave salva neste aparelho não é uma chave de API (começa com sk-ant-usr, que é um código de login do Claude). Remova e cole uma chave do Google (começa com AIza) em Ajustes.',
  bad_key:'A chave foi recusada. Confira se copiou a chave inteira, ou crie outra e cole em Ajustes.',
  quota:'O limite grátis do Google acabou por agora. O treino do dia continua funcionando sem IA.',
  timeout:'A IA demorou demais e eu cancelei para o app não travar. Tente de novo; se repetir, siga o treino sem IA.',
  region:'O Google não liberou a API gratuita para esta conta ou região.',
  network:'Não consegui falar com o servidor da IA. Confira a internet e tente de novo.',
  no_credit:'A conta da API da Anthropic está sem créditos.',
  workspace:'A chave da Anthropic não está ligada a um workspace. Crie a chave no Default Workspace.',
  overloaded:'Servidor da IA ocupado agora. Tente de novo em instantes.',
  offline:'Sem internet no momento. O treino do dia funciona sem internet.',
  local_off:'Não encontrei a IA do computador. Abra o Ollama (ou confira a IA do Chrome) e tente de novo.',
  local_model:'O modelo escolhido não está instalado no Ollama.',
  upstream_error:'A IA respondeu com erro. Tente de novo em instantes.',
  cancelled:'Cancelado.'
};
function errMsg(e){
  const c = e && e.code;
  if (c === 'quota' && e.until && e.until > Date.now()) return `O limite grátis do Google acabou por agora. Volta por volta das ${fmtTime(e.until)}. O treino do dia continua funcionando sem IA.`;
  return ERRMSG[c] || 'A conexão falhou. Toque em Tentar de novo.';
}
function errBox(e, retry){
  const id = 'r' + Math.random().toString(36).slice(2, 8);
  setTimeout(() => {
    const b = document.getElementById(id); if (!b) return;
    const rt = b.querySelector('[data-retry]'); if (rt && retry) rt.onclick = () => { rt.disabled = true; retry(); };
    const pm = b.querySelector('[data-perm]'); if (pm) pm.onclick = async () => { try { const p = await window.claude.use('permissions'); await p.manage(); } catch { toast('Abra o menu Permissões do artefato'); } };
  });
  const c = e && e.code;
  const cfg = ['no_engine','bad_key','notapi','workspace','no_credit','region','local_off','local_model'].includes(c);
  return `<div class="errbox stack" id="${id}"><p>${esc(errMsg(e))}</p><div class="row">${retry && !['no_engine','notapi'].includes(c) ? `<button class="btn sm" data-retry>${ico('refresh')}Tentar de novo</button>` : ''}${c === 'not_granted' ? `<button class="btn sm" data-perm>Liberar</button>` : ''}${cfg ? `<button class="btn sm" data-go="settings">Abrir Ajustes</button>` : ''}</div></div>`;
}

/* ============================================================
   Regras da professora (do relatório da assistente do Jorge)
   + métodos com evidência: pista antes da resposta, blocos prontos
   ============================================================ */
const BASE = `Você é a professora particular de inglês do Jorge Tonon, engenheiro civil brasileiro (saneamento, obras, contratos e orçamentos), adulto, iniciante. Ele estuda pelo American English File 1 em aulas aos sábados e pratica com você durante a semana.
Regras:
- Explicações em português do Brasil: simples, diretas, adultas, sem infantilizar e sem jargão gramatical sem explicar.
- Corrija com respeito e objetividade. Não elogie resposta errada e não esconda erro importante.
- Inglês natural e atual, sem tradução literal. Frases curtas, nível iniciante (A1–A2).
- Leitura aproximada em português do Brasil para todo inglês que você escrever: sílabas separadas por hífen nas palavras com mais de uma sílaba e a sílaba forte em MAIÚSCULAS entre ** **. Exemplos: "I am from Bra**zil**." → "ai ém frâm brâ-**ZÍL**." ; "My **name** is **Jor**ge." → "mai **NÊIM** iz **JÓR**-ji.". Nomes brasileiros mantêm a pronúncia brasileira.
- No texto em inglês, marque com ** ** só a sílaba forte das palavras mais importantes.
- Prefira exemplos de engenharia civil, saneamento (água, esgoto, ETA, ETE, redes), obras, reuniões, viagens de trabalho, conferências e entrevistas.
- Atenção aos erros típicos de brasileiros: esquecer o sujeito ("Is raining"), esquecer o verbo be ("I engineer"), "I have 45 years", "make" × "do", vogal extra no fim ("I liked-i"), th, r inicial, -ed.
- Se não tiver certeza de algo, diga. Não invente fatos sobre o Jorge.`;
const PTMODE = {
  apoio:'Ajuda em português: dicas em português; tradução de tudo.',
  imersao:'Imersão: na reply fale só inglês simples; o português aparece apenas nos campos de tradução (pt).'
};
function learnerCtx(){
  const L = lessonById(S.profile.lessonId);
  const u = coreById(S.learn.unit);
  const errs = S.errors.slice().sort((a, b) => b.n - a.n).slice(0, 3).map(e => `"${plain(e.wrong)}" → "${plain(e.right)}"`).join('; ');
  return `Lição atual no livro: ${L.id} "${L.t}" (gramática: ${L.g}; vocabulário: ${L.v}). Unidade de frases do app: ${u.title}. Use principalmente estruturas até esse nível.${errs ? ` Erros que o Jorge repete: ${errs}. Crie chances de ele usar essas formas.` : ''}`;
}
const PHRASE_SHAPE = '{"en":"frase em inglês com ** ** na sílaba forte","reading":"leitura aproximada","pt":"tradução"}';
const P = {
  talk({sit, topic, turns, done, userText, retryOf}){
    const hist = turns.filter(t => t.role !== 'err').slice(-12).map(t => t.role === 'me' ? `Jorge: ${t.text}` : `Professora: ${plain((t.data && t.data.reply) || '')}`).join('\n');
    const scene = sit
      ? `SIMULAÇÃO: ${sit.setting} Você faz o papel de ${sit.role}, falando inglês natural de nível iniciante. Fique no papel na reply; correções só no campo correction. Missões do Jorge (ids): ${sit.m.map(([id, t]) => `${id} = ${t}`).join('; ')}. Já cumpridas: ${[...done].join(', ') || 'nenhuma'}. Quando todas estiverem cumpridas, encerre a cena com gentileza.`
      : `CONVERSA LIVRE sobre: ${topic || 'a vida e o trabalho do Jorge'}. Uma pergunta por vez.`;
    const turn = userText == null
      ? 'Comece agora: cumprimente o Jorge (na simulação, já no papel) e faça a primeira pergunta, bem simples. correction = null.'
      : `${retryOf ? `ATENÇÃO: na fala anterior ele errou ("${retryOf}") e recebeu uma pista; esta é a NOVA TENTATIVA. Se acertou, correction = null, comemore em poucas palavras e siga a conversa. Se ainda errou, mande correction com hint = "" (mostre a forma certa) e siga a conversa.\n` : `Se houver correction: a reply NÃO avança o assunto; em inglês bem simples, peça para ele tentar de novo (ex.: "Almost! Try again, please."). Assim ele mesmo corrige com a pista.\n`}Última fala do Jorge: """${userText}"""\nSe ele escreveu em português, coloque em correction a versão em inglês (wrong = o que ele escreveu, hint = "Tente dizer isso em inglês.").`;
    return `[[TIPO:CHAT]]
${BASE}
Jeito da professora: ${MODES[S.profile.mode].rule}
${PTMODE[S.profile.pt] || PTMODE.apoio}
${learnerCtx()}
${scene}
${hist ? 'Conversa até aqui:\n' + hist : ''}
${turn}
Responda SOMENTE com um objeto JSON:
{"correction": null ou {"wrong":"o que ele disse","hint":"pista curta em português que faz ele mesmo achar o erro, SEM dar a resposta (ex.: 'Falta o verbo be.', 'Isso foi ontem: e o verbo?')","right":"forma natural em inglês com ** **","reading":"leitura aproximada","pt":"tradução","why":"motivo em uma frase (pt)"},
 "reply":"sua fala em inglês: 1 a 2 frases curtas, terminando com UMA pergunta, com ** **",
 "reading":"leitura aproximada da reply",
 "pt":"tradução da reply",
 "tip":"dica curta em português ou string vazia",
 "missions_done":[ids das missões cumpridas nesta fala]}
Use correction = null quando ele acertar ou quando o erro for mínimo (pontuação e maiúsculas não contam).`;
  },
  check(text, task){
    return `[[TIPO:CHECK]]
${BASE}
Jeito da professora: ${MODES[S.profile.mode].rule}
${learnerCtx()}
Tarefa: ${task}
O Jorge escreveu: """${text}"""
Responda SOMENTE com JSON:
{"ok":true ou false (true se estiver correto e natural, mesmo que diferente do modelo),
 "right":"versão correta e natural em inglês com ** ** (igual à dele se já estiver certa)","reading":"leitura aproximada","pt":"tradução",
 "why":"o que mudou e por quê, em português, curto (ou o que ele acertou)"}`;
  },
  ask(q){
    return `[[TIPO:COMO_SE_DIZ]]
${BASE}
O Jorge quer saber como dizer em inglês: """${q}"""
Dê a forma mais natural e simples (nível iniciante) e mais uma alternativa. Se for termo técnico de engenharia/saneamento, use o termo usado nos EUA.
Responda SOMENTE com JSON: {"main":${PHRASE_SHAPE},"alt":${PHRASE_SHAPE},"note":"observação curta em português ou string vazia"}`;
  },
  read(t){
    return `[[TIPO:LEITURA]]
${BASE}
Para a frase em inglês abaixo, devolva a frase com ** ** na sílaba forte, a leitura aproximada e a tradução. Se houver erro de inglês, corrija em "en" e explique em "note" (pt); senão note = "".
Frase: """${t}"""
Responda SOMENTE com JSON: {"en":"","reading":"","pt":"","note":""}`;
  },
  lesson(L){
    return `[[TIPO:AULA]]
${BASE}
Monte exercícios ORIGINAIS (não copie livros) para a lição ${L.id} "${L.t}" do American English File 1.
Alvo — gramática: ${L.g}; vocabulário: ${L.v}; pronúncia: ${L.p}.
Responda SOMENTE com JSON:
{"goal":"Ao final você consegue... (pt, 1 frase)",
 "explain":"explicação simples do ponto de gramática (pt, até 4 frases)",
 "examples":[3 itens ${PHRASE_SHAPE}],
 "chunks":[6 itens ${PHRASE_SHAPE} — blocos prontos úteis],
 "practice":[6 itens misturando:
   {"type":"choice","ask":"instrução (pt)","prompt":"frase em inglês com ___","options":["a","b","c"],"answer":0,"why":"(pt)"},
   {"type":"order","ask":"Monte a frase","answer":"frase correta em inglês (até 9 palavras)","pt":"tradução","why":"(pt)"},
   {"type":"translate","ask":"Traduza","pt":"frase em português","answer":"frase em inglês","accept":["outras respostas aceitas"],"why":"(pt)"}]}
Use 2 de cada tipo. Seja breve.`;
  },
  explain({target, pt, said, how, question}){
    const h = how === 'mic' ? 'FALOU (o texto é a transcrição automática do microfone, que pode trocar palavras de som parecido)' : how === 'order' ? 'montou com as palavras embaralhadas' : how === 'dict' ? 'escreveu o que ouviu num ditado' : 'escreveu';
    return `[[TIPO:EXPLICA]]
${BASE}
${question ? `Pergunta feita ao Jorge: "${plain(question)}". Uma resposta modelo: "${plain(target)}". A resposta dele pode ser diferente do modelo e mesmo assim estar certa.` : `Frase certa: "${plain(target)}"${pt ? ` (tradução: ${plain(pt)})` : ''}.`}
O Jorge ${h}: """${said}"""
Explique em português do Brasil, como professora paciente e direta, O QUE ele errou e POR QUÊ, com a regra em palavras simples e um exemplo curto. Não use termos técnicos sem explicar.${how === 'mic' ? ' Se o erro parecer de pronúncia (palavra de som parecido), diga qual som treinar e como posicionar a boca e a língua.' : ''}${how === 'dict' ? ' Se ele confundiu palavras de som parecido ou palavras pequenas faladas fracas (to, a, of, and), explique isso.' : ''}
Responda SOMENTE com JSON:
{"ok": true ou false (true se o que ele disse também está correto e natural${question ? ' como resposta à pergunta' : ''}),
 "erros":[até 3 itens {"trecho":"o que ele disse","certo":"como fica certo, com ** **","explica":"por quê, em 1 ou 2 frases simples em português"}],
 "dica":"um jeito curto de lembrar a regra (pt) ou string vazia",
 "exemplo":${PHRASE_SHAPE}}`;
  },
  photo(data){
    return `[[TIPO:FOTO]]
${BASE}
${learnerCtx()}
As imagens são fotos de uma atividade de inglês do Jorge. Leia todo o conteúdo visível; identifique o objetivo; apresente a resposta correta de cada item; traduza; explique em uma frase; mostre a leitura. Avise o que estiver ilegível; nunca invente texto que não esteja visível; se faltar dado pessoal, liste só o dado necessário.
Dados pessoais informados pelo Jorge: ${data || 'nenhum'}.
Responda SOMENTE com JSON:
{"legible":true ou false,"illegible":"partes ilegíveis (pt) ou string vazia","objective":"objetivo da atividade (pt)",
 "items":[{"n":"número ou letra","question":"enunciado transcrito","question_pt":"tradução","answer":"resposta em inglês com ** **","reading":"leitura aproximada","answer_pt":"tradução","why":"explicação curta (pt)"}],
 "need":["dado pessoal que falta"],"clean":"só as respostas numeradas, prontas para enviar"}`;
  },
  dialog(scene, A, B){
    return `[[TIPO:DIALOGO]]
${BASE}
${learnerCtx()}
Crie um diálogo ORIGINAL para duas pessoas, nível iniciante, falas curtas e naturais. Cenário: ${scene}. Personagens: ${A} e ${B}. Entre 8 e 10 falas.
Responda SOMENTE com JSON:
{"title":"título em inglês","setting":"cenário (pt)","lines":[{"who":"${A} ou ${B}","en":"fala com ** **","reading":"leitura aproximada","pt":"tradução"}],"tips":["dica curta de ensaio (pt)"]}`;
  }
};

/* ============================================================
   Sincronização com a sua conta (só quando aberto dentro do Claude)
   ============================================================ */
function compact(st){
  const c = JSON.parse(JSON.stringify(st));
  c.history = c.history.slice(0, 150); c.errors = c.errors.slice(0, 150);
  const keep = Object.keys(c.stats.days).sort().slice(-400); const d = {}; keep.forEach(k => d[k] = c.stats.days[k]); c.stats.days = d;
  const u = {}; Object.keys(c.stats.usage || {}).sort().slice(-60).forEach(k => u[k] = c.stats.usage[k]); c.stats.usage = u;
  return c;
}
const Sync = {
  ref:null, lref:null, timer:null, busy:false, dirty:false, on:false,
  async init(){
    if (!(window.claude && window.claude.use)) return;
    try {
      const [db, user] = await raceMs(Promise.all([window.claude.use('db'), window.claude.use('user')]), 10000);
      if (!db || !user) return;
      const uid = await user.id(); if (!uid) return;
      this.ref = db.doc('data/users/' + uid + '/v2');
      this.lref = this.ref.collection('lessons');
      const snap = await this.ref.get();
      let remote = snap.exists && snap.data().state ? JSON.parse(snap.data().state) : null;
      if (!remote && !S.updatedAt) {
        try { const old = await db.doc('data/users/' + uid + '/main').get(); if (old.exists && old.data().state) { remote = fromV1(JSON.parse(old.data().state)); remote.updatedAt = 1; } } catch {}
      }
      if (remote && (remote.updatedAt||0) > (S.updatedAt||0)) { S = merge(defaults(), remote); persistLocal(); applyTheme(); try { render(); } catch {} toast('Progresso sincronizado'); }
      else this.schedule();
      this.on = true;
    } catch { this.ref = null; }
  },
  schedule(){ if (!this.ref) return; this.dirty = true; clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 3000); },
  async flush(){
    if (!this.ref || this.busy || !this.dirty) return;
    this.busy = true; this.dirty = false;
    try { await raceMs(this.ref.set({state: JSON.stringify(compact(S)), updatedAt: S.updatedAt}), 15000); }
    catch (e) { if (e && e.code === 'invalid_argument') this.ref = null; }
    this.busy = false; if (this.dirty) this.schedule();
  },
  async getLesson(id){ if (!this.lref) return null; try { const s = await raceMs(this.lref.doc(id).get(), 8000); return s.exists ? JSON.parse(s.data().json) : null; } catch { return null; } },
  async putLesson(id, data){ if (!this.lref) return; try { await this.lref.doc(id).set({json: JSON.stringify(data), at: Date.now()}); } catch {} }
};
