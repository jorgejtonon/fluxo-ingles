
/* ============================================================
   Navegação
   ============================================================ */
const TABS = [
  {id:'home', label:'Hoje', icon:'home'},
  {id:'talk', label:'Falar', icon:'talk'},
  {id:'train', label:'Treinos', icon:'grid'},
  {id:'prog', label:'Progresso', icon:'chart'}
];
const TAB_OF = {home:'home', session:'home', welcome:'home', talk:'talk', situations:'talk', ask:'talk',
  train:'train', drill:'train', units:'train', unit:'train', walk:'train', tech:'train', trail:'train', lesson:'train', photo:'train', dialog:'train', cards:'train',
  prog:'prog', diag:'prog', settings:'prog'};
const ROOT = new Set(['home','talk','train','prog','welcome']);
let route = {v:'home', p:{}}; const stack = [];
const leaveFns = [];
const onLeave = fn => leaveFns.push(fn);
function runLeave(){ while (leaveFns.length) { try { leaveFns.pop()(); } catch {} } }
function go(v, p={}, opts={}){
  if (v === route.v && !opts.force && JSON.stringify(p) === JSON.stringify(route.p)) return;
  TTS.stop(); STT.stop();
  if (ROOT.has(v)) stack.length = 0; else if (!opts.replace) stack.push(route);
  route = {v, p}; render(); window.scrollTo(0, 0);
}
function back(){ const r = stack.pop(); TTS.stop(); STT.stop(); if (r) { route = r; render(); window.scrollTo(0, 0); } else go('home'); }
function paintTabs(){
  const cur = TAB_OF[route.v] || 'home';
  $('#tabs').innerHTML = TABS.map(t => `<button class="tab" data-tab="${t.id}" ${t.id === cur ? 'aria-current="page"' : ''}>${ico(t.icon)}<span>${t.label}</span></button>`).join('');
}
function paintEngine(){
  const e = $('#engine'); if (!e) return;
  const l = AI.label(); e.dataset.s = l.s; e.querySelector('span').textContent = l.t;
  e.title = 'Ver o diagnóstico da IA';
}
function render(){
  runLeave();
  const isRoot = ROOT.has(route.v);
  $('#backBtn').hidden = isRoot; $('#backBtn').innerHTML = ico('back');
  $('#brand').innerHTML = `${gotaSVG('b')}<span>Fluxo</span><small>inglês</small>`;
  $('#setBtn').innerHTML = ico('gear');
  document.body.classList.toggle('focus', route.v === 'session' || route.v === 'welcome');
  paintTabs(); paintEngine();
  const V = VIEWS[route.v] || VIEWS.home;
  $('#view').innerHTML = '';
  try { V(route.p || {}); }
  catch (e) { Diag.add({eng:'app', ok:false, code:'view', msg:(route.v + ': ' + (e && e.message || e)).slice(0, 140)}); $('#view').innerHTML = `<div class="errbox stack"><p>Esta tela deu erro. O registro foi para o Diagnóstico.</p><button class="btn sm" data-tab="home">Voltar ao início</button></div>`; }
}
const V$ = html => { const v = $('#view'); v.insertAdjacentHTML('beforeend', html); return v; };
const VIEWS = {};

/* ============================================================
   Peças reutilizadas
   ============================================================ */
const DICTATE_TIP = `<p class="dictate">${ico('keyboard')}<span>Para falar, toque no microfone do teclado do celular (no Gboard, com o idioma em inglês). O que o teclado entender vira a sua resposta.</span></p>`;
const progress = (i, n, res=[]) => `<div class="progress-line">${Array.from({length:n}, (_, k) => `<i class="${k < i ? (res[k] === false ? 'bad' : 'ok') : k === i ? 'cur' : ''}"></i>`).join('')}</div>`;
function answerRow(hint='Fale ou escreva em inglês'){
  return `<div class="answer-row">${STT.ok ? `<button class="mic" type="button" data-mic aria-label="Falar">${ico('mic')}</button>` : ''}<input type="text" data-ans placeholder="${esc(hint)}" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="send" type="button" data-ok aria-label="Conferir">${ico('check')}</button></div>${STT.ok ? '' : DICTATE_TIP}`;
}
function bindAnswer(root, onSubmit){
  const inp = root.querySelector('[data-ans]'), okb = root.querySelector('[data-ok]'), mic = root.querySelector('[data-mic]');
  let used = false, via = 'typed';
  inp.addEventListener('input', () => { via = 'typed'; });
  const submit = () => { const v = inp.value.trim(); if (!v || used) return; used = true; inp.disabled = true; okb.disabled = true; if (mic) mic.disabled = true; onSubmit(v, via); };
  okb.onclick = submit;
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } };
  if (mic) mic.onclick = async () => {
    if (STT.cur) { STT.stop(); return; }
    mic.classList.add('on'); TTS.stop();
    try { const t = await STT.listen(x => { inp.value = x; }); mic.classList.remove('on'); if (t) { inp.value = t; via = 'mic'; submit(); } else toast('Não ouvi nada. Toque no microfone e fale.'); }
    catch { mic.classList.remove('on'); if (STT.blocked) { mic.remove(); root.querySelector('.answer-row').insertAdjacentHTML('afterend', DICTATE_TIP); toast('Microfone bloqueado: use o microfone do teclado'); inp.focus(); } }
  };
  return {inp, reset(){ used = false; via = 'typed'; inp.disabled = false; okb.disabled = false; if (mic) mic.disabled = false; inp.value = ''; }};
}

/* Explicação do erro: na hora, em português. Primeiro a do próprio app (sem internet);
   em seguida, se a IA estiver ligada, a da professora (com a regra, uma dica e outro exemplo). */
