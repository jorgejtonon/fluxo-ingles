# Fluxo Inglês

App pessoal de inglês do Jorge Tonon, para adulto iniciante que precisa falar rápido.

**Treino de hoje (um botão):** revisão espaçada (lembrar antes de ver), frases novas inteiras com repetição em voz alta, ouvido com pares de sons difíceis para brasileiros, ditado, conversa com a professora (pista antes da resposta) e fluência 4/3/2. Tudo, menos a conversa, funciona sem internet e sem IA.

- Abra no Chrome do Android e toque em **Instalar o app**.
- IA: abra pelo Claude (usa a sua conta) ou cole uma chave grátis do Google Gemini em Ajustes (fica só no aparelho, nunca neste repositório). Opcional: IA no próprio computador (IA do Chrome ou Ollama).
- Toda chamada à IA tem tempo máximo, troca de modelo no limite grátis e registro em **Progresso → Diagnóstico**.
- Backup: **Ajustes → Backup do progresso**.

Fonte: `fonte/partes/` (cabeçalho, conteúdo, motor, sessão e telas). `python3 fonte/build_pwa.py` monta `fonte/fluxo-ingles.html` (artefato) e esta pasta (PWA).
