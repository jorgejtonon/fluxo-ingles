
/* ============================================================
   Conversa com a professora — usada na aba Falar e no treino do dia.
   Correção em 2 passos: primeiro uma pista para você mesmo corrigir;
   a forma certa só aparece se pedir ou se errar de novo.
   ============================================================ */
let TALK = null, lastTalkSummary = null;
function createTalk({sit=null, topic='', maxTurns=0, embedded=false, onEnd=null, onFail=null}={}){
  return {sit, topic, maxTurns, embedded, onEnd, onFail, turns:[], done:new Set(), busy:false, ctl:null, hands:false, empty:0,
    sent:0, fixes:0, retryOf:null, closed:false, ended:false, started:false, startedAt:Date.now(), host:null,
    close(){ this.closed = true; if (this.ctl) try { this.ctl.abort(); } catch {} this.hands = false; STT.stop(); TTS.stop(); }};
}
const q$ = (T, s) => T.host && T.host.isConnected ? T.host.querySelector(s) : null;
function mountTalk(host, T){
  T.host = host;
  const title = T.sit ? T.sit.title : (T.topic || 'Conversa livre');
  host.innerHTML = `
  <section class="stage">
    <div class="meta"><span>${esc(title)}</span><span>${esc(MODES[S.profile.mode].name)}</span></div>
    <div class="gota" data-gota data-state="idle"><span class="ring"></span><span class="ring"></span><span class="ring"></span><span class="think"><i></i><i></i><i></i></span>${gotaSVG('c' + Math.random().toString(36).slice(2, 6))}</div>
    <p class="status" data-st>Sua vez</p>
    ${T.sit ? `<div class="missions" data-missions></div>` : ''}
  </section>
  ${T.sit ? `<p class="small muted">${esc(T.sit.setting)}</p>` : ''}
  <div class="log" data-log></div>
  <form class="composer" data-comp>
    <button class="mic" type="button" data-mic aria-label="Falar">${ico('mic')}</button>
    <textarea data-said rows="1" placeholder="Fale ou escreva em inglês (ou em português)" autocomplete="off"></textarea>
    <button class="send" type="submit" data-send aria-label="Enviar">${ico('send')}</button>
  </form>
  <div class="row">
    <button class="btn sm ${T.embedded ? '' : ''}" data-end>${ico(T.embedded ? 'check' : 'stop')}${T.embedded ? 'Concluir conversa' : 'Encerrar conversa'}</button>
    ${STT.ok ? `<button class="btn sm chip" data-hands aria-pressed="false"></button>` : ''}
    ${TTS.ok ? `<button class="btn sm ghost" data-auto></button>` : ''}
  </div>
  ${T.embedded && T.maxTurns ? `<p class="small muted" data-left></p>` : ''}
  ${STT.ok ? '' : DICTATE_TIP}`;
  const ta = host.querySelector('[data-said]');
  ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; };
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); host.querySelector('[data-comp]').requestSubmit(); } };
  host.querySelector('[data-comp]').onsubmit = e => {
    e.preventDefault(); const v = ta.value.trim();
    if (!v) return;
    if (T.busy) { toast('Espere a professora responder'); return; }
    ta.value = ''; ta.style.height = ''; TTS.stop(); talkAsk(T, v);
  };
  host.querySelector('[data-mic]').onclick = () => { if (STT.cur) { STT.stop(); return; } talkListen(T); };
  const hb = host.querySelector('[data-hands]');
  if (hb) hb.onclick = () => { T.hands = !T.hands; T.empty = 0; paintTalk(T); if (T.hands && !T.busy) talkListen(T); else STT.stop(); };
  const ab = host.querySelector('[data-auto]');
  if (ab) ab.onclick = () => { S.profile.autoSpeak = !S.profile.autoSpeak; save(); if (!S.profile.autoSpeak) TTS.stop(); paintTalk(T); };
  host.querySelector('[data-end]').onclick = () => talkFinish(T);
  paintTalk(T);
  if (T.busy) talkStage(T, 'thinking');
  if (!T.started) { T.started = true; talkAsk(T, null); }
}
function talkStage(T, s){
  const g = q$(T, '[data-gota]'); if (g) g.dataset.state = s;
  const st = q$(T, '[data-st]'); if (st) st.textContent = {idle:'Sua vez', thinking:'Pensando…', speaking:'Falando', listening:'Ouvindo'}[s] || '';
  const sb = q$(T, '[data-send]'); if (sb) sb.disabled = s === 'thinking';
}
function tMsg(d, i){
  const hidePt = S.profile.pt === 'imersao';
  const fx = d.correction;
  let fix = '';
  if (fx) {
    const showRight = d.revealed || !fx.hint;
    fix = `<div class="fix"><p class="eyebrow" style="color:var(--warn)">${showRight ? 'Forma certa' : 'Quase: tente corrigir'}</p>
      ${fx.wrong ? `<p class="was">${esc(fx.wrong)}</p>` : ''}
      ${!showRight ? `<p><b>Pista:</b> ${md(fx.hint)}</p><div class="row"><button class="btn sm water" data-try="${i}">${ico('mic')}Tentar de novo</button><button class="btn sm ghost" data-reveal="${i}">Ver a forma certa</button></div>`
        : `${ph({en:fx.right, reading:fx.reading, pt:fx.pt})}${fx.why ? `<p class="why"><b>Por quê:</b> ${md(fx.why)}</p>` : ''}<div><button class="btn sm water" data-rep="${i}">${ico('mic')}Repetir comigo</button></div><div class="rep-slot"></div>`}
    </div>`;
  }
  return `<div class="msg t">${fix}${ph({en:d.reply, reading:d.reading, pt:d.pt}, {hidePt})}${hidePt ? `<div><button class="btn sm ghost" data-showpt>Ver tradução</button></div>` : ''}${d.tip ? `<p class="tip">${md(d.tip)}</p>` : ''}</div>`;
}
function paintTalk(T){
  const log = q$(T, '[data-log]'); if (!log) return;
  log.innerHTML = T.turns.map((t, i) => t.role === 'me' ? `<div class="msg me">${esc(t.text)}</div>` : t.role === 't' ? tMsg(t.data, i) : `<div data-err="${i}">${errBox(t.e, () => { T.turns.splice(i, 1); if (t.retry != null) { const k = T.turns.map(x => x.role).lastIndexOf('me'); if (k >= 0) T.turns.splice(k, 1); T.sent = Math.max(0, T.sent - 1); } paintTalk(T); talkAsk(T, t.retry); })}</div>`).join('');
  $$('[data-showpt]', log).forEach(b => b.onclick = () => { const p = b.closest('.msg').querySelector('.ph.hide-pt'); if (p) p.classList.remove('hide-pt'); b.remove(); });
  $$('[data-reveal]', log).forEach(b => b.onclick = () => { T.turns[+b.dataset.reveal].data.revealed = true; T.retryOf = null; paintTalk(T); TTS.speak(T.turns[+b.dataset.reveal].data.correction.right); });
  $$('[data-try]', log).forEach(b => b.onclick = () => { if (STT.ok) talkListen(T); else { const ta = q$(T, '[data-said]'); if (ta) ta.focus(); } });
  $$('[data-rep]', log).forEach(b => b.onclick = () => { const fx = T.turns[+b.dataset.rep].data.correction; repeatBox(b.closest('.fix').querySelector('.rep-slot'), fx.right); b.remove(); });
  const ms = q$(T, '[data-missions]');
  if (ms && T.sit) ms.innerHTML = T.sit.m.map(([id, t]) => `<span class="${T.done.has(id) ? 'ok' : ''}">${T.done.has(id) ? '✓ ' : ''}${esc(t)}</span>`).join('');
  const hb = q$(T, '[data-hands]'); if (hb) { hb.setAttribute('aria-pressed', String(T.hands)); hb.innerHTML = `${ico('wave')}${T.hands ? 'Mãos livres: ligado' : 'Mãos livres'}`; }
  const ab = q$(T, '[data-auto]'); if (ab) ab.textContent = S.profile.autoSpeak ? 'Voz da professora: ligada' : 'Voz da professora: desligada';
  const left = q$(T, '[data-left]');
  const goal = T.maxTurns && T.sent >= T.maxTurns || (T.sit && T.done.size >= T.sit.m.length && T.sent > 0);
  if (left) left.textContent = goal ? 'Meta da etapa cumprida. Toque em Concluir conversa quando quiser.' : `Fale mais ${Math.max(0, T.maxTurns - T.sent)} vez(es) para cumprir a etapa.`;
  const eb = q$(T, '[data-end]'); if (eb && T.embedded) eb.classList.toggle('primary', !!goal);
  const last = log.lastElementChild; if (last && T.turns.length > 1) last.scrollIntoView({behavior:'smooth', block:'nearest'});
}
async function talkAsk(T, userText){
  if (T.busy || T.closed) return;
  T.busy = true; talkStage(T, 'thinking');
  const retryOf = userText != null ? T.retryOf : null; if (userText != null) T.retryOf = null;
  if (userText != null) { T.turns.push({role:'me', text:userText}); T.sent++; bump('said'); paintTalk(T); }
  T.ctl = new AbortController();
  let data = null;
  try {
    const hist = userText != null ? T.turns.slice(0, -1) : T.turns;
    const d = await AI.json(P.talk({sit:T.sit, topic:T.topic, turns:hist, done:T.done, userText, retryOf}), {signal:T.ctl.signal, tier:'quick'});
    if (T.closed) return;
    data = {correction: d.correction && d.correction.right ? {...d.correction, hint:String(d.correction.hint || '')} : null,
      reply:String(d.reply || ''), reading:String(d.reading || ''), pt:String(d.pt || ''), tip:String(d.tip || ''), revealed:false};
    if (T.sit && Array.isArray(d.missions_done)) d.missions_done.forEach(id => { if (T.sit.m.some(([m]) => m === id)) T.done.add(id); });
    if (data.correction) { T.fixes++; logError(data.correction); if (data.correction.hint && !retryOf) T.retryOf = data.correction.wrong || userText; }
    else if (userText != null) bump('ok');
    T.turns.push({role:'t', data}); save();
  } catch (e) {
    if (T.closed || (e && e.code === 'cancelled')) return;
    T.turns.push({role:'err', e, retry:userText});
    if (T.onFail && !T.turns.some(t => t.role === 't')) setTimeout(() => T.onFail(e));
  } finally {
    T.busy = false; T.ctl = null;
    if (!T.closed) { talkStage(T, 'idle'); paintTalk(T); }
  }
  if (!data || T.closed) return;
  const mounted = T.host && T.host.isConnected;
  if (mounted && S.profile.autoSpeak && TTS.ok) { talkStage(T, 'speaking'); await TTS.speak(data.reply); if (!T.closed) talkStage(T, 'idle'); }
  if (T.hands && !T.closed && T.host && T.host.isConnected) talkListen(T);
}
async function talkListen(T){
  const ta = q$(T, '[data-said]'), mb = q$(T, '[data-mic]'); if (!ta || !mb) return;
  if (!STT.ok) { ta.focus(); toast('Use o microfone do teclado'); return; }
  if (T.busy || STT.cur) return;
  TTS.stop(); talkStage(T, 'listening'); mb.classList.add('on');
  try {
    const t = await STT.listen(x => { ta.value = x; }, {maxMs:15000});
    mb.classList.remove('on'); talkStage(T, 'idle');
    if (T.closed) return;
    if (t) { T.empty = 0; ta.value = ''; talkAsk(T, t); }
    else if (T.hands && ++T.empty >= 2) { T.hands = false; paintTalk(T); toast('Mãos livres pausado: não ouvi nada'); }
    else if (T.hands) talkListen(T);
  } catch {
    mb.classList.remove('on'); talkStage(T, 'idle');
    if (STT.blocked) { T.hands = false; paintTalk(T); ta.focus(); toast('Microfone bloqueado: libere o microfone para este site ou use o do teclado'); }
  }
}
function talkFinish(T){
  if (T.ended) return;
  T.ended = true; T.close();
  const mins = Math.max(1, Math.round((Date.now() - T.startedAt) / 60000));
  const title = T.sit ? T.sit.title : (T.topic || 'Conversa livre');
  const missions = T.sit ? `${T.done.size}/${T.sit.m.length} missões` : '';
  const sum = {title, mins, sent:T.sent, fixes:T.fixes, missions};
  if (T.sent) logHistory('conversa', title, `${mins} min · ${T.sent} falas · ${T.fixes} correções${missions ? ' · ' + missions : ''}`);
  if (T.onEnd) T.onEnd(sum);
}
function startTalk(opts){
  if (TALK && !TALK.ended) TALK.close();
  TALK = createTalk({...opts, onEnd: sum => { lastTalkSummary = sum; TALK = null; if (route.v === 'talk') render(); }});
  go('talk', {}, {force:true});
}

