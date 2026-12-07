"""Gera a versão instalável (PWA) a partir de fluxo-ingles.html, a mesma fonte do artefato."""
import re, pathlib, json
import hashlib
root = pathlib.Path(__file__).parent  # pasta fonte/

# 1) Monta a fonte única (a mesma do artefato no Claude) a partir das partes
partes = root / 'partes'
SHELL = """<header class="top"><div class="top-in gutter">
  <button class="icon-btn" id="backBtn" aria-label="Voltar" hidden></button>
  <div class="brand" id="brand"></div>
  <div class="grow"></div>
  <button class="engine" id="engine" data-s="wait" type="button" aria-label="Estado da IA"><i></i><span>Conectando</span></button>
  <button class="icon-btn" id="setBtn" aria-label="Ajustes"></button>
</div></header>
<main class="gutter" id="main"><div class="view" id="view"></div></main>
<nav class="tabs" aria-label="Seções"><div class="tabs-in" id="tabs"></div></nav>
<div id="toast" role="status" aria-live="polite"></div>
"""
js = '\n'.join((partes / n).read_text() for n in ['2-conteudo.js', '3-motor.js', '4-sessao.js', '5-telas.js'])
ver = hashlib.sha1(((partes / '1-cabeca.html').read_text() + js).encode()).hexdigest()[:8]
js = js.replace('"use strict";', '"use strict";\nwindow.FLUXO_VERSION = "' + ver + '";', 1)
src = (partes / '1-cabeca.html').read_text().rstrip() + '\n' + SHELL + '\n<script>\n' + js.strip() + '\n</script>\n'
(root / 'fluxo-ingles.html').write_text(src)

cut = src.index('<header class="top">')
head_part, body_part = src[:cut], src[cut:]
head_part = head_part.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
version = __import__('hashlib').sha1(src.encode()).hexdigest()[:8]
html = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#F2F5F7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0C1620" media="(prefers-color-scheme: dark)">
<meta name="description" content="Fluxo: treino diário de inglês para adulto iniciante — revisão espaçada, frases prontas, ouvido, ditado, conversa com correção e fluência.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Fluxo">
<style>:root{{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}}body{{margin:0;font:14px system-ui,sans-serif}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
{head_part.strip()}
</head>
<body>
{body_part.strip()}
<script>
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {{
  addEventListener('load', () => navigator.serviceWorker.register('sw.js?v={version}').catch(() => {{}}));
}}
</script>
</body>
</html>
'''
out = root.parent
(out / 'index.html').write_text(html)
manifest = {
  "name": "Fluxo Inglês", "short_name": "Fluxo", "lang": "pt-BR",
  "description": "Treino diário de inglês: revisão espaçada, frases prontas, ouvido, ditado, conversa com correção e fluência.",
  "start_url": "./", "scope": "./", "display": "standalone", "orientation": "portrait",
  "background_color": "#F2F5F7", "theme_color": "#132A3F",
  "icons": [
    {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
    {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
    {"src": "icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}
  ]
}
(out / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
sw = f'''// Fluxo: o treino do dia funciona sem internet. A professora (IA) precisa de internet ou da IA do computador.
const V = 'fluxo-{version}', FONTS = 'fluxo-fonts';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];
self.addEventListener('install', e => {{ e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); }});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
}});
self.addEventListener('fetch', e => {{
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.hostname !== location.hostname && !/fonts\\.(googleapis|gstatic)\\.com$/.test(u.hostname)) return;
  if (u.origin === location.origin) {{
    if (req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html')) {{
      e.respondWith(fetch(req).then(r => {{ const cp = r.clone(); caches.open(V).then(c => c.put('./index.html', cp)); return r; }})
        .catch(() => caches.match('./index.html')));
      return;
    }}
    e.respondWith(caches.match(req, {{ignoreSearch: true}}).then(r => r || fetch(req)));
    return;
  }}
  if (/fonts\\.(googleapis|gstatic)\\.com$/.test(u.hostname)) {{
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {{ const cp = res.clone(); caches.open(FONTS).then(c => c.put(req, cp)); return res; }})));
  }}
}});
'''
(out / 'sw.js').write_text(sw)
(out / '.nojekyll').write_text('')
(out / 'README.md').write_text('''# Fluxo Inglês

App pessoal de inglês do Jorge Tonon, para adulto iniciante que precisa falar rápido.

**Treino de hoje (um botão):** revisão espaçada (lembrar antes de ver), frases novas inteiras com repetição em voz alta, ouvido com pares de sons difíceis para brasileiros, ditado, conversa com a professora (pista antes da resposta) e fluência 4/3/2. Tudo, menos a conversa, funciona sem internet e sem IA.

- Abra no Chrome do Android e toque em **Instalar o app**.
- IA: abra pelo Claude (usa a sua conta) ou cole uma chave grátis do Google Gemini em Ajustes (fica só no aparelho, nunca neste repositório). Opcional: IA no próprio computador (IA do Chrome ou Ollama).
- Toda chamada à IA tem tempo máximo, troca de modelo no limite grátis e registro em **Progresso → Diagnóstico**.
- Backup: **Ajustes → Backup do progresso**.

Fonte: `fonte/partes/` (cabeçalho, conteúdo, motor, sessão e telas). `python3 fonte/build_pwa.py` monta `fonte/fluxo-ingles.html` (artefato) e esta pasta (PWA).
''')
print('built', version)