const EXPL = new Map();
function explainBox(slot, o){
  const far = o.question && scoreSpeech(o.target, o.said).pct < 40;
  const local = far ? [{k:'qa', msg:'A sua resposta ficou diferente da resposta modelo, o que não quer dizer que esteja errada.' + (AI.on ? ' Veja abaixo o que a professora diz.' : ' Compare com o modelo e repita o modelo em voz alta.')}] : explainLocal(o.target, o.said, o.how);
  const mode = !AI.on ? 'off' : (o.ai || (S.profile.explain === 'ask' ? 'button' : 'auto'));
  slot.innerHTML = `<div class="explain stack"><p class="eyebrow">${o.question ? 'Comparando com a resposta modelo' : 'Onde errou e por quê'}</p>
    ${local.length ? `<ul class="olist small">${local.map(x => `<li>${md(x.msg)}</li>`).join('')}</ul>` : ''}
    <div data-ai>${mode === 'button' ? `<button class="btn sm" type="button" data-askai>${ico('talk')}Explicar melhor com a professora</button>` : ''}</div></div>`;
  const aiEl = slot.querySelector('[data-ai]');
  const run = async () => {
    const key = [o.target, o.said, o.how, o.question || ''].join('|');
    aiEl.innerHTML = `<div class="row small muted"><span class="spin" style="width:18px;height:18px;border-width:2px"></span>A professora está explicando…</div>`;
    try {
      let d = EXPL.get(key);
      if (!d) { d = await AI.json(P.explain(o), {tier:'quick'}); if (d && typeof d === 'object') EXPL.set(key, d); }
      if (!slot.isConnected) return;
      aiEl.innerHTML = teacherHTML(d || {});
      if (d && d.ok && o.onOk) o.onOk(d);
    } catch (e) {
      if (slot.isConnected) aiEl.innerHTML = `<p class="tiny muted">A professora não respondeu agora. ${esc(errMsg(e).split('.')[0])}. A explicação acima é do próprio app.</p>`;
    }
  };
  if (mode === 'auto') run();
  else if (mode === 'button') aiEl.querySelector('[data-askai]').onclick = run;
  return {local, why: local[0] ? local[0].msg : ''};
}
function teacherHTML(d){
  const errs = (Array.isArray(d.erros) ? d.erros : []).filter(e => e && (e.explica || e.certo)).slice(0, 3);
  return `<div class="tchr stack"><p class="eyebrow" style="color:var(--water)">Explicação da professora</p>
    ${d.ok ? `<p class="small"><b>A sua frase também está certa.</b>${errs.length ? ' Só um detalhe:' : ''}</p>` : ''}
    ${errs.map(e => `<div class="stack-s">${e.trecho || e.certo ? `<p class="small">${e.trecho ? `<span class="was">${esc(e.trecho)}</span> → ` : ''}<b>${md(e.certo || '')}</b></p>` : ''}${e.explica ? `<p class="small">${md(e.explica)}</p>` : ''}</div>`).join('')}
    ${!errs.length && !d.ok ? '<p class="small">Compare com a frase certa acima, palavra por palavra.</p>' : ''}
    ${d.dica ? `<p class="tip">${md(d.dica)}</p>` : ''}
    ${d.exemplo && d.exemplo.en ? `<p class="tiny muted">Outro exemplo com a mesma regra:</p>${ph(d.exemplo, {slow:false})}` : ''}</div>`;
}
/* Guarda o erro para o resumo da etapa (e, se for de gramática, na lista de erros que se repetem) */
function noteError(errs, item, said, how, why){
  if (errs.some(e => e.en === item.en)) return;
  errs.push({en:item.en, reading:item.reading || '', pt:item.pt || '', said, why});
  if (said && (how === 'typed' || how === 'order')) logError({wrong:said, right:item.en, reading:item.reading, pt:item.pt, why:plain(why)});
}
/* Repita comigo (shadowing): ouvir, falar e nota palavra por palavra */
function repeatBox(slot, target, onPass, pt=''){
  slot.innerHTML = `<div class="repeat"><p class="small"><b>Repita em voz alta</b> e confira a nota.</p>${answerRow('Fale ou digite a frase')}<div data-out></div></div>`;
  const out = slot.querySelector('[data-out]');
  const a = bindAnswer(slot, (v, via) => {
    const r = scoreSpeech(target, v); bump('said'); if (r.pct >= 80) bump('ok');
    out.innerHTML = `<div class="stack">${scoreHTML(r)}${r.pct >= 80 ? '<p class="small">Muito bem. Frase dentro do padrão.</p>' : `<div data-ex></div><button class="btn sm" type="button" data-again>${ico('refresh')}Ouvir a lenta e tentar de novo</button>`}</div>`;
    if (r.pct < 80) {
      explainBox(out.querySelector('[data-ex]'), {target, pt, said:v, how:via, ai:'button'});
      out.querySelector('[data-again]').onclick = () => { out.innerHTML = ''; a.reset(); TTS.speak(target, {slow:true}); };
    }
    if (r.pct >= 80 && onPass && !slot.dataset.passed) { slot.dataset.passed = '1'; onPass(); }
  });
}
/* Montar a frase com as palavras embaralhadas. Se errar: ordem certa, explicação e nova tentativa. */
function orderDrill(el, q, onDone, retry=false){
  const words = plain(q.answer).split(/\s+/); const picked = [];
  const pool = shuffle(words.map((w, k) => ({w, k})));
  el.insertAdjacentHTML('beforeend', `<div class="stack" data-od><p class="eyebrow">${retry ? 'Tente de novo, sem olhar' : 'Monte a frase em inglês'}</p>${q.pt ? `<p class="prompt-pt">${md(q.pt)}</p>` : ''}<div class="tiles" data-built></div><div class="tiles" data-pool style="border-style:solid"></div><button class="btn primary" data-chk>Conferir</button></div>`);
  const root = el.querySelector('[data-od]');
  const built = root.querySelector('[data-built]'), poolEl = root.querySelector('[data-pool]');
  const paint = () => {
    built.innerHTML = picked.map((p, n) => `<button data-b="${n}">${esc(p.w)}</button>`).join('');
    poolEl.innerHTML = pool.filter(p => !picked.includes(p)).map(p => `<button data-p="${p.k}">${esc(p.w)}</button>`).join('');
    $$('[data-b]', built).forEach(b => b.onclick = () => { picked.splice(+b.dataset.b, 1); paint(); });
    $$('[data-p]', poolEl).forEach(b => b.onclick = () => { picked.push(pool.find(p => p.k === +b.dataset.p)); paint(); });
  };
  paint();
  root.querySelector('[data-chk]').onclick = () => {
    if (!picked.length) return;
    root.querySelector('[data-chk]').remove();
    const said = picked.map(p => p.w).join(' ');
    const ok = normWords(said).join(' ') === normWords(q.answer).join(' ');
    $$('button', built).concat($$('button', poolEl)).forEach(b => b.disabled = true);
    TTS.speak(q.answer);
    if (ok) {
      root.insertAdjacentHTML('beforeend', `<div class="feedback good"><b>${retry ? 'Agora sim!' : 'Certo.'}</b>${ph({en:q.answer, reading:q.reading || '', pt:''}, {slow:false})}${q.why ? `<span>${md(q.why)}</span>` : ''}</div><button class="btn primary block" data-nx>Próxima</button>`);
      root.querySelector('[data-nx]').onclick = () => onDone(true, said, '');
      return;
    }
    root.insertAdjacentHTML('beforeend', `<div class="feedback bad"><b>Quase. A ordem certa é:</b>${ph({en:q.answer, reading:q.reading || '', pt:''}, {slow:false})}${q.why ? `<span>${md(q.why)}</span>` : ''}</div><div data-ex></div><div class="row"><button class="btn primary" data-re>${ico('refresh')}Tentar de novo</button><button class="btn" data-nx>Próxima</button></div>`);
    const ex = explainBox(root.querySelector('[data-ex]'), {target:q.answer, pt:q.pt, said, how:'order'});
    root.querySelector('[data-re]').onclick = () => { root.remove(); orderDrill(el, q, () => onDone(false, said, ex.why), true); };
    root.querySelector('[data-nx]').onclick = () => onDone(false, said, ex.why);
  };
}
/* Exercícios gerados pela IA (lição do livro): escolha, montar frase e tradução */
function runPractice(host, items, onFinish, finishLabel='Concluir'){
  let i = 0; const res = [];
  const draw = () => {
    if (i >= items.length) {
      const ok = res.filter(Boolean).length;
      host.innerHTML = `<section class="card stack"><p class="eyebrow">Resultado</p><p class="pct">${ok}/${items.length}</p><p class="muted">${ok === items.length ? 'Tudo certo.' : 'As que você errou viraram cartões de revisão.'}</p><button class="btn primary block" data-fin>${esc(finishLabel)}</button><button class="btn ghost" data-again>Refazer</button></section>`;
      host.querySelector('[data-fin]').onclick = onFinish; host.querySelector('[data-again]').onclick = () => { i = 0; res.length = 0; draw(); };
      save(); return;
    }
    const q = items[i];
    host.innerHTML = `${progress(i, items.length, res)}<section class="card stack" data-q></section>`;
    const el = host.querySelector('[data-q]');
    const fin = (ok, rightEn, rightPt) => {
      res[i] = ok; bump('said'); if (ok) bump('ok');
      if (!ok && rightEn) addCard({en:rightEn, reading:'', pt:rightPt||''}, 'exercício');
      el.insertAdjacentHTML('beforeend', `<div class="feedback ${ok ? 'good' : 'bad'}"><b>${ok ? 'Certo.' : 'Quase.'}</b>${!ok && rightEn ? `<span>Resposta: <b>${md(rightEn)}</b></span>` : ''}${q.why ? `<span>${md(q.why)}</span>` : ''}${rightEn ? sayBtns(rightEn, false) : ''}</div><button class="btn primary block" data-nx>Próxima</button>`);
      el.querySelector('[data-nx]').onclick = () => { i++; draw(); };
    };
    if (q.type === 'choice') {
      el.innerHTML = `<p class="eyebrow">${esc(q.ask || 'Escolha')}</p><h3>${md(q.prompt)}</h3><div class="opts">${(q.options||[]).map((o, k) => `<button data-o="${k}">${md(o)}</button>`).join('')}</div>`;
      $$('[data-o]', el).forEach(b => b.onclick = () => {
        const k = +b.dataset.o; const ans = +q.answer || 0;
        $$('[data-o]', el).forEach(x => { x.disabled = true; if (+x.dataset.o === ans) x.classList.add('right'); });
        if (k !== ans) b.classList.add('wrong');
        fin(k === ans, String(q.prompt || '').replace(/_{2,}/, plain((q.options || [])[ans] || '')), '');
      });
    } else if (q.type === 'order') {
      orderDrill(el, {answer:q.answer, pt:q.pt, why:q.why}, (ok, said, why) => { res[i] = ok; bump('said'); if (ok) bump('ok'); else logError({wrong:said, right:q.answer, pt:q.pt||'', why:plain(why || q.why || '')}); i++; draw(); });
    } else {
      el.innerHTML = `<p class="eyebrow">${esc(q.ask || 'Traduza')}</p><p class="prompt-pt">${md(q.pt)}</p><input type="text" data-t placeholder="Escreva em inglês" autocomplete="off" autocapitalize="sentences"><button class="btn primary" data-tc>Conferir</button>`;
      const goT = () => {
        const v = el.querySelector('[data-t]').value.trim(); if (!v) return;
        const best = Math.max(...[q.answer, ...(q.accept||[])].map(a => scoreSpeech(a, v).pct));
        el.querySelector('[data-tc]').remove(); el.querySelector('[data-t]').disabled = true;
        fin(best >= 90, q.answer, q.pt);
        if (best < 90) { el.insertAdjacentHTML('beforeend', '<div data-ex></div>'); const nx = el.querySelector('[data-nx]'); el.insertBefore(el.querySelector('[data-ex]'), nx); explainBox(el.querySelector('[data-ex]'), {target:q.answer, pt:q.pt, said:v, how:'typed', onOk: () => { res[i] = true; }}); }
      };
      el.querySelector('[data-tc]').onclick = goT; el.querySelector('[data-t]').onkeydown = e => { if (e.key === 'Enter') goT(); };
    }
  };
  draw();
}
function bindSeg(sel, fn){ $$(sel + ' button').forEach(b => b.onclick = () => { $$(sel + ' button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); fn(b.dataset.v); }); }
const seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
function modePicker(){
  return `<div class="modes" id="modes">${Object.entries(MODES).map(([k, m]) => `<button class="mode" data-mode="${k}" aria-pressed="${S.profile.mode === k}">${FLOW[k]}<span><b>${m.name}</b><span>${m.short}</span></span></button>`).join('')}</div>`;
}
function bindModePicker(){ $$('#modes .mode').forEach(b => b.onclick = () => { S.profile.mode = b.dataset.mode; save(); $$('#modes .mode').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }); }
function ivlTxt(c){ const d = IVL[Math.min(7, (c.box||0) + 1)]; return d === 1 ? '1 dia' : d + ' dias'; }
const noAIBanner = () => {
  const iss = AI.keyIssue();
  if (AI.on) return '';
  return `<div class="${iss ? 'errbox' : 'warnbox'} stack"><p>${esc(iss ? ERRMSG[iss] : ERRMSG.no_engine)}</p><div><button class="btn sm" data-go="settings">Abrir Ajustes</button></div></div>`;
};

/* ============================================================
   Treino guiado do dia
   Ordem pensada para adulto iniciante: recordar o que já viu,
   aprender poucas frases inteiras, treinar o ouvido, escrever o
   que ouve, usar numa conversa e terminar falando sem parar.
   ============================================================ */
const STEP_INFO = {
  review:{t:'Revisão ativa', s:'Lembrar antes de ver', icon:'cards', why:'Tentar lembrar antes de ver a resposta fixa mais do que reler. Cada frase volta em 1, 3, 7, 14 e 30 dias.'},
  new:{t:'Frases novas', s:'Ouvir, repetir e testar', icon:'plus', why:'Frases inteiras prontas deixam a fala mais rápida do que montar palavra por palavra.'},
  ear:{t:'Ouvido', s:'Sons que o brasileiro confunde', icon:'ear', why:'Distinguir pares como ship × sheep, com vozes diferentes, melhora o ouvido e depois a pronúncia.'},
  dict:{t:'Ditado', s:'Ouça e escreva', icon:'keyboard', why:'O ditado treina separar as palavras na fala corrida, a maior dificuldade de quem começa.'},
  qa:{t:'Pergunta e resposta', s:'Responda em voz alta', icon:'talk', why:'Responder em voz alta a perguntas comuns cria respostas automáticas.'},
  talk:{t:'Conversa', s:'Situação com missões', icon:'talk', why:'Usar o que aprendeu numa conversa. Quando errar, você recebe uma pista e tenta corrigir sozinho.'},
  fix:{t:'Treinar meus erros', s:'Corrigir o que errou', icon:'refresh', why:'Voltar ao erro logo depois de entender o porquê é o que transforma a correção em aprendizado.'},
  flu:{t:'Fluência 4/3/2', s:'O mesmo assunto, cada vez mais rápido', icon:'clock', why:'Repetir a mesma fala com menos tempo aumenta a velocidade e diminui as pausas.'}
};
const SIT_OF_UNIT = {u1:'aula', u2:'aula', u3:'obra', u4:'reuniao', u5:'imigracao', u6:'hotel', u7:'telefone', u8:'', u9:'', u10:'entrevista', u11:'conferencia', u12:'telefone'};
function planSession(mins){
  const M = mins <= 10 ? 10 : mins <= 20 ? 20 : 30;
  const due = dueCards().length;
  const nNew = due > 45 ? 2 : Math.min(S.profile.newPerDay || 6, M === 10 ? 3 : M === 20 ? 6 : 8);
  const st = [];
  if (due) st.push({k:'review', n: M === 10 ? 8 : M === 20 ? 15 : 25});
  st.push({k:'new', n:nNew});
  st.push({k:'ear', n: M === 10 ? 6 : M === 20 ? 8 : 10});
  if (M >= 20) st.push({k:'dict', n: M === 20 ? 4 : 6});
  if (M === 30) st.push({k:'qa', n:4});
  if (M >= 20) st.push(AI.on ? {k:'talk', n: M === 30 ? 6 : 4} : {k:'qa', n:3});
  st.push({k:'flu', rounds: M === 10 ? [45, 35, 25] : M === 20 ? [60, 45, 30] : [90, 60, 45]});
  if (M === 30 && !AI.on) st.splice(st.findIndex(s => s.k === 'qa') + 1, 1);
  return st;
}
function stepMinutes(s){
  return Math.max(1, Math.round({review: s.n * .35, new: s.n * 1.1, ear: s.n * .25, dict: s.n * .7, qa: s.n * .8, talk: s.n * 1.2, flu: (s.rounds || []).reduce((a, b) => a + b, 0) / 60 + 1}[s.k] || 2));
}
function stepSub(s){
  if (s.k === 'review') { const d = Math.min(s.n, dueCards().length); return `${d} frases para lembrar`; }
  if (s.k === 'new') return `${s.n} frases de "${coreById(S.learn.unit).title}"`;
  if (s.k === 'ear') return `${s.n} pares · ${weakestSound().name}`;
  if (s.k === 'dict') return `${s.n} frases`;
  if (s.k === 'qa') return `${s.n} perguntas sem IA`;
  if (s.k === 'talk') return `${s.n} falas suas com a professora`;
  if (s.k === 'flu') return `3 rodadas: ${(s.rounds||[]).join(' / ')} segundos`;
  return '';
}
const Session = {token:0};
function startSession(mins){
  S.session = {date:today(), mins, steps:planSession(mins).map(s => ({...s, done:false})), i:0, res:[], startedAt:Date.now()};
  save(); go('session', {}, {force:true});
}
function finishSession(){
  const ss = S.session; if (!ss || ss.finished) return;
  ss.finished = true; bump('sess');
  const d = day();
  logHistory('treino', `Treino de ${ss.mins} min concluído`, `${Math.round(d.min)} min hoje · ${d.said||0} frases faladas · ${d.rev||0} revisões · ${d.neu||0} novas`);
}
VIEWS.session = () => {
  const ss = S.session;
  if (!ss || ss.date !== today()) { go('home', {}, {replace:true}); return; }
  if (ss.i >= ss.steps.length) return sessionSummary();
  const st = ss.steps[ss.i], info = STEP_INFO[st.k];
  const token = ++Session.token;
  V$(`<div class="sess-head"><span class="code">${ico(info.icon)}</span><div class="grow"><b>${esc(info.t)}</b><span>Etapa ${ss.i + 1} de ${ss.steps.length} · ${esc(info.s)}</span></div><button class="btn sm" id="sxExit">Pausar</button></div>
  <p class="why">${esc(info.why)}</p>
  <div id="sbody" class="stack"></div>
  <div class="center"><button class="btn ghost sm" id="sxSkip">Pular esta etapa</button></div>`);
  const stepDone = res => {
    if (token !== Session.token || route.v !== 'session') return;
    ss.res[ss.i] = res || {}; ss.steps[ss.i].done = true; ss.i++;
    if (ss.i >= ss.steps.length) finishSession();
    save(); render(); window.scrollTo(0, 0);
  };
  $('#sxExit').onclick = () => { toast('Treino pausado. Toque em Continuar quando quiser.'); go('home'); };
  $('#sxSkip').onclick = () => stepDone({skip:true});
  onLeave(() => { Session.token++; });
  RUN[st.k]($('#sbody'), st, stepDone);
};
function sessionSummary(){
  const d = day(); const tomorrow = Object.values(S.cards).filter(c => c.due <= addDays(today(), 1)).length;
  V$(`<section class="card stack today"><p class="eyebrow">Treino de hoje concluído</p><h1>Bom trabalho, ${esc(S.profile.name || 'Jorge')}.</h1>
    <div class="statrow"><div class="stat"><b>${Math.max(1, Math.round(d.min||0))}</b><span>min hoje</span></div><div class="stat"><b>${d.said||0}</b><span>frases faladas</span></div><div class="stat"><b>${streak()}</b><span>dia${streak() === 1 ? '' : 's'} seguido${streak() === 1 ? '' : 's'}</span></div></div>
    <p class="small">Amanhã: <b>${tomorrow}</b> frase${tomorrow === 1 ? '' : 's'} para revisar.</p>
    <p class="why">Ouça as frases de hoje mais uma vez à noite ou numa caminhada: o sono e o movimento leve ajudam a fixar vocabulário novo.</p>
  </section>
  <button class="btn water lg block" data-go="walk" data-p='{"src":"today"}'>${ico('play')}Ouvir as frases de hoje</button>
  <button class="btn block" data-tab="talk">${ico('talk')}Conversar mais</button>
  <button class="btn block" id="more10">${ico('plus')}Fazer mais 10 minutos</button>
  <button class="btn ghost block" data-tab="home">Voltar ao início</button>`);
  $('#more10').onclick = () => startSession(10);
}

const RUN = {};
/* Fim de etapa: se houve erro, mostra cada um com o porquê e oferece treinar antes de seguir */
function stepRecap(host, errs, next){
  const list = errs.filter((e, k, a) => a.findIndex(x => x.en === e.en) === k);
  if (!list.length) { next(); return; }
  host.innerHTML = `<section class="card stack"><p class="eyebrow">Erros desta etapa · ${list.length}</p><h3>Antes de seguir, veja onde errou</h3>
    <div class="list">${list.map(e => `<div class="stack-s">${e.said ? `<p class="small was">${esc(e.said)}</p>` : '<p class="tiny muted">Você não lembrou</p>'}${ph(e, {slow:false})}${e.why ? `<p class="small">${md(e.why)}</p>` : ''}</div>`).join('')}</div>
    <button class="btn primary block" data-fix>${ico('refresh')}Treinar esses erros agora</button>
    <button class="btn ghost block" data-skip>Seguir para a próxima etapa</button></section>`;
  const sk = document.getElementById('sxSkip'); if (sk) sk.hidden = true;
  host.querySelector('[data-fix]').onclick = () => RUN.fix(host, {items:list}, next);
  host.querySelector('[data-skip]').onclick = next;
  window.scrollTo(0, 0);
}
RUN.fix = (host, step, finish) => {
  const items = step.items || []; let i = 0;
  if (!items.length) { finish({skip:true}); return; }
  const draw = () => {
    if (i >= items.length) { finish({n:items.length}); return; }
    const c = items[i];
    host.innerHTML = `${progress(i, items.length)}<section class="card drill" data-fx>
      <p class="eyebrow">Treinando os erros · ${i + 1} de ${items.length}</p>
      <p class="prompt-pt">${md(c.pt || 'Diga a frase')}</p>
      ${answerRow()}
      <button class="btn ghost" data-show>Mostrar a frase</button>
      <div data-out class="stack"></div></section>`;
    const el = host.querySelector('[data-fx]'), out = el.querySelector('[data-out]');
    const next = () => { i++; draw(); window.scrollTo(0, 0); };
    bindAnswer(el, (v, via) => {
      const r = scoreSpeech(c.en, v); bump('said');
      const sh = el.querySelector('[data-show]'); if (sh) sh.remove();
      if (r.pct >= 85) {
        bump('ok');
        out.innerHTML = `<div class="feedback good"><b>Agora sim!</b>${ph(c, {slow:false})}</div><button class="btn primary block" data-nx>Próxima</button>`;
        TTS.speak(c.en);
      } else {
        out.innerHTML = `${scoreHTML(r)}<div data-ex></div><p class="small muted">A frase certa:</p>${ph(c)}<div class="row"><button class="btn primary" data-re>${ico('refresh')}Tentar de novo</button><button class="btn" data-nx>Próxima</button></div>`;
        explainBox(out.querySelector('[data-ex]'), {target:c.en, pt:c.pt, said:v, how:via, ai:'button'});
        out.querySelector('[data-re]').onclick = draw;
        TTS.speak(c.en, {slow:true});
      }
      out.querySelector('[data-nx]').onclick = next;
    });
    el.querySelector('[data-show]').onclick = e => { e.target.remove(); out.innerHTML = `${ph(c)}<p class="small">Agora diga a frase em voz alta e confira.</p>`; TTS.speak(c.en); };
  };
  draw();
};
RUN.review = (host, step, finish) => {
  const queue = dueCards(step.n);
  if (!queue.length) { finish({skip:true}); return; }
  const total = queue.length, again = new Set(), errs = []; let i = 0, ok = 0;
  const draw = () => {
    if (i >= queue.length) { stepRecap(host, errs, () => finish({n:total, ok, errs:errs.length})); return; }
    const c = queue[i]; const second = again.has(c.id) && i >= total;
    host.innerHTML = `<p class="small muted num">${Math.min(i + 1, queue.length)} de ${queue.length}</p>${progress(i, queue.length)}
    <section class="card drill" data-rv>
      <p class="eyebrow">Diga em inglês${second ? ' · segunda chance' : ''}</p>
      <p class="prompt-pt">${md(c.pt)}</p>
      ${answerRow()}
      <button class="btn ghost" data-show>Não lembro: mostrar</button>
      <div data-out class="stack"></div></section>`;
    const el = host.querySelector('[data-rv]');
    const reveal = (said, via) => {
      const sh = el.querySelector('[data-show]'); if (sh) sh.remove();
      const r = said ? scoreSpeech(c.en, said) : null;
      if (r) { bump('said'); if (r.pct >= 85) bump('ok'); }
      const wrong = !r || r.pct < 85;
      const sug = !r ? 0 : r.pct >= 85 ? 2 : r.pct >= 55 ? 1 : 0;
      const out = el.querySelector('[data-out]');
      out.innerHTML = `${r ? scoreHTML(r) : ''}${r && wrong ? '<div data-ex></div>' : ''}
        <p class="small muted">${!r ? 'A frase era:' : wrong ? 'A frase certa:' : 'Isso mesmo.'}</p>${ph(c, {size:'l'})}
        ${wrong ? `<div class="repeat" data-rt><p class="small"><b>Agora diga a frase certa</b> em voz alta (ou escreva). Repetir logo depois de errar ajuda a fixar.</p>${answerRow('Fale ou escreva a frase certa')}<div data-o2></div></div>` : ''}
        <p class="small muted">${wrong ? 'Como foi a primeira tentativa?' : 'Como foi?'}</p>
        <div class="grade">${[[0, 'Errei', 'volta amanhã'], [1, 'Difícil', 'volta logo'], [2, 'Fácil', 'volta em ' + ivlTxt(c)]].map(([g, t, s]) => `<button class="btn ${g === sug ? 'primary' : ''}" data-g="${g}">${t}<small>${s}</small></button>`).join('')}</div>`;
      if (r && wrong) {
        const ex = explainBox(out.querySelector('[data-ex]'), {target:c.en, pt:c.pt, said, how:via, onOk: () => {
          const k = errs.findIndex(e => e.en === c.en); if (k >= 0) errs.splice(k, 1);
          $$('[data-g]', out).forEach(b => b.classList.toggle('primary', b.dataset.g === '2'));
        }});
        if (!second) noteError(errs, c, said, via, ex.why);
      } else if (!r && !second) noteError(errs, c, '', 'none', '');
      if (wrong) {
        const rt = out.querySelector('[data-rt]'), o2 = rt.querySelector('[data-o2]');
        const a2 = bindAnswer(rt, (v, via2) => {
          const r2 = scoreSpeech(c.en, v); bump('said');
          if (r2.pct >= 85) { bump('ok'); o2.innerHTML = `<p class="small" style="color:var(--ok)"><b>Agora sim!</b> É assim que fica.</p>`; return; }
          o2.innerHTML = `${scoreHTML(r2)}<div data-ex2></div><button class="btn sm" type="button" data-a2>${ico('refresh')}Tentar outra vez</button>`;
          explainBox(o2.querySelector('[data-ex2]'), {target:c.en, pt:c.pt, said:v, how:via2, ai:'button'});
          o2.querySelector('[data-a2]').onclick = () => { o2.innerHTML = ''; a2.reset(); TTS.speak(c.en, {slow:true}); };
        });
      }
      TTS.speak(c.en);
      $$('[data-g]', out).forEach(b => b.onclick = () => {
        const g = +b.dataset.g;
        if (!second) { gradeCard(c.id, g); if (g > 0) ok++; }
        if (g === 0 && !again.has(c.id)) { again.add(c.id); queue.push(c); }
        i++; save(); draw(); window.scrollTo(0, 0);
      });
    };
    bindAnswer(el, (said, via) => reveal(said, via));
    el.querySelector('[data-show]').onclick = () => { const a = el.querySelector('.answer-row'); if (a) a.style.display = 'none'; const d = el.querySelector('.dictate'); if (d) d.remove(); reveal('', 'none'); };
  };
  draw();
};
RUN.new = (host, step, finish) => {
  let items = nextNew(step.n);
  if (items.length < step.n) items = items.concat(TECH.map(([en, reading, pt]) => ({en, reading, pt, u:'tech'})).filter(x => !S.cards[cardId(x.en)]).slice(0, step.n - items.length));
  if (!items.length) { finish({skip:true}); return; }
  if (items[0].u !== 'tech') S.learn.unit = items[0].u;
  let i = 0;
  const present = () => {
    if (i >= items.length) { test(); return; }
    const it = items[i];
    const title = it.u === 'tech' ? 'Termos técnicos' : coreById(it.u).title;
    if (addCard(it, it.u === 'tech' ? 'técnico' : title)) bump('neu');
    save();
    const ch = chunksOf(it.en);
    host.innerHTML = `${progress(i, items.length)}<section class="card stack" data-nw>
      <p class="eyebrow">Frase nova ${i + 1} de ${items.length} · ${esc(title)}</p>
      ${ph(it, {size:'xl'})}
      ${ch.length > 1 ? `<div class="row">${ch.map(c => `<button class="chip" data-say="${enc(c)}" data-slow="1">${esc(c)}</button>`).join('')}</div>` : ''}
      <p class="small muted">Ouça e repita em voz alta, imitando o ritmo. A sílaba sublinhada é a forte.</p>
      <div data-rep></div>
      <button class="btn primary block" data-next>${i + 1 < items.length ? 'Próxima frase' : 'Testar as frases de hoje'}</button></section>`;
    const el = host.querySelector('[data-nw]');
    repeatBox(el.querySelector('[data-rep]'), it.en, null, it.pt);
    el.querySelector('[data-next]').onclick = () => { i++; present(); window.scrollTo(0, 0); };
    TTS.speak(it.en);
  };
  const order = shuffle(items); let j = 0, ok = 0; const res = [], errs = [];
  const test = () => {
    if (j >= order.length) { stepRecap(host, errs, () => finish({n:items.length, ok, errs:errs.length})); return; }
    const it = order[j];
    host.innerHTML = `${progress(j, order.length, res)}<section class="card stack" data-ts><p class="eyebrow">Teste rápido ${j + 1} de ${order.length}</p></section>`;
    orderDrill(host.querySelector('[data-ts]'), {answer:it.en, reading:it.reading, pt:it.pt}, (good, said, why) => {
      res[j] = good;
      if (good) ok++;
      else { noteError(errs, it, said, 'order', why); const c = S.cards[cardId(it.en)]; if (c) c.due = today(); }
      j++; save(); test(); window.scrollTo(0, 0);
    });
  };
  present();
};
RUN.ear = (host, step, finish) => {
  if (!TTS.ok) { host.innerHTML = `<div class="warnbox">Este aparelho não tem voz em inglês para o treino de ouvido.</div><button class="btn primary block" data-sk>Seguir</button>`; host.querySelector('[data-sk]').onclick = () => finish({skip:true}); return; }
  const snd = step.sound ? SOUNDS.find(s => s.id === step.sound) || weakestSound() : weakestSound();
  const voices = TTS.variety();
  let i = 0, ok = 0; const res = [];
  const draw = (fixed) => {
    if (i >= step.n) { save(); finish({n:step.n, ok, sound:snd.id}); return; }
    const pair = fixed || pickOne(snd.pairs), k = Math.random() < .5 ? 0 : 1, v = pickOne(voices);
    const play = () => TTS.speak(pair[k], {voice:v, rate:.9});
    host.innerHTML = `${progress(i, step.n, res)}<section class="card stack center" data-ear>
      <p class="eyebrow">${esc(snd.name)} · ${i + 1} de ${step.n}${fixed ? ' · de novo' : ''}</p>
      <p class="small muted">${esc(snd.tip)}</p>
      <button class="btn water lg" data-play>${ico('speaker')}Ouvir</button>
      <p><b>Qual palavra você ouviu?</b></p>
      <div class="pair" style="width:100%"><button data-k="0">${esc(pair[0])}</button><button data-k="1">${esc(pair[1])}</button></div>
      <div data-out class="stack" style="width:100%;text-align:left"></div></section>`;
    const el = host.querySelector('[data-ear]');
    el.querySelector('[data-play]').onclick = play;
    $$('[data-k]', el).forEach(b => b.onclick = () => {
      const good = +b.dataset.k === k;
      if (res[i] === undefined) { res[i] = good; if (good) ok++; }
      soundStat(snd.id, good);
      $$('[data-k]', el).forEach(x => { x.disabled = true; if (+x.dataset.k === k) x.classList.add('right'); });
      if (!good) b.classList.add('wrong');
      el.querySelector('[data-out]').innerHTML = good
        ? `<div class="feedback good"><b>Isso, era "${esc(pair[k])}".</b><div class="say"><button type="button" data-w="0">${ico('speaker')}${esc(pair[0])}</button><button type="button" data-w="1">${ico('speaker')}${esc(pair[1])}</button></div></div><button class="btn primary block" data-nx>Próximo</button>`
        : `<div class="feedback bad"><b>Era "${esc(pair[k])}", e você marcou "${esc(pair[1 - k])}".</b><span><b>Como ouvir a diferença:</b> ${esc(snd.tip)}</span><span>Ouça os dois devagar, um depois do outro, prestando atenção só nesse som:</span><div class="say"><button type="button" data-w="0">${ico('speaker')}${esc(pair[0])}</button><button type="button" data-w="1">${ico('speaker')}${esc(pair[1])}</button><button type="button" data-both>${ico('play')}Os dois</button></div></div><div class="row"><button class="btn primary" data-same>${ico('refresh')}Mais um com este par</button><button class="btn" data-nx>Próximo</button></div>`;
      $$('[data-w]', el).forEach(w => w.onclick = () => TTS.speak(pair[+w.dataset.w], {voice:v, rate:.8}));
      const both = el.querySelector('[data-both]'); if (both) both.onclick = async () => { await TTS.speak(pair[0], {voice:v, rate:.75}); await sleep(500); await TTS.speak(pair[1], {voice:v, rate:.75}); };
      const same = el.querySelector('[data-same]'); if (same) same.onclick = () => draw(pair);
      el.querySelector('[data-nx]').onclick = () => { i++; draw(); };
    });
    setTimeout(play, 250);
  };
  draw();
};
function knownSentences(n){
  let pool = Object.values(S.cards).filter(c => c.box >= 1 && plain(c.en).split(/\s+/).length >= 3);
  if (pool.length < n) pool = pool.concat(Object.values(S.cards).filter(c => !pool.includes(c) && plain(c.en).split(/\s+/).length >= 3));
  if (pool.length < n) pool = pool.concat(coreById(S.learn.unit).items.map(([en, reading, pt]) => ({en, reading, pt})));
  return shuffle(pool).slice(0, n);
}
RUN.dict = (host, step, finish) => {
  if (!TTS.ok) { finish({skip:true}); return; }
  const items = knownSentences(step.n); let i = 0, ok = 0; const res = [], errs = [];
  const draw = (retry=false) => {
    if (i >= items.length) { stepRecap(host, errs, () => finish({n:items.length, ok, errs:errs.length})); return; }
    const it = items[i];
    host.innerHTML = `${progress(i, items.length, res)}<section class="card stack" data-dc>
      <p class="eyebrow">Ditado ${i + 1} de ${items.length}${retry ? ' · de novo' : ''}</p>
      <div class="row"><button class="btn water" data-pl>${ico('speaker')}Ouvir</button><button class="btn" data-sl>${ico('slow')}Lenta</button></div>
      <input type="text" data-in placeholder="Escreva o que ouviu" autocomplete="off" autocapitalize="sentences" spellcheck="false">
      <button class="btn primary" data-ck>Conferir</button><div data-out class="stack"></div></section>`;
    const el = host.querySelector('[data-dc]');
    el.querySelector('[data-pl]').onclick = () => TTS.speak(it.en);
    el.querySelector('[data-sl]').onclick = () => TTS.speak(it.en, {slow:true});
    const ck = () => {
      const v = el.querySelector('[data-in]').value.trim(); if (!v) return;
      el.querySelector('[data-ck]').remove(); el.querySelector('[data-in]').disabled = true;
      const r = scoreSpeech(it.en, v); const good = r.pct >= 80;
      if (res[i] === undefined) { res[i] = good; if (good) ok++; }
      const out = el.querySelector('[data-out]');
      if (good) {
        out.innerHTML = `${scoreHTML(r)}${ph(it, {slow:false})}<button class="btn primary block" data-nx>Próximo</button>`;
      } else {
        out.innerHTML = `${scoreHTML(r)}<div data-ex></div><p class="small muted">A frase era:</p>${ph(it, {slow:false})}<div class="row"><button class="btn primary" data-re>${ico('refresh')}Ouvir de novo e tentar</button><button class="btn" data-nx>Próximo</button></div>`;
        const ex = explainBox(out.querySelector('[data-ex]'), {target:it.en, pt:it.pt, said:v, how:'dict', ai: retry ? 'button' : undefined});
        if (!retry) noteError(errs, it, v, 'dict', ex.why);
        out.querySelector('[data-re]').onclick = () => draw(true);
      }
      out.querySelector('[data-nx]').onclick = () => { i++; draw(); };
    };
    el.querySelector('[data-ck]').onclick = ck;
    el.querySelector('[data-in]').onkeydown = e => { if (e.key === 'Enter') ck(); };
    setTimeout(() => TTS.speak(it.en, {slow:retry}), 250);
  };
  draw();
};
function qaPool(){
  const units = new Set(CORE.filter(u => unitProgress(u.id).k > 0).map(u => u.id)); units.add(S.learn.unit); units.add('u1');
  return QA.filter(q => units.has(q.u));
}
RUN.qa = (host, step, finish) => {
  const items = shuffle(qaPool()).slice(0, step.n); let i = 0; const errs = [], res = [];
  const draw = (retry=false) => {
    if (i >= items.length) { stepRecap(host, errs, () => finish({n:items.length, errs:errs.length})); return; }
    const q = items[i];
    host.innerHTML = `${progress(i, items.length, res)}<section class="card stack" data-qa>
      <p class="eyebrow">Pergunta ${i + 1} de ${items.length}${retry ? ' · de novo' : ''} · responda em voz alta</p>
      <p class="prompt-pt" style="font-size:1.45rem">${md(q.q)}</p>
      <div class="row">${sayBtns(q.q)}<button class="btn sm ghost" data-tr>Ver tradução</button></div>
      <p class="small muted" data-qpt hidden>${md(q.qpt)}</p>
      ${answerRow('Sua resposta em inglês')}
      <div data-out class="stack"></div></section>`;
    const el = host.querySelector('[data-qa]');
    el.querySelector('[data-tr]').onclick = e => { el.querySelector('[data-qpt]').hidden = false; e.target.remove(); };
    bindAnswer(el, (v, via) => {
      bump('said');
      const r = scoreSpeech(q.a, v), close = r.pct >= 70;
      if (close) bump('ok');
      if (res[i] === undefined) res[i] = close;
      const out = el.querySelector('[data-out]');
      out.innerHTML = `${close ? '<div class="feedback good"><b>Boa resposta.</b><span>Bem próxima da resposta modelo.</span></div>' : '<div data-ex></div>'}
        <p class="small muted">Resposta modelo (a sua pode ser diferente e estar certa):</p>${ph({en:q.a}, {size:'l'})}
        <div class="row">${close ? '' : `<button class="btn primary" data-re>${ico('refresh')}Responder de novo</button>`}<button class="btn ${close ? 'primary block' : ''}" data-nx>Próxima</button></div>`;
      TTS.speak(q.a);
      if (!close) {
        const item = {en:q.a, reading:'', pt:'Responda: ' + plain(q.q)};
        const ex = explainBox(out.querySelector('[data-ex]'), {target:q.a, said:v, how:via, question:q.q, ai: retry ? 'button' : undefined, onOk: () => {
          const k = errs.findIndex(e => e.en === q.a); if (k >= 0) errs.splice(k, 1);
          res[i] = true;
        }});
        if (!retry) noteError(errs, item, v, 'qa', ex.why);
        out.querySelector('[data-re]').onclick = () => draw(true);
      }
      out.querySelector('[data-nx]').onclick = () => { i++; draw(); };
    });
    setTimeout(() => TTS.speak(q.q), 250);
  };
  draw();
};
RUN.talk = (host, step, finish) => {
  if (!AI.on) { RUN.qa(host, {n:3}, finish); return; }
  const sid = SIT_OF_UNIT[S.learn.unit];
  const sit = SITUATIONS.find(s => s.id === sid) || null;
  const T = createTalk({sit, topic: sit ? '' : coreById(S.learn.unit).title, maxTurns:step.n, embedded:true,
    onEnd: sum => finish({n:sum.sent, fixes:sum.fixes}),
    onFail: () => {
      host.insertAdjacentHTML('beforeend', `<div class="note stack"><p>Sem resposta da IA agora. Você pode seguir sem ela.</p><button class="btn" data-fb>Fazer pergunta e resposta (sem IA)</button></div>`);
      host.querySelector('[data-fb]').onclick = () => { T.close(); RUN.qa(host, {n:3}, finish); };
    }});
  mountTalk(host, T);
  onLeave(() => T.close());
};
RUN.flu = (host, step, finish) => {
  const topic = FLUENCY[(Object.keys(S.stats.days).length + new Date().getDate()) % FLUENCY.length];
  const rounds = step.rounds || [60, 45, 30]; let r = 0; const wpm = [];
  let timer = null, stream = null;
  const stopAll = () => { clearInterval(timer); if (stream) stream.stop(); };
  onLeave(stopAll);
  const draw = () => {
    if (r >= rounds.length) { stopAll(); finish({wpm}); return; }
    const secs = rounds[r];
    host.innerHTML = `<section class="card stack" data-fl>
      <p class="eyebrow">Rodada ${r + 1} de ${rounds.length} · ${secs} segundos</p>
      <h3>${esc(topic.pt)}</h3>
      <div class="stack-s">${topic.hints.map(h => `<p class="small">${md(h)}</p>`).join('')}</div>
      <p class="small muted">${r === 0 ? 'Fale sem parar. Errou, segue em frente: aqui o que conta é não travar.' : 'Mesmo assunto, menos tempo. Diga o mesmo, mais rápido e com menos pausas.'}</p>
      <div class="timerbig" data-tm>${secs}</div>
      ${STT.ok ? `<div class="transcript" data-tx><span class="muted small">O que eu ouvir aparece aqui.</span></div>` : `<p class="note">Fale em voz alta, olhando o relógio. Sem microfone liberado, eu só marco o tempo.</p>`}
      <button class="btn primary lg block" data-go-r>${ico('play')}Começar rodada ${r + 1}</button>
      <div data-out></div></section>`;
    const el = host.querySelector('[data-fl]');
    el.querySelector('[data-go-r]').onclick = e => {
      e.target.closest('button').remove();
      const t0 = Date.now(); let said = '';
      const tm = el.querySelector('[data-tm]'), tx = el.querySelector('[data-tx]');
      if (STT.ok) stream = STT.stream(t => { said = t; if (tx) { tx.textContent = t; tx.scrollTop = tx.scrollHeight; } }, secs * 1000);
      timer = setInterval(() => {
        Activity.ping();
        const left = Math.max(0, secs - Math.floor((Date.now() - t0) / 1000));
        tm.textContent = left;
        if (left <= 0) {
          clearInterval(timer); if (stream) stream.stop();
          const words = said ? said.split(/\s+/).filter(Boolean).length : 0;
          const w = words ? Math.round(words / secs * 60) : 0; wpm.push(w);
          bump('said', Math.max(1, Math.round(words / 6)));
          el.querySelector('[data-out]').innerHTML = `<div class="feedback good"><b>Tempo!</b>${STT.ok ? `<span>${words} palavras · <b>${w}</b> palavras por minuto${wpm.length > 1 && wpm[0] ? ` (rodada 1: ${wpm[0]})` : ''}.</span>` : '<span>Rodada feita.</span>'}</div><button class="btn primary block" data-nx>${r + 1 < rounds.length ? 'Próxima rodada' : 'Concluir'}</button>`;
          el.querySelector('[data-nx]').onclick = () => { r++; draw(); };
        }
      }, 250);
    };
  };
  draw();
};

/* ============================================================
   Hoje
   ============================================================ */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (route.v === 'home' || route.v === 'settings') render(); });
window.addEventListener('appinstalled', () => { installEvt = null; toast('App instalado'); });
const installBtn = () => installEvt ? `<button class="btn sm water" id="instBtn">${ico('plus')}Instalar o app</button>` : '';
function bindInstall(){ const b = $('#instBtn'); if (b) b.onclick = async () => { try { installEvt.prompt(); await installEvt.userChoice; } catch {} installEvt = null; render(); }; }

VIEWS.home = () => {
  if (!S.profile.onboarded) { go('welcome', {}, {replace:true}); return; }
  const ss = S.session && S.session.date === today() ? S.session : null;
  const finished = ss && ss.i >= ss.steps.length;
  const mins = S.profile.minutes || 20;
  const steps = ss && !finished ? ss.steps : planSession(mins);
  const cur = ss && !finished ? ss.i : -1;
  const d = S.stats.days[today()] || {};
  const due = dueCards().length;
  const u = coreById(S.learn.unit), up = unitProgress(u.id);
  const h = new Date().getHours();
  V$(`
  <div class="between"><div><p class="eyebrow">${new Date().toLocaleDateString('pt-BR', {weekday:'long', day:'numeric', month:'long'})}</p><h1>${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}, ${esc(S.profile.name || 'Jorge')}.</h1></div>${installBtn()}</div>
  ${AI.keyIssue() ? `<div class="errbox stack"><p>${esc(ERRMSG[AI.keyIssue()])}</p><div><button class="btn sm" data-go="settings">Corrigir em Ajustes</button></div></div>` : ''}
  <section class="card stack today">
    ${finished ? `<p class="eyebrow" style="color:var(--ok)">${ico('check', '').replace('<svg', '<svg style="width:15px;height:15px;vertical-align:-2px"')} Treino de hoje feito</p><h2>Você cumpriu o treino de hoje.</h2><p class="muted">Quer mais? Faça mais 10 minutos, converse ou ouça as frases numa caminhada.</p>`
      : `<p class="eyebrow">Treino de hoje · ${ss ? ss.mins : mins} minutos</p><h2>${ss ? 'Continue de onde parou' : 'Um botão. Tudo na ordem certa.'}</h2>`}
    ${finished ? '' : `<div class="steplist">${steps.map((s, k) => `<div class="stepitem ${k < cur || s.done ? 'done' : k === cur ? 'cur' : ''}"><span class="dot">${k < cur || s.done ? '✓' : k + 1}</span><span class="grow"><b>${esc(STEP_INFO[s.k].t)}</b><span>${esc(stepSub(s))}</span></span><span class="min">${stepMinutes(s)} min</span></div>`).join('')}</div>`}
    ${finished ? `<div class="row"><button class="btn primary" id="more10">${ico('plus')}Mais 10 minutos</button><button class="btn" data-go="walk" data-p='{"src":"today"}'>${ico('play')}Ouvir as frases</button></div>`
      : `<button class="btn primary lg block" id="startBtn">${ico('play')}${ss ? 'Continuar o treino' : 'Começar o treino de hoje'}</button>
         ${ss ? '' : `<div class="between"><span class="small muted">Tempo do treino</span>${seg('minSeg', [[10, '10 min'], [20, '20 min'], [30, '30 min']], mins)}</div>`}`}
  </section>
  <div class="statrow">
    <div class="stat"><b>${streak()}</b><span>dias seguidos</span></div>
    <div class="stat"><b>${Math.round(d.min || 0)}</b><span>min hoje</span></div>
    <div class="stat"><b>${learnedCount()}</b><span>frases firmes</span></div>
  </div>
  <button class="lesson" data-go="unit" data-p='${JSON.stringify({id:u.id})}'><span class="code">${u.id.slice(1)}</span><span class="grow"><b>Unidade em foco: ${esc(u.title)}</b><span>${up.k} de ${up.n} frases já apresentadas · ${due} para revisar hoje</span></span>${ico('arrow')}</button>
  <section class="stack"><p class="eyebrow">Atalhos</p><div class="quick">
    <button class="qa" data-tab="talk">${ico('talk')}<b>Falar com a professora</b><span>${AI.on ? 'Conversa e situações com missões' : 'Precisa de IA (Ajustes)'}</span></button>
    <button class="qa" data-go="walk" data-p='{"src":"mix"}'>${ico('play')}<b>Ouvir caminhando</b><span>Áudio contínuo, mãos livres</span></button>
    <button class="qa" data-go="drill" data-p='{"k":"ear","n":12}'>${ico('ear')}<b>Sons difíceis</b><span>${esc(weakestSound().name)}</span></button>
    <button class="qa" data-go="photo">${ico('camera')}<b>Foto da atividade</b><span>Resolve e explica</span></button>
  </div></section>`);
  const sb = $('#startBtn'); if (sb) sb.onclick = () => { if (ss) go('session', {}, {force:true}); else startSession(S.profile.minutes || 20); };
  const m10 = $('#more10'); if (m10) m10.onclick = () => startSession(10);
  if ($('#minSeg')) bindSeg('#minSeg', v => { S.profile.minutes = +v; save(); render(); });
  bindInstall();
};
VIEWS.welcome = () => {
  let mins = S.profile.minutes || 20;
  V$(`<section class="stack-l">
    <div class="center stack"><div class="gota" style="margin:0 auto">${gotaSVG('w')}</div><h1>Fluxo, o seu treino de inglês</h1><p class="muted">Feito para adulto que começa do zero e precisa falar rápido, com o trabalho de engenharia e saneamento como assunto.</p></div>
    <section class="card stack"><p class="eyebrow">Como funciona</p>
      <div class="stack-s small">
        <p><b>1 botão por dia.</b> O app monta o treino na ordem certa: revisão, frases novas, ouvido, ditado, conversa e fluência.</p>
        <p><b>Funciona sem internet e sem IA.</b> A IA entra na conversa e na correção, quando estiver ligada.</p>
        <p><b>Constância vence intensidade.</b> 20 minutos todo dia rendem mais do que 2 horas no sábado.</p>
      </div></section>
    <section class="card stack"><p class="eyebrow">Quanto tempo por dia?</p>${seg('wMin', [[10, '10 min'], [20, '20 min'], [30, '30 min']], mins)}
      <label class="f">Em que lição do livro você está?<select id="wLesson">${TRAIL.map(l => `<option value="${l.id}" ${l.id === S.profile.lessonId ? 'selected' : ''}>${l.id} · ${esc(l.t)}</option>`).join('')}</select></label>
    </section>
    <button class="btn primary lg block" id="wGo">${ico('play')}Começar o primeiro treino</button>
    <button class="btn ghost block" id="wLater">Só explorar o app</button>
  </section>`);
  bindSeg('#wMin', v => { mins = +v; });
  const done = () => { S.profile.minutes = mins; S.profile.lessonId = $('#wLesson').value; const L = lessonById(S.profile.lessonId); if (L.u && !Object.keys(S.cards).length) S.learn.unit = L.u; S.profile.onboarded = true; save(); };
  $('#wGo').onclick = () => { done(); startSession(mins); };
  $('#wLater').onclick = () => { done(); go('home'); };
};
/* Treino avulso (fora da sessão), usando as mesmas etapas */
VIEWS.drill = ({k='review', n=10, sound=''}) => {
  const info = STEP_INFO[k];
  const token = ++Session.token;
  V$(`<div class="sess-head"><span class="code">${ico(info.icon)}</span><div class="grow"><b>${esc(info.t)}</b><span>${esc(info.s)}</span></div></div><p class="why">${esc(info.why)}</p><div id="dbody" class="stack"></div>`);
  onLeave(() => { Session.token++; });
  const step = k === 'flu' ? {k, rounds:[60, 45, 30]} : k === 'fix' ? {k, items:S.errors.slice().sort((a, b) => b.n - a.n).slice(0, +n || 10).map(e => ({en:e.right, reading:e.reading, pt:e.pt || 'Diga a forma certa'}))} : {k, n:+n, sound};
  RUN[k]($('#dbody'), step, res => {
    if (token !== Session.token) return;
    save();
    $('#dbody').innerHTML = `<section class="card stack center"><p class="eyebrow">Pronto</p><h2>${res && res.skip ? 'Nada para fazer agora' : 'Rodada concluída'}</h2>${res && res.skip && k === 'review' ? '<p class="muted">Nenhuma frase vence hoje. Volte amanhã ou aprenda frases novas.</p>' : ''}${res && res.n != null && res.ok != null ? `<p class="pct">${res.ok}/${res.n}</p>` : ''}<div class="row" style="justify-content:center"><button class="btn primary" id="dAgain">${ico('refresh')}Mais uma rodada</button><button class="btn" id="dBack">Voltar</button></div></section>`;
    $('#dAgain').onclick = () => render(); $('#dBack').onclick = back;
  });
};