/* ============================================================
   Falar
   ============================================================ */
VIEWS.talk = () => {
  if (TALK && !TALK.ended) {
    V$(`<div id="talkHost" class="stack"></div>`);
    mountTalk($('#talkHost'), TALK);
    onLeave(() => { if (TALK) { TALK.hands = false; STT.stop(); } });
    return;
  }
  const sum = lastTalkSummary; lastTalkSummary = null;
  V$(`
  ${sum ? `<section class="card stack"><p class="eyebrow">Conversa encerrada</p><h2>${esc(sum.title)}</h2><div class="statrow"><div class="stat"><b>${sum.mins}</b><span>minutos</span></div><div class="stat"><b>${sum.sent}</b><span>falas suas</span></div><div class="stat"><b>${sum.fixes}</b><span>correções</span></div></div>${sum.missions ? `<p class="small">${esc(sum.missions)} cumpridas.</p>` : ''}<p class="small muted">Os erros viraram frases de revisão para os próximos dias.</p></section>` : ''}
  <div><p class="eyebrow">Falar</p><h1>Converse com a professora</h1><p class="muted">Fale ou escreva. Quando errar, ela dá uma pista para você mesmo corrigir.</p></div>
  ${noAIBanner()}
  ${AI.on ? '' : `<button class="sit" data-go="drill" data-p='{"k":"qa","n":6}'>${ico('talk')}<span class="grow"><b>Pergunta e resposta (sem IA)</b><span>Ouça perguntas comuns e responda em voz alta.</span></span></button>`}
  <section class="card stack">
    <p class="eyebrow">Conversa livre · escolha o assunto</p>
    <div class="row" id="topics">${TOPICS.map(t => `<button class="chip" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <input type="text" id="ownTopic" placeholder="Ou escreva o seu assunto">
    <button class="btn primary block" id="startFree" ${AI.on ? '' : 'disabled'}>${ico('talk')}Começar conversa</button>
  </section>
  <section class="stack"><p class="eyebrow">Situações com missões</p>
    ${SITUATIONS.map(s => `<button class="sit" data-sit="${s.id}" ${AI.on ? '' : 'disabled'}>${ico(s.cat === 'Viagem' ? 'map' : s.cat === 'Trabalho' ? 'people' : 'book')}<span class="grow"><b>${esc(s.title)}</b><span>${esc(s.cat)} · ${s.m.map(m => esc(m[1])).join(' · ')}</span></span></button>`).join('')}
  </section>
  <button class="sit" data-go="ask">${ico('search')}<span class="grow"><b>Como se diz…?</b><span>Escreva em português e veja em inglês, com leitura.</span></span></button>
  <section class="stack"><p class="eyebrow">Jeito da professora</p>${modePicker()}</section>
  <section class="stack"><p class="eyebrow">Português na conversa</p>${seg('ptSeg', [['apoio', 'Com tradução'], ['imersao', 'Só inglês']], S.profile.pt)}</section>`);
  let topic = '';
  $$('#topics .chip').forEach(c => c.onclick = () => { $$('#topics .chip').forEach(x => x.setAttribute('aria-pressed', 'false')); c.setAttribute('aria-pressed', 'true'); topic = c.dataset.t; });
  $('#startFree').onclick = () => startTalk({topic: $('#ownTopic').value.trim() || topic});
  $$('[data-sit]').forEach(b => b.onclick = () => startTalk({sit: SITUATIONS.find(s => s.id === b.dataset.sit)}));
  bindModePicker(); bindSeg('#ptSeg', v => { S.profile.pt = v; save(); });
};

/* Como se diz…? — busca nas frases do app (sem internet) e, se quiser, pergunta à IA */
const fold = s => plain(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function searchPhrases(q){
  const words = fold(q).split(' ').filter(w => w.length > 2); if (!words.length) return [];
  const pool = ALL_CORE.concat(TECH.map(([en, reading, pt]) => ({en, reading, pt})), Object.values(S.cards));
  const seen = new Set();
  return pool.map(p => ({p, s: words.filter(w => fold(p.pt).includes(w) || fold(p.en).includes(w)).length}))
    .filter(x => x.s > 0 && !seen.has(cardId(x.p.en)) && seen.add(cardId(x.p.en))).sort((a, b) => b.s - a.s).slice(0, 6).map(x => x.p);
}
VIEWS.ask = () => {
  V$(`<div><p class="eyebrow">Como se diz…?</p><h1>Do português para o inglês</h1></div>
  <section class="card stack"><label class="f">Escreva em português<input type="text" id="askIn" placeholder="Ex.: a vala encheu de água" autocomplete="off"></label>
  <div class="row"><button class="btn primary" id="askGo">${ico('search')}Procurar</button><button class="btn" id="askAI" ${AI.on ? '' : 'disabled'}>Perguntar à professora</button></div></section>
  <div id="askOut" class="stack"></div>`);
  const out = $('#askOut');
  const local = () => {
    const q = $('#askIn').value.trim(); if (!q) return;
    const r = searchPhrases(q);
    out.innerHTML = r.length ? `<p class="eyebrow">Nas frases do app</p><div class="panel stack">${r.map(p => `<div class="ph-row">${ph(p)}<button class="icon-btn" data-add="${enc(p.en)}" title="Guardar na revisão">${ico('plus')}</button></div>`).join('')}</div>` : `<p class="muted small">Não achei nas frases do app.${AI.on ? ' Toque em Perguntar à professora.' : ''}</p>`;
    $$('[data-add]', out).forEach(b => b.onclick = () => { const p = r.find(x => enc(x.en) === b.dataset.add); toast(addCard(p, 'busca', today()) ? 'Guardado na revisão' : 'Já está na revisão'); save(); });
  };
  const ai = async () => {
    const q = $('#askIn').value.trim(); if (!q) return;
    out.innerHTML = `<div class="loading"><div class="spin"></div><p class="small muted">Perguntando…</p></div>`;
    try {
      const d = await AI.json(P.ask(q), {tier:'quick'});
      if (route.v !== 'ask') return;
      const items = [d.main, d.alt].filter(x => x && x.en);
      out.innerHTML = `<div class="panel stack">${items.map((p, k) => `<div class="ph-row">${ph(p, {size: k ? '' : 'l'})}<button class="icon-btn" data-add="${k}" title="Guardar na revisão">${ico('plus')}</button></div>`).join('')}</div>${d.note ? `<p class="tip">${md(d.note)}</p>` : ''}`;
      $$('[data-add]', out).forEach(b => b.onclick = () => { toast(addCard(items[+b.dataset.add], 'busca', today()) ? 'Guardado na revisão' : 'Já está na revisão'); save(); });
    } catch (e) { if (route.v === 'ask') out.innerHTML = errBox(e, ai); }
  };
  $('#askGo').onclick = local; $('#askAI').onclick = ai;
  $('#askIn').onkeydown = e => { if (e.key === 'Enter') local(); };
};

/* ============================================================
   Treinos
   ============================================================ */
VIEWS.train = () => {
  const due = dueCards().length;
  const T = (go, p, icon, b, s, dis) => `<button class="qa" data-go="${go}" ${p ? `data-p='${JSON.stringify(p)}'` : ''} ${dis ? 'disabled style="opacity:.55"' : ''}>${ico(icon)}<b>${b}</b><span>${s}</span></button>`;
  V$(`<div><p class="eyebrow">Treinos</p><h1>Treinar uma parte</h1><p class="muted">O treino de hoje já junta tudo. Aqui você repete só o que quiser.</p></div>
  <section class="stack"><p class="eyebrow">Sem internet e sem IA</p><div class="quick">
    ${T('drill', {k:'review', n:20}, 'cards', 'Revisão ativa', due ? `${due} para hoje` : 'Nada vence hoje')}
    ${S.errors.length ? T('drill', {k:'fix', n:10}, 'refresh', 'Treinar meus erros', `${S.errors.length} erros guardados, com explicação`) : ''}
    ${T('units', null, 'list', 'Frases por unidade', '12 unidades do dia a dia e da obra')}
    ${T('drill', {k:'ear', n:12}, 'ear', 'Ouvido', 'Pares de sons difíceis')}
    ${T('drill', {k:'dict', n:6}, 'keyboard', 'Ditado', 'Ouça e escreva')}
    ${T('drill', {k:'qa', n:6}, 'talk', 'Pergunta e resposta', 'Responda em voz alta')}
    ${T('drill', {k:'flu'}, 'clock', 'Fluência 4/3/2', 'Fale sem travar')}
    ${T('walk', {src:'mix'}, 'play', 'Ouvir caminhando', 'Áudio contínuo')}
    ${T('tech', null, 'bolt', 'Termos técnicos', 'Saneamento e obra')}
    ${T('cards', null, 'cards', 'Minhas frases', `${Object.keys(S.cards).length} guardadas`)}
    ${T('trail', null, 'book', 'Livro (AEF 1)', 'Lição atual: ' + esc(S.profile.lessonId))}
  </div></section>
  <section class="stack"><p class="eyebrow">Com a IA</p>${noAIBanner()}<div class="quick">
    ${T('photo', null, 'camera', 'Foto da atividade', 'Resolve, traduz e explica', !AI.on)}
    ${T('dialog', null, 'people', 'Diálogos', 'Roteiro para ensaiar', !AI.on)}
    ${T('ask', null, 'search', 'Como se diz…?', 'Português → inglês')}
  </div></section>`);
};
VIEWS.units = () => {
  V$(`<div><p class="eyebrow">Frases por unidade</p><h1>12 unidades, 120 frases</h1><p class="muted">Frases inteiras para usar como estão. O treino de hoje apresenta poucas por dia, na ordem da unidade em foco.</p></div>
  <div class="stack">${CORE.map(u => { const p = unitProgress(u.id); return `<button class="lesson ${u.id === S.learn.unit ? 'here' : ''}" data-go="unit" data-p='${JSON.stringify({id:u.id})}'><span class="code">${u.id.slice(1)}</span><span class="grow"><b>${esc(u.title)}</b><span>${esc(u.goal)}</span><div class="meter" style="margin-top:6px"><i style="width:${p.pct}%"></i></div></span><span class="tiny muted num">${p.k}/${p.n}</span></button>`; }).join('')}</div>`);
};
function cardState(en){ const c = S.cards[cardId(en)]; return !c ? ['', 'nova'] : c.box >= 3 ? ['done', 'firme'] : ['half', 'aprendendo']; }
VIEWS.unit = ({id}) => {
  const u = coreById(id); const p = unitProgress(u.id);
  V$(`<div class="stack"><p class="eyebrow">Unidade ${u.id.slice(1)}</p><h1>${esc(u.title)}</h1><p class="muted">${esc(u.goal)}</p><div class="meter"><i style="width:${p.pct}%"></i></div></div>
  <div class="row">${u.id === S.learn.unit ? `<span class="tag">Unidade em foco</span>` : `<button class="btn primary sm" id="focusU">${ico('target')}Focar nesta unidade</button>`}<button class="btn sm water" data-go="walk" data-p='${JSON.stringify({src:'unit', unit:u.id})}'>${ico('play')}Ouvir todas</button></div>
  <div class="panel">${u.items.map(([en, reading, pt]) => { const [st, lab] = cardState(en); return `<div class="ph-row">${ph({en, reading, pt})}<span class="stack-s center"><span class="st ${st}"></span><span class="tiny muted">${lab}</span></span></div>`; }).join('')}</div>
  <section class="card stack"><p class="eyebrow">Perguntas desta unidade</p>${QA.filter(q => q.u === u.id).map(q => `<div class="stack-s"><p><b>${md(q.q)}</b> <span class="small muted">${md(q.qpt)}</span></p>${ph({en:q.a}, {slow:false})}</div>`).join('') || '<p class="small muted">Sem perguntas prontas nesta unidade.</p>'}</section>`);
  const f = $('#focusU'); if (f) f.onclick = () => { S.learn.unit = u.id; save(); toast('Unidade em foco: ' + u.title); render(); };
};
VIEWS.tech = () => {
  V$(`<div><p class="eyebrow">Termos técnicos</p><h1>Saneamento e obra em inglês</h1></div>
  <button class="btn primary" id="techAdd">${ico('plus')}Mandar todos para a revisão</button>
  <div class="panel">${TECH.map(([en, reading, pt]) => `<div class="ph-row">${ph({en, reading, pt})}</div>`).join('')}</div>`);
  $('#techAdd').onclick = () => { let n = 0; TECH.forEach(([en, reading, pt]) => { if (addCard({en, reading, pt}, 'técnico')) n++; }); save(); toast(n ? `${n} termos na revisão a partir de amanhã` : 'Todos já estão na revisão'); };
};
VIEWS.cards = () => {
  const all = Object.entries(S.cards).map(([id, c]) => ({id, ...c})).sort((a, b) => a.due.localeCompare(b.due));
  V$(`<div><p class="eyebrow">Minhas frases</p><h1>${all.length} frases guardadas</h1><p class="muted">${learnedCount()} firmes (lembradas 3 vezes ou mais seguidas no tempo certo).</p></div>
  <input type="text" id="cFind" placeholder="Procurar" autocomplete="off">
  <div class="panel" id="cList"></div>`);
  const paint = () => {
    const f = fold($('#cFind').value);
    const rows = all.filter(c => !f || fold(c.en + ' ' + c.pt).includes(f)).slice(0, 200);
    $('#cList').innerHTML = rows.map(c => `<div class="ph-row">${ph(c, {slow:false})}<span class="stack-s center"><span class="tiny muted">${c.due <= today() ? 'hoje' : fmtDate(c.due)}</span><button class="icon-btn" data-del="${c.id}" title="Apagar">${ico('stop')}</button></span></div>`).join('') || '<p class="empty">Nenhuma frase.</p>';
    $$('[data-del]').forEach(b => b.onclick = () => confirmSheet('Apagar esta frase da revisão?', 'Apagar', () => { delete S.cards[b.dataset.del]; save(); const k = all.findIndex(x => x.id === b.dataset.del); if (k >= 0) all.splice(k, 1); paint(); }));
  };
  $('#cFind').oninput = paint; paint();
};

/* Ouvir caminhando: áudio contínuo, mãos livres.
   Eco: inglês, pausa para repetir, inglês de novo.
   Desafio: português, pausa para você dizer em inglês, depois o inglês. */
VIEWS.walk = ({src='mix', unit=''}) => {
  let list;
  if (src === 'today') list = Object.values(S.cards).filter(c => c.added === today());
  else if (src === 'unit') list = coreById(unit).items.map(([en, reading, pt]) => ({en, reading, pt}));
  else { const all = Object.values(S.cards); list = shuffle(all.filter(c => c.due <= addDays(today(), 2)).concat(all.filter(c => c.added >= addDays(today(), -3)))).filter((c, k, a) => a.findIndex(x => x.en === c.en) === k).slice(0, 30); }
  if (!list.length) list = coreById(S.learn.unit).items.map(([en, reading, pt]) => ({en, reading, pt}));
  const ptV = TTS.ptVoice();
  let i = 0, playing = false, mode = 'eco', slow = false, wake = null, alive = true;
  V$(`<div><p class="eyebrow">Ouvir caminhando</p><h1>${src === 'today' ? 'As frases de hoje' : src === 'unit' ? esc(coreById(unit).title) : 'Mistura para fixar'}</h1><p class="muted">${list.length} frases em sequência. Bom para caminhada, carro ou antes de dormir.</p></div>
  ${TTS.ok ? '' : '<div class="warnbox">Este aparelho não tem voz em inglês.</div>'}
  <section class="card stack"><p class="eyebrow" id="wPos"></p><div id="wCur"></div><p class="small muted" id="wSt">Parado</p>
    <div class="row"><button class="btn primary lg" id="wPlay">${ico('play')}Tocar</button><button class="btn" id="wPrev">${ico('back')}</button><button class="btn" id="wNext">${ico('arrow')}</button></div></section>
  <section class="stack"><p class="eyebrow">Modo</p>${seg('wMode', [['eco', 'Eco: repetir'], ['desafio', 'Desafio: PT → EN']], mode)}<p class="small muted">Eco: ouça e repita na pausa. Desafio: veja o português, diga em inglês na pausa e confira.</p>
    ${!ptV ? '<p class="small muted">Sem voz em português neste aparelho: no Desafio o português aparece só na tela.</p>' : ''}
    ${seg('wSpd', [['0', 'Normal'], ['1', 'Lenta']], '0')}</section>`);
  const paint = () => { const c = list[i]; $('#wPos').textContent = `${i + 1} de ${list.length}`; $('#wCur').innerHTML = ph(c, {size:'l', say:false}); };
  const st = t => { const e = $('#wSt'); if (e) e.textContent = t; };
  const wait = async ms => { const end = Date.now() + ms; while (playing && alive && Date.now() < end) await sleep(120); };
  const loop = async () => {
    while (playing && alive) {
      const c = list[i]; paint();
      if (mode === 'desafio') {
        st('Português…'); if (ptV) await TTS.speak(c.pt, {voice:ptV, rate:1}); if (!playing) break;
        const hid = $$('#wCur .en, #wCur .rd'); hid.forEach(x => x.style.visibility = 'hidden');
        st('Sua vez: diga em inglês'); await wait(2500 + plain(c.en).split(/\s+/).length * 450);
        hid.forEach(x => x.style.visibility = ''); if (!playing) break;
      }
      st('Ouça'); await TTS.speak(c.en, {slow}); if (!playing) break;
      st('Repita em voz alta'); await wait(1800 + plain(c.en).split(/\s+/).length * 500); if (!playing) break;
      st('De novo'); await TTS.speak(c.en, {slow}); if (!playing) break;
      await wait(1400);
      i = (i + 1) % list.length;
    }
  };
  const setPlay = async on => {
    playing = on;
    $('#wPlay').innerHTML = on ? `${ico('stop')}Pausar` : `${ico('play')}Tocar`;
    if (on) { try { wake = await navigator.wakeLock.request('screen'); } catch {} loop(); }
    else { TTS.stop(); st('Parado'); try { wake && wake.release(); } catch {} wake = null; }
  };
  $('#wPlay').onclick = () => setPlay(!playing);
  $('#wNext').onclick = () => { i = (i + 1) % list.length; TTS.stop(); paint(); };
  $('#wPrev').onclick = () => { i = (i - 1 + list.length) % list.length; TTS.stop(); paint(); };
  bindSeg('#wMode', v => { mode = v; });
  bindSeg('#wSpd', v => { slow = v === '1'; });
  onLeave(() => { alive = false; playing = false; TTS.stop(); try { wake && wake.release(); } catch {} });
  paint();
};

/* ---------- Livro: American English File 1 ---------- */
VIEWS.trail = () => {
  const files = [...new Set(TRAIL.map(l => l.file))];
  V$(`<div><p class="eyebrow">Livro · American English File 1</p><h1>Suas aulas de sábado</h1><p class="muted">Marque a lição em que você está: a professora e as conversas usam esse nível. Cada lição aponta para a unidade de frases do app que mais ajuda.</p></div>
  ${files.map(f => `<section class="stack"><div class="file-h"><span class="n num">${String(f).padStart(2, '0')}</span><span class="eyebrow">File ${f}</span></div>
    ${TRAIL.filter(l => l.file === f).map(l => `<button class="lesson ${l.k || ''} ${l.id === S.profile.lessonId ? 'here' : ''}" data-go="lesson" data-p='${JSON.stringify({id:l.id})}'><span class="code">${l.id}</span><span class="grow"><b>${esc(l.t)}</b><span>${esc(l.g)} · ${esc(l.v)}</span></span></button>`).join('')}
  </section>`).join('')}`);
};
const lessonLocal = id => LS.json('fluxo.lx.' + id, null);
const lessonStore = (id, d) => { LS.setJSON('fluxo.lx.' + id, d); Sync.putLesson(id, d); };
VIEWS.lesson = async ({id}) => {
  const L = lessonById(id); const u = coreById(L.u);
  V$(`<div class="stack">
    <div class="row"><span class="code">${L.id}</span><div class="grow"><p class="eyebrow">File ${L.file}${L.k === 'pe' ? ' · Practical English' : L.k === 'rv' ? ' · Revisão' : ''}</p><h2>${esc(L.t)}</h2></div></div>
    <div class="panel small stack"><div><b>Gramática:</b> ${esc(L.g)}</div><div><b>Vocabulário:</b> ${esc(L.v)}</div><div><b>Pronúncia:</b> ${esc(L.p)}</div></div>
    ${S.profile.lessonId !== L.id ? `<button class="btn sm" id="setHere">${ico('target')}Estou nesta lição no livro</button>` : `<span class="tag">Sua lição atual</span>`}
  </div>
  <button class="lesson" data-go="unit" data-p='${JSON.stringify({id:u.id})}'><span class="code">${u.id.slice(1)}</span><span class="grow"><b>Frases do app para esta lição</b><span>${esc(u.title)} · sem internet</span></span>${ico('arrow')}</button>
  <div id="lbody"></div>`);
  const sh = $('#setHere'); if (sh) sh.onclick = () => { S.profile.lessonId = L.id; save(); toast('Lição atual: ' + L.id); render(); };
  const body = $('#lbody');
  let data = lessonLocal(L.id);
  if (!data && Sync.lref) { body.innerHTML = `<div class="loading"><div class="spin"></div></div>`; data = await Sync.getLesson(L.id); if (data) LS.setJSON('fluxo.lx.' + L.id, data); }
  if (route.v !== 'lesson' || route.p.id !== id) return;
  if (!data) {
    body.innerHTML = `<section class="card stack"><p class="eyebrow">Exercícios extras com IA</p><p class="muted">A professora explica o ponto de gramática e cria 6 exercícios desta lição. Leva até 1 minuto e fica salvo.</p>${noAIBanner()}<button class="btn primary" id="gen" ${AI.on ? '' : 'disabled'}>Preparar exercícios da ${L.id}</button></section>`;
    const gen = async () => {
      body.innerHTML = `<div class="loading"><div class="spin"></div><p><b>Preparando a ${L.id}</b></p><p class="muted small">Pode levar até um minuto. Se demorar demais, eu cancelo sozinho.</p></div>`;
      try {
        const d = await AI.json(P.lesson(L), {tier:'default', maxTokens:5000});
        if (!d || !Array.isArray(d.practice)) throw {code:'invalid_json'};
        lessonStore(L.id, d);
        if (route.v === 'lesson' && route.p.id === id) renderLesson(L, d, body);
      } catch (e) { if (route.v === 'lesson') body.innerHTML = errBox(e, gen); }
    };
    $('#gen').onclick = gen;
    return;
  }
  renderLesson(L, data, body);
};
function renderLesson(L, d, body){
  body.innerHTML = `<section class="card stack"><p class="eyebrow">Objetivo</p><h3>${md(d.goal)}</h3><p>${md(d.explain)}</p><div class="panel stack">${(d.examples || []).map(x => `<div class="ph-row">${ph(x)}</div>`).join('')}</div></section>
  <section class="stack"><p class="eyebrow">Blocos prontos</p><div class="panel stack">${(d.chunks || []).map((x, k) => `<div class="ph-row">${ph(x)}<button class="icon-btn" data-addc="${k}" title="Guardar na revisão">${ico('plus')}</button></div>`).join('')}</div></section>
  <button class="btn primary lg block" id="lPr">${ico('play')}Fazer os ${(d.practice || []).length} exercícios</button><div id="lpr"></div>`;
  $$('[data-addc]', body).forEach(b => b.onclick = () => { toast(addCard(d.chunks[+b.dataset.addc], 'livro ' + L.id) ? 'Guardado na revisão' : 'Já está na revisão'); save(); });
  $('#lPr').onclick = () => { $('#lPr').remove(); runPractice($('#lpr'), d.practice || [], () => { S.lessons[L.id] = {done:today()}; logHistory('livro', `Exercícios da ${L.id}`, L.t); toast('Lição praticada'); render(); }); };
}

/* ---------- Foto da atividade ---------- */
async function downscale(file, max=1600){
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', .85));
  } catch { return file; }
}
let lastPhoto = null;
VIEWS.photo = () => {
  let files = []; let mode = 'explica';
  V$(`<div><p class="eyebrow">Foto da atividade</p><h1>Mande a foto do exercício</h1><p class="muted">A professora lê a foto, responde, traduz, explica e mostra a leitura. O que estiver ilegível ela avisa, sem inventar.</p></div>
  ${noAIBanner()}
  <section class="card stack">
    <label class="btn primary block" for="phIn">${ico('camera')}Tirar ou escolher foto</label>
    <input type="file" id="phIn" accept="image/*" capture="environment" multiple hidden>
    <div id="phPrev" class="stack"></div>
    <p class="eyebrow">Como responder</p>
    ${seg('phMode', [['explica', 'Resolver e explicar'], ['so', 'Só a resposta']], mode)}
    <label class="f">Dados pessoais para preencher (opcional)<input type="text" id="phData" placeholder="Ex.: moro em Pinheiros, ES"></label>
    <button class="btn water block" id="phGo" disabled>Analisar atividade</button>
  </section>
  <div id="phOut"></div>`);
  bindSeg('#phMode', v => { mode = v; if (lastPhoto) paintPhoto(lastPhoto, mode); });
  $('#phIn').onchange = e => {
    files = Array.from(e.target.files || []).slice(0, 3);
    $('#phPrev').innerHTML = files.map(f => `<img class="photo-prev" alt="Foto da atividade" src="${URL.createObjectURL(f)}">`).join('');
    $('#phGo').disabled = !files.length || !AI.on;
  };
  const run = async () => {
    const out = $('#phOut');
    out.innerHTML = `<div class="loading"><div class="spin"></div><p><b>Lendo a atividade</b></p><p class="small muted">Pode levar até um minuto e meio. Se passar disso, eu cancelo sozinho.</p></div>`;
    try {
      const imgs = await Promise.all(files.map(f => downscale(f)));
      const d = await AI.json(P.photo($('#phData').value.trim()), {tier:'default', images:imgs, timeout:100000});
      lastPhoto = d;
      (d.items || []).forEach(it => it.answer && addCard({en:it.answer, reading:it.reading, pt:it.answer_pt}, 'atividade'));
      logHistory('atividade', 'Foto da atividade', d.objective || '');
      if (route.v === 'photo') paintPhoto(d, mode);
    } catch (e) { if (route.v === 'photo') out.innerHTML = errBox(e, run); }
  };
  $('#phGo').onclick = run;
  if (lastPhoto) paintPhoto(lastPhoto, mode);
};
function paintPhoto(d, mode){
  const out = $('#phOut'); if (!out) return;
  const warn = `${!d.legible || d.illegible ? `<div class="warnbox"><b>Parte ilegível:</b> ${esc(d.illegible || 'algumas partes não puderam ser lidas.')}</div>` : ''}${d.need && d.need.length ? `<div class="warnbox"><b>Para completar, preciso de:</b> ${esc(d.need.join(', '))}</div>` : ''}`;
  if (mode === 'so') {
    const txt = plain(d.clean || (d.items || []).map(i => `${i.n}. ${plain(i.answer)}`).join('\n'));
    out.innerHTML = `<section class="card stack"><p class="eyebrow">Só a resposta</p><pre class="clean" id="cleanTxt">${esc(txt)}</pre><div class="row"><button class="btn primary" id="cpy">${ico('copy')}Copiar</button></div></section>${warn}`;
    $('#cpy').onclick = () => copyText($('#cleanTxt').textContent, $('#cleanTxt'));
    return;
  }
  out.innerHTML = `<section class="stack"><p class="eyebrow">Objetivo</p><p>${md(d.objective)}</p></section>${warn}
  ${(d.items || []).map(i => `<section class="card stack"><div class="row"><span class="code">${esc(i.n)}</span><div class="grow"><p>${md(i.question)}</p><p class="small muted">${md(i.question_pt)}</p></div></div>${ph({en:i.answer, reading:i.reading, pt:i.answer_pt})}${i.why ? `<p class="small">${md(i.why)}</p>` : ''}</section>`).join('')}
  <p class="small muted">As respostas foram guardadas na revisão.</p>`;
}

/* ---------- Diálogos ---------- */
const DLG_PRESETS = ['Check-in no hotel','Imigração no aeroporto','Reunião de obra com o fiscal','Entrevista de emprego','Apresentação na aula','Pedindo um café','Conferência de engenharia'];
let lastDlg = null;
VIEWS.dialog = () => {
  V$(`<div><p class="eyebrow">Diálogos</p><h1>Roteiro para ler, ouvir e ensaiar</h1></div>
  ${noAIBanner()}
  <section class="card stack">
    <div class="row" id="dpre">${DLG_PRESETS.map(p => `<button class="chip" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>
    <label class="f">Cenário<input type="text" id="dScene" placeholder="Ex.: explicar ao fiscal que a vala encheu de água"></label>
    <div class="row nowrap"><label class="f grow">Personagem 1<input type="text" id="dA" value="Jorge"></label><label class="f grow">Personagem 2<input type="text" id="dB" placeholder="Ex.: Receptionist"></label></div>
    <button class="btn primary block" id="dGo" ${AI.on ? '' : 'disabled'}>Criar diálogo</button>
  </section><div id="dOut"></div>`);
  $$('#dpre .chip').forEach(c => c.onclick = () => { $('#dScene').value = c.dataset.p; $$('#dpre .chip').forEach(x => x.setAttribute('aria-pressed', String(x === c))); });
  const run = async () => {
    const scene = $('#dScene').value.trim(); if (!scene) { toast('Escolha ou escreva um cenário'); return; }
    const A = $('#dA').value.trim() || 'Jorge', B = $('#dB').value.trim() || 'Partner';
    const out = $('#dOut'); out.innerHTML = `<div class="loading"><div class="spin"></div><p class="small muted">Escrevendo o diálogo…</p></div>`;
    try {
      const d = await AI.json(P.dialog(scene, A, B), {tier:'default', maxTokens:4000});
      if (!Array.isArray(d.lines) || !d.lines.length) throw {code:'invalid_json'};
      d.A = A; d.B = B; lastDlg = d;
      d.lines.forEach(l => { if (l.who === A) addCard(l, 'diálogo'); }); save();
      logHistory('diálogo', plain(d.title), scene);
      if (route.v === 'dialog') paintDialog(d);
    } catch (e) { if (route.v === 'dialog') out.innerHTML = errBox(e, run); }
  };
  $('#dGo').onclick = run;
  if (lastDlg) paintDialog(lastDlg);
};
function paintDialog(d){
  const out = $('#dOut'); if (!out) return;
  const vs = TTS.variety(); const vA = TTS.pick(), vB = vs.find(v => v !== vA) || vA;
  let playing = false;
  out.innerHTML = `<section class="stack"><p class="eyebrow">${esc(d.setting || '')}</p><h2>${md(d.title)}</h2>
    ${TTS.ok ? `<div class="row"><button class="btn sm water" id="dPlay">${ico('play')}Ouvir tudo</button><button class="btn sm" id="dRole">${ico('mic')}Ensaiar como ${esc(d.A)}</button><button class="btn sm ghost" id="dCopy">${ico('copy')}Copiar</button></div>` : ''}
    <div class="panel stack">${d.lines.map((l, k) => `<div class="dlg-line" data-l="${k}"><span class="who ${l.who === d.A ? 'j' : ''}">${esc(l.who)}</span>${ph(l)}</div>`).join('')}</div>
    ${(d.tips || []).length ? `<div class="note">${d.tips.map(t => esc(t)).join('<br>')}</div>` : ''}</section>`;
  const play = async role => {
    if (playing) { playing = false; TTS.stop(); return; }
    playing = true;
    for (const l of d.lines) {
      if (!playing || route.v !== 'dialog') break;
      const row = out.querySelector(`[data-l="${d.lines.indexOf(l)}"]`); row && row.scrollIntoView({block:'center', behavior:'smooth'});
      if (role && l.who === d.A) { toast('Sua fala: diga em voz alta'); await sleep(2200 + plain(l.en).split(/\s+/).length * 550); }
      else await TTS.speak(l.en, {voice: l.who === d.A ? vA : vB});
      await sleep(350);
    }
    playing = false;
  };
  const pb = $('#dPlay'); if (pb) pb.onclick = () => play(false);
  const rb = $('#dRole'); if (rb) rb.onclick = () => play(true);
  const cb = $('#dCopy'); if (cb) cb.onclick = () => copyText(`${plain(d.title)}\n\n` + d.lines.map(l => `${l.who}: ${plain(l.en)}`).join('\n'));
  onLeave(() => { playing = false; });
}

/* ============================================================
   Progresso
   ============================================================ */
VIEWS.prog = () => {
  const days = Array.from({length:7}, (_, k) => addDays(today(), k - 6));
  const mins = days.map(d => Math.round((S.stats.days[d] || {}).min || 0));
  const max = Math.max(10, ...mins);
  const tot7 = mins.reduce((a, b) => a + b, 0);
  const said7 = days.reduce((a, d) => a + ((S.stats.days[d] || {}).said || 0), 0);
  const errs = S.errors.slice().sort((a, b) => b.n - a.n).slice(0, 8);
  V$(`<div><p class="eyebrow">Progresso</p><h1>Como você está indo</h1></div>
  <div class="statrow"><div class="stat"><b>${streak()}</b><span>dias seguidos</span></div><div class="stat"><b>${tot7}</b><span>min em 7 dias</span></div><div class="stat"><b>${learnedCount()}</b><span>frases firmes</span></div></div>
  <section class="card stack"><div class="between"><p class="eyebrow">Minutos por dia</p><span class="small muted">${said7} frases faladas na semana</span></div>
    <div class="bars">${days.map((d, k) => `<div><em>${mins[k] || ''}</em><i class="${mins[k] ? '' : 'zero'}" style="height:${Math.max(2, mins[k] / max * 70)}px"></i><span>${new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', {weekday:'short'}).slice(0, 3)}</span></div>`).join('')}</div>
    <p class="small muted">Meta sugerida: ${S.profile.minutes || 20} min por dia, todos os dias.</p></section>
  <section class="card stack"><p class="eyebrow">Unidades de frases</p>${CORE.map(u => { const p = unitProgress(u.id); return `<div class="stack-s"><div class="between small"><span>${esc(u.title)}</span><span class="num muted">${p.k}/${p.n}</span></div><div class="meter"><i style="width:${p.pct}%"></i></div></div>`; }).join('')}</section>
  <section class="card stack"><p class="eyebrow">Ouvido (últimas 20 tentativas)</p>${SOUNDS.map(s => { const r = (S.stats.sounds[s.id] || {}).recent || []; const p = r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length * 100) : null; return `<div class="kv"><span>${esc(s.name)}</span><b>${p == null ? '—' : p + '%'}</b></div>`; }).join('')}</section>
  <section class="card stack"><p class="eyebrow">Erros que mais se repetem</p>${errs.length ? errs.map(e => `<div class="stack-s">${e.wrong ? `<p class="small muted" style="text-decoration:line-through">${esc(e.wrong)}</p>` : ''}${ph({en:e.right, reading:e.reading, pt:e.pt}, {slow:false})}<p class="tiny muted">${e.n}× · ${md(e.why || '')}</p></div>`).join('') : '<p class="small muted">Ainda sem erros registrados. Eles aparecem quando você erra um exercício ou conversa com a professora.</p>'}${errs.length ? `<button class="btn primary" data-go="drill" data-p='{"k":"fix","n":10}'>${ico('refresh')}Treinar esses erros</button>` : ''}</section>
  <section class="card stack"><p class="eyebrow">Histórico</p>${S.history.length ? `<div class="list">${S.history.slice(0, 25).map(h => `<div class="stack-s"><div class="between"><b class="small">${esc(h.title)}</b><span class="tiny muted">${fmtDate(h.d)}</span></div>${h.detail ? `<span class="tiny muted">${esc(h.detail)}</span>` : ''}</div>`).join('')}</div>` : '<p class="small muted">Vazio por enquanto.</p>'}</section>
  <div class="row"><button class="btn" data-go="diag">${ico('target')}Diagnóstico do app</button><button class="btn" data-go="settings">${ico('gear')}Ajustes</button></div>`);
};

/* Diagnóstico: o que aconteceu com a IA, sem mostrar a chave */
function keyMask(){
  const k = getKey(); if (!k) return 'nenhuma';
  const kind = keyKind(k);
  if (kind === 'notapi') return `${k.slice(0, 10)}… (${k.length} caracteres) — NÃO é chave de API`;
  return `${k.slice(0, 4)}… (${k.length} caracteres) — ${kind === 'google' ? 'Google' : kind === 'anthropic' ? 'Anthropic' : 'formato desconhecido'}`;
}
function diagText(){
  const u = S.stats.usage[today()] || {};
  return [`Fluxo Inglês — diagnóstico ${new Date().toLocaleString('pt-BR')}`,
    `Motor principal: ${AI.primary() ? ENG_NAME[AI.primary()] : 'nenhum'} · IA do PC: ${S.profile.local || 'desligada'}`,
    `Chave: ${keyMask()}`,
    `Pedidos hoje: ${u.calls || 0}`,
    `Limites Google: ${Object.entries(GEM.cool).filter(([, t]) => t > Date.now()).map(([m, t]) => `${m} até ${fmtTime(t)}`).join(', ') || 'nenhum'}`,
    `Voz: ${TTS.ok ? TTS.voices.length + ' vozes em inglês' : 'sem voz'} · Microfone: ${STT.Ctor ? (STT.blocked ? 'bloqueado' : 'disponível') : 'sem reconhecimento'} · Online: ${navigator.onLine}`,
    '', ...Diag.items.slice(0, 40).map(x => `${new Date(x.at).toLocaleString('pt-BR')} ${x.eng} ${x.ok ? 'ok' : 'ERRO ' + x.code} ${x.model || ''} ${x.ms != null ? x.ms + 'ms' : ''} ${x.msg || ''}`)].join('\n');
}
VIEWS.diag = () => {
  const u = S.stats.usage[today()] || {};
  const cools = Object.entries(GEM.cool).filter(([, t]) => t > Date.now());
  V$(`<div><p class="eyebrow">Diagnóstico</p><h1>O que está acontecendo</h1><p class="muted">Cada pedido à IA fica registrado aqui, com o tempo e o erro. A chave nunca aparece inteira.</p></div>
  <section class="card stack">
    <div class="kv"><span>Motor principal</span><b>${AI.primary() ? esc(ENG_NAME[AI.primary()]) : 'nenhum'}</b></div>
    <div class="kv"><span>IA do computador</span><b>${S.profile.local ? esc(ENG_NAME[S.profile.local]) : 'desligada'}</b></div>
    <div class="kv"><span>Chave salva</span><b class="small">${esc(keyMask())}</b></div>
    <div class="kv"><span>Pedidos hoje</span><b>${u.calls || 0}${AI.primary() === 'google' ? ' de ~500' : ''}</b></div>
    <div class="kv"><span>Limites do Google</span><b class="small">${cools.length ? cools.map(([m, t]) => `${esc(m)} até ${fmtTime(t)}`).join('<br>') : 'nenhum'}</b></div>
    <div class="kv"><span>Voz / microfone</span><b class="small">${TTS.ok ? TTS.voices.length + ' vozes' : 'sem voz'} · ${STT.Ctor ? (STT.blocked ? 'bloqueado' : 'ok') : 'sem reconhecimento'}</b></div>
    <div class="row"><button class="btn primary sm" id="dgTest" ${AI.on ? '' : 'disabled'}>Testar a IA agora</button>${cools.length ? `<button class="btn sm" id="dgCool">Tentar de novo os modelos em limite</button>` : ''}<button class="btn sm" id="dgCopy">${ico('copy')}Copiar diagnóstico</button><button class="btn sm ghost" id="dgClear">Limpar registro</button></div>
    <div id="dgOut"></div>
  </section>
  <section class="stack"><p class="eyebrow">Últimos pedidos</p><div class="loglist">${Diag.items.length ? Diag.items.map(x => `<div class="${x.ok ? '' : 'bad'}">${new Date(x.at).toLocaleString('pt-BR', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit'})} · ${esc(x.eng)} · ${x.ok ? 'ok' : 'ERRO ' + esc(x.code)}${x.model ? ' · ' + esc(x.model) : ''}${x.ms != null ? ' · ' + (x.ms / 1000).toFixed(1) + ' s' : ''}${x.msg ? ' · ' + esc(x.msg) : ''}</div>`).join('') : '<div>Nenhum pedido registrado.</div>'}</div></section>`);
  const t = $('#dgTest'); if (t) t.onclick = async () => {
    t.disabled = true; $('#dgOut').innerHTML = `<div class="loading"><div class="spin"></div></div>`;
    const t0 = Date.now();
    try { const d = await AI.json('[[TIPO:TESTE]] Responda SOMENTE com o JSON {"ok":true,"hello":"uma saudação curta em inglês"}', {tier:'quick'}); $('#dgOut').innerHTML = `<div class="okbox">Funcionando (${((Date.now() - t0) / 1000).toFixed(1)} s, ${esc(AI.lastModel)}): ${esc(d.hello || '')}</div>`; }
    catch (e) { $('#dgOut').innerHTML = errBox(e); }
    setTimeout(() => { if (route.v === 'diag') render(); }, 2500);
  };
  const c = $('#dgCool'); if (c) c.onclick = () => { GEM.cool = {}; LS.setJSON('fluxo.gcool', {}); AI.setSt('idle'); toast('Limites zerados neste aparelho'); render(); };
  $('#dgCopy').onclick = () => copyText(diagText());
  $('#dgClear').onclick = () => { Diag.clear(); render(); };
};

/* ============================================================
   Ajustes
   ============================================================ */
function originsForOllama(){ const o = new Set(['https://jorgejtonon.github.io']); if (/^https:/.test(location.origin)) o.add(location.origin); return [...o].join(','); }
function ollamaBat(){
  const o = originsForOllama();
  return ['@echo off', 'chcp 65001 >nul', 'title Fluxo Ingles - IA no computador',
    'echo ==================================================', 'echo  Fluxo Ingles: ligar a IA do computador (Ollama)', 'echo ==================================================',
    'where ollama >nul 2>nul', 'if errorlevel 1 (', '  echo O Ollama ainda nao esta instalado.', '  echo Vou abrir a pagina de download. Instale e rode este arquivo de novo.', '  start https://ollama.com/download', '  pause', '  exit /b', ')',
    'echo Liberando o Fluxo para conversar com o Ollama...', `setx OLLAMA_ORIGINS "${o}" >nul`, `set OLLAMA_ORIGINS=${o}`,
    'taskkill /IM "ollama app.exe" /F >nul 2>nul', 'taskkill /IM "ollama.exe" /F >nul 2>nul', 'timeout /t 2 /nobreak >nul',
    'if exist "%LOCALAPPDATA%\\Programs\\Ollama\\ollama app.exe" (', '  start "" "%LOCALAPPDATA%\\Programs\\Ollama\\ollama app.exe"', ') else (', '  start "Ollama" /min ollama serve', ')',
    'timeout /t 5 /nobreak >nul', 'echo Baixando o modelo gemma3:4b (cerca de 3 GB, so na primeira vez)...', 'ollama pull gemma3:4b',
    'echo.', 'echo Pronto. Volte ao Fluxo, em Ajustes, e toque em "Procurar IA neste computador".', 'pause', ''].join('\r\n');
}
async function testEngine(kind){
  const p = '[[TIPO:TESTE]] Responda SOMENTE com o JSON {"ok":true,"hello":"uma saudação curta em inglês para o Jorge"}';
  const tm = withTimeout(kind === 'ollama' ? 150000 : kind === 'chrome' ? 120000 : 30000);
  const t0 = Date.now();
  try {
    const o = {tier:'quick', signal:tm.signal};
    const d = kind === 'google' ? await geminiCall(p, o) : kind === 'anthropic' ? await anthropicCall(p, o) : kind === 'chrome' ? await Nano.call(p, o) : await Olla.call(p, o);
    Diag.add({eng:kind, ok:true, ms:Date.now() - t0, model:AI.lastModel, tier:'teste'});
    return d;
  } catch (e0) {
    let e = e0 && e0.code ? e0 : {code:'network'};
    if (e.code === 'cancelled' && tm.st.timedOut) e = {code:'timeout'};
    Diag.add({eng:kind, ok:false, code:e.code, ms:Date.now() - t0, model:e.model || '', tier:'teste'});
    throw e;
  } finally { tm.done(); }
}
function keyCardHTML(){
  const k = getKey(), kind = keyKind(k);
  return `<section class="card stack" id="keyCard">
    <p class="eyebrow">Professora (IA) para conversa e correção</p>
    ${AI.sample ? '<div class="okbox">Você abriu o Fluxo dentro do Claude: a professora usa a sua conta do Claude. Não precisa de chave.</div>' : ''}
    ${kind === 'notapi' ? `<div class="errbox stack"><p>${esc(ERRMSG.notapi)}</p><div><button class="btn sm" id="kDelBad">Remover esta chave</button></div></div>` : ''}
    ${k && kind !== 'notapi' ? `<p class="small"><b>Chave salva:</b> ${esc(keyMask())}</p>` : ''}
    <p class="small"><b>Google Gemini · grátis, sem cartão</b></p>
    <ol class="olist small">
      <li>Abra o <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> com a sua conta Google.</li>
      <li>Toque em <b>Create API key</b> (ou copie a que já aparece na lista).</li>
      <li>Cole abaixo. A chave fica só neste aparelho; repita no celular e no computador.</li>
    </ol>
    <label class="f">Chave de API<input type="password" id="kIn" placeholder="Cole a chave (Google começa com AIza)" autocomplete="off" spellcheck="false"></label>
    <details><summary class="small muted">Avançado</summary>
      <p class="small muted" style="margin-top:8px">Também aceita chave paga da Anthropic (começa com sk-ant-api). O código que começa com sk-ant-usr é de login e não funciona.</p>
      <label class="f" style="margin-top:8px">Modelo do Google (opcional)<input type="text" id="gmIn" value="${esc(getGModel())}" placeholder="automático: Flash-Lite primeiro" autocomplete="off"></label>
    </details>
    <div class="row"><button class="btn primary" id="kGo">Testar e salvar</button>${k ? '<button class="btn ghost" id="kDel">Remover chave</button>' : ''}</div>
    <div id="kOut"></div>
  </section>`;
}
function bindKeyCard(){
  const del = () => { setKey(''); AI.setSt('idle'); toast('Chave removida deste aparelho'); render(); };
  if ($('#kDel')) $('#kDel').onclick = del;
  if ($('#kDelBad')) $('#kDelBad').onclick = del;
  $('#kGo').onclick = async () => {
    const b = $('#kGo'); const k = $('#kIn').value.trim().replace(/\s+/g, ''); setGModel($('#gmIn').value.trim());
    const kind = keyKind(k);
    if (!k) { if (getKey() && keyKind() !== 'notapi') { /* só testar a salva */ } else { $('#kOut').innerHTML = `<p class="errbox">Cole a chave primeiro.</p>`; return; } }
    else if (kind === 'notapi') { $('#kOut').innerHTML = `<p class="errbox">${esc(ERRMSG.notapi)}</p>`; return; }
    else if (kind === 'short') { $('#kOut').innerHTML = `<p class="errbox">Chave curta demais. Copie a chave inteira (a do Google tem 39 caracteres e começa com AIza).</p>`; return; }
    const prev = getKey(); if (k) setKey(k);
    b.disabled = true; $('#kOut').innerHTML = `<div class="loading"><div class="spin"></div><p class="small muted">Testando a chave (até 30 s)…</p></div>`;
    try {
      const d = await testEngine(keyKind());
      AI.setSt('ok', '', keyKind());
      $('#kOut').innerHTML = `<div class="feedback good"><b>Professora conectada pelo ${keyKind() === 'google' ? 'Google Gemini' : 'Anthropic'}.</b><span>${esc(d.hello || '')}</span></div>`;
      $('#kIn').value = ''; toast('Professora conectada'); setTimeout(() => { if (route.v === 'settings') render(); }, 1500);
    } catch (e) {
      if (['bad_key','region','no_credit','workspace'].includes(e.code)) { setKey(prev && keyKind(prev) !== 'notapi' && prev !== k ? prev : ''); }
      AI.setSt(e.code === 'quota' ? 'wait' : 'bad', e.code);
      $('#kOut').innerHTML = errBox(e); b.disabled = false;
    }
  };
}
async function detectLocal(out){
  out.innerHTML = `<div class="loading"><div class="spin"></div><p class="small muted">Procurando a IA do Chrome e o Ollama… o navegador pode pedir permissão para acessar a rede local: aceite.</p></div>`;
  const [nano, tags] = await Promise.all([Nano.availability(), Olla.tags(4000)]);
  if (route.v !== 'settings') return;
  const chrome = {
    unsupported:'Este navegador não tem IA embutida. Precisa do Google Chrome atualizado no computador (não funciona no celular).',
    unavailable:'O Chrome diz que este computador não atende aos requisitos (cerca de 22 GB livres no disco e placa de vídeo ou memória suficientes).',
    downloadable:'Disponível para baixar (alguns GB, uma vez só).', downloading:'Baixando o modelo…', available:'Pronta para usar.'
  }[nano] || 'Não foi possível verificar.';
  out.innerHTML = `<div class="stack">
    <div class="panel stack"><b>IA do Chrome (Gemini Nano)</b><p class="small">${esc(chrome)}</p>
      ${nano === 'downloadable' || nano === 'downloading' ? `<button class="btn sm primary" id="lcDl">Baixar e usar</button>` : nano === 'available' ? `<button class="btn sm primary" id="lcUse">Usar a IA do Chrome</button>` : ''}
      <p class="tiny muted">Modelo pequeno: a documentação do Google cita inglês, espanhol e japonês. As explicações em português podem sair fracas.</p></div>
    <div class="panel stack"><b>Ollama</b>
      ${tags && tags.length ? `<p class="small">Encontrado, com ${tags.length} modelo(s).</p><label class="f">Modelo<select id="olModel">${tags.map(t => `<option ${t === Olla.model ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label><button class="btn sm primary" id="olUse">Usar o Ollama</button>`
        : tags ? `<p class="small">O Ollama respondeu, mas não tem nenhum modelo. Rode o arquivo de configuração abaixo.</p>`
        : `<p class="small">Não encontrei o Ollama neste computador (ou ele ainda não libera o Fluxo).</p>`}
      <ol class="olist small"><li>Instale o Ollama: <a href="https://ollama.com/download" target="_blank" rel="noopener">ollama.com/download</a>.</li><li>Baixe e dê dois cliques no arquivo abaixo. Ele libera o Fluxo e baixa um modelo de ~3 GB.</li><li>Volte aqui e toque em Procurar de novo.</li></ol>
      <button class="btn sm" id="olBat">${ico('arrow')}Baixar arquivo de configuração (.bat)</button>
      <p class="tiny muted">Precisa de uns 8 GB de memória. Com placa de vídeo fica rápido; só com processador, cada resposta pode levar de 20 s a 1 min.</p></div>
  </div>`;
  const use = async (kind, label) => {
    S.profile.local = kind; save(); AI.paint();
    out.insertAdjacentHTML('beforeend', `<div class="loading" id="lcT"><div class="spin"></div><p class="small muted">Testando ${label}… a primeira resposta pode demorar.</p></div>`);
    try { const d = await testEngine(kind); $('#lcT').outerHTML = `<div class="okbox">${esc(label)} funcionando: ${esc(d.hello || '')}</div>`; toast(label + ' ligada'); }
    catch (e) { const el = $('#lcT'); if (el) el.outerHTML = errBox(e); }
  };
  const dl = $('#lcDl'); if (dl) dl.onclick = async () => {
    dl.disabled = true; dl.textContent = 'Baixando… 0%';
    try { await Nano.ready(p => { dl.textContent = `Baixando… ${Math.round((p || 0) * 100)}%`; }); use('chrome', 'IA do Chrome'); }
    catch { dl.textContent = 'Não foi possível baixar agora'; }
  };
  const lu = $('#lcUse'); if (lu) lu.onclick = () => use('chrome', 'IA do Chrome');
  const ou = $('#olUse'); if (ou) ou.onclick = () => { LS.set('fluxo.ollamaModel', $('#olModel').value); use('ollama', 'Ollama'); };
  $('#olBat').onclick = () => downloadText('fluxo-ligar-ia-no-pc.bat', ollamaBat(), 'application/octet-stream');
}
VIEWS.settings = () => {
  const vs = TTS.voices;
  V$(`<div><p class="eyebrow">Ajustes</p><h1>Do seu jeito</h1></div>
  ${keyCardHTML()}
  ${window.claude && window.claude.use ? '' : `<section class="card stack"><p class="eyebrow">IA neste computador (opcional)</p>
    <p class="small muted">Entra quando a principal falhar ou estiver sem limite. Só funciona no computador, não no celular.</p>
    ${S.profile.local ? `<div class="okbox between"><span>Ligada: ${esc(ENG_NAME[S.profile.local])}${S.profile.local === 'ollama' && Olla.model ? ' · ' + esc(Olla.model) : ''}</span><button class="btn sm" id="lcOff">Desligar</button></div>` : ''}
    <button class="btn" id="lcFind">${ico('search')}Procurar IA neste computador</button><div id="lcOut"></div></section>`}
  <section class="card stack"><p class="eyebrow">Treino do dia</p>
    <div class="between"><span class="small">Tempo</span>${seg('sMin', [[10, '10'], [20, '20'], [30, '30 min']], S.profile.minutes)}</div>
    <div class="between"><span class="small">Frases novas por dia</span>${seg('sNew', [[3, '3'], [6, '6'], [8, '8']], S.profile.newPerDay)}</div>
    <label class="f">Unidade em foco<select id="sUnit">${CORE.map(u => `<option value="${u.id}" ${u.id === S.learn.unit ? 'selected' : ''}>${u.id.slice(1)} · ${esc(u.title)}</option>`).join('')}</select></label>
    <label class="f">Lição atual do livro<select id="sLesson">${TRAIL.map(l => `<option value="${l.id}" ${l.id === S.profile.lessonId ? 'selected' : ''}>${l.id} · ${esc(l.t)}</option>`).join('')}</select></label>
  </section>
  <section class="card stack"><p class="eyebrow">Voz</p>
    ${vs.length ? `<label class="f">Voz em inglês<select id="sVoice"><option value="">Automática</option>${vs.map(v => `<option ${v.name === S.profile.voice ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>` : `<p class="small muted">${TTS.ok ? 'Carregando vozes…' : 'Sem voz neste aparelho.'}</p>`}
    <div class="between"><span class="small">Velocidade</span>${seg('sRate', [['normal', 'Normal'], ['slow', 'Mais lenta']], S.profile.rate)}</div>
    <button class="btn sm" data-say="${enc("Hi Jorge! Let's practice English today.")}">${ico('speaker')}Testar voz</button>
  </section>
  <section class="card stack"><p class="eyebrow">Professora</p>${modePicker()}${seg('sPt', [['apoio', 'Com tradução'], ['imersao', 'Só inglês']], S.profile.pt)}
    <div class="stack-s"><span class="small">Quando eu errar um exercício, a professora explica:</span>${seg('sExp', [['auto', 'Sempre, na hora'], ['ask', 'Só quando eu pedir']], S.profile.explain || 'auto')}<span class="tiny muted">A explicação do próprio app (sem internet) aparece sempre.</span></div></section>
  <section class="card stack"><p class="eyebrow">Aparência</p>${seg('sTheme', [['auto', 'Automática'], ['light', 'Clara'], ['dark', 'Escura']], S.profile.theme)}${installBtn()}</section>
  <section class="card stack"><p class="eyebrow">Backup do progresso</p>
    <p class="small muted">O progresso fica neste aparelho. Para levar ao outro (celular ↔ computador), baixe aqui e restaure lá.</p>
    <div class="row"><button class="btn sm" id="bDown">Baixar backup</button><button class="btn sm" id="bCopy">${ico('copy')}Copiar backup</button><label class="btn sm" for="bFile">Restaurar de arquivo</label><input type="file" id="bFile" accept=".json,application/json" hidden></div>
    <details><summary class="small muted">Colar backup</summary><textarea id="bPaste" placeholder="Cole aqui o texto do backup" style="margin-top:8px"></textarea><button class="btn sm" id="bRest" style="margin-top:8px">Restaurar</button></details>
  </section>
  <section class="stack"><button class="btn ghost" id="bReset">Apagar todo o progresso</button><p class="tiny muted center">Fluxo Inglês v2 · ${esc(String(window.FLUXO_VERSION || 'dev'))}</p></section>`);
  bindKeyCard();
  if ($('#lcFind')) $('#lcFind').onclick = () => detectLocal($('#lcOut'));
  const off = $('#lcOff'); if (off) off.onclick = () => { S.profile.local = ''; save(); AI.paint(); render(); };
  bindSeg('#sMin', v => { S.profile.minutes = +v; save(); });
  bindSeg('#sNew', v => { S.profile.newPerDay = +v; save(); });
  $('#sUnit').onchange = e => { S.learn.unit = e.target.value; save(); toast('Unidade em foco alterada'); };
  $('#sLesson').onchange = e => { S.profile.lessonId = e.target.value; save(); toast('Lição atual: ' + e.target.value); };
  const sv = $('#sVoice'); if (sv) sv.onchange = e => { S.profile.voice = e.target.value; save(); TTS.speak("Hi Jorge! Let's practice English today."); };
  bindSeg('#sRate', v => { S.profile.rate = v; save(); });
  bindModePicker(); bindSeg('#sPt', v => { S.profile.pt = v; save(); });
  bindSeg('#sExp', v => { S.profile.explain = v; save(); });
  bindSeg('#sTheme', v => { S.profile.theme = v; save(); applyTheme(); });
  bindInstall();
  const backup = () => JSON.stringify({app:'fluxo-ingles', at:new Date().toISOString(), state:S});
  $('#bDown').onclick = () => downloadText(`fluxo-backup-${today()}.json`, backup(), 'application/json');
  $('#bCopy').onclick = () => copyText(backup());
  const restore = txt => {
    try {
      const o = JSON.parse(txt); const st = o.state || o;
      if (!st || typeof st !== 'object' || !st.profile) throw 0;
      const next = st.v === 2 ? merge(defaults(), st) : fromV1(st);
      confirmSheet('Trocar o progresso deste aparelho pelo do backup?', 'Restaurar', () => { S = next; S.updatedAt = Date.now(); save(); applyTheme(); toast('Backup restaurado'); go('home'); });
    } catch { toast('Esse texto não é um backup do Fluxo'); }
  };
  $('#bRest').onclick = () => restore($('#bPaste').value);
  $('#bFile').onchange = async e => { const f = e.target.files && e.target.files[0]; if (f) restore(await f.text()); };
  $('#bReset').onclick = () => confirmSheet('Apagar todo o progresso? Frases, erros e histórico serão perdidos.', 'Apagar', () => { const name = S.profile.name; S = defaults(); S.profile.name = name; S.profile.onboarded = true; save(); toast('Progresso apagado'); go('home'); });
};

/* ============================================================
   Início
   ============================================================ */
document.addEventListener('click', e => {
  const s = e.target.closest('[data-say]');
  if (s) { TTS.speak(decodeURIComponent(s.dataset.say), {slow: !!s.dataset.slow}); return; }
  const t = e.target.closest('[data-tab]'); if (t) { go(t.dataset.tab); return; }
  const g = e.target.closest('[data-go]'); if (g && !g.disabled) { let p = {}; try { p = g.dataset.p ? JSON.parse(g.dataset.p) : {}; } catch {} go(g.dataset.go, p); return; }
});
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => Activity.ping(), {capture:true, passive:true}));
document.addEventListener('focusin', e => { if (e.target.closest('.composer')) document.body.classList.add('typing'); });
document.addEventListener('focusout', e => { if (e.target.closest('.composer')) setTimeout(() => { if (!(document.activeElement && document.activeElement.closest('.composer'))) document.body.classList.remove('typing'); }, 120); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { Activity.last = 0; save(); } });
window.addEventListener('online', () => AI.paint());
$('#backBtn').onclick = back;
$('#setBtn').onclick = () => go('settings');
$('#engine').onclick = () => go('diag');
applyTheme();
TTS.init();
route = {v: S.profile.onboarded ? 'home' : 'welcome', p:{}};
render();
AI.init().then(() => { if (['home','talk','train','settings','diag','photo','dialog','ask'].includes(route.v)) render(); });
Sync.init();
