# Desktop do Plantão — UPA Rocinha (protótipo v0.1)

## O que tem aqui
- `desktop.html/.css/.js`  → área de trabalho virtual: login, atalhos dos sistemas, agenda por perfil e medidor de navegação livre.
- `background.js`, `limiter.js` → extensão que conta o tempo em sites extras (30 min) e bloqueia por 30 min.
- `blocked.html/.js` → tela de "Pausa de foco" (contagem regressiva + liberação por PIN do supervisor).
- `config.js` → **único arquivo para editar**: limites, sites de trabalho liberados, atalhos, PIN, usuários de teste.

## Regras implementadas
1. Sites da lista `ALLOW_DOMAINS` (trabalho) nunca contam tempo e nunca são bloqueados.
2. Qualquer outro site conta tempo **só quando está na aba ativa, com a janela em foco e com uso** (mouse/teclado, ou som tocando — vídeo conta).
3. Chegou em 30 min → aviso aos 25 min, bloqueio aos 30 min, liberação 30 min depois.
4. Ficou 10 min sem usar site extra → o contador zera.
5. Só registra o *evento* (bloqueio/liberação), nunca o endereço visitado.
6. Lembretes (ponto, almoço, água etc.) disparam por notificação do Windows mesmo com o desktop em segundo plano.

## Como testar (10 minutos)
1. No Edge, abra `edge://extensions`, ligue **Modo do desenvolvedor**.
2. Clique **Carregar sem pacote** e escolha a pasta `desktop-plantao`.
3. Abra uma aba nova: aparece o desktop. Entre com `04` / `ENF` (veja "Usuários de teste" na tela).
4. Para testar rápido o bloqueio, em `config.js` troque `LIMIT_MIN` e `BLOCK_MIN` para `1`, recarregue a extensão e fique 1–2 min no YouTube.
5. Para liberar: PIN do supervisor em `config.js` (padrão 2580 — **troque**).

## Usuários de teste (fictícios)
Matrícula / senha: 01/AUX, 02/NIR, 03/RH, 04/ENF, 05/FAR, 06/MED e os secundários 11–16 (mesma ordem).

## Passar para os computadores da unidade (modo quiosque)
Precisa de **Windows Pro/Enterprise/Education** e conta de administrador.
1. **Usuário do plantão:** criar uma conta Windows comum (ex.: `plantao`), sem direitos de administrador.
2. **Acesso Atribuído:** Configurações → Contas → *Outros usuários* → *Configurar um quiosque* → conta `plantao` → aplicativo **Microsoft Edge** → modo "tela cheia". Assim o colaborador só enxerga o Edge com o desktop.
3. **Extensão obrigatória e travada** (Política de Grupo / Edge):
   - `ExtensionInstallForcelist` → instala a extensão e impede remover;
   - `InPrivateModeAvailability = 1` → bloqueia janela InPrivate (senão burla o limite);
   - `ExtensionInstallBlocklist = *` → impede instalar outras extensões;
   - `HomepageLocation` / `NewTabPageLocation` → página do desktop.
   Para a política aceitar a extensão, ela precisa estar hospedada (Edge Add-ons privado ou arquivo `.crx` num servidor interno). Isso é um passo da TI.
4. **Atualização:** mude `config.js`, gere nova versão no `manifest.json` e a política atualiza todos os PCs.

## Limitações do protótipo (a resolver antes de usar de verdade)
- Login e PIN estão no código (qualquer um que abra os arquivos vê). Na versão real: validar no Supabase (já usado no app de RH) e guardar o tempo por usuário no servidor.
- O contador é por **computador**, não por pessoa.
- Endereços em `ALLOW_DOMAINS` e `APPS` são **exemplos**: confirmar os reais (TI-MED, SER, GIUS, CADSUS).
- Plantões de 24h e 12x36 usam hoje a mesma agenda de 12h (Dia/Noite): falta ligar às escalas do app de RH.
- O bloqueio vale só dentro do Edge. Outros navegadores/programas ficam fora do quiosque (por isso o Acesso Atribuído).
- Monitorar uso de internet de servidor público deve ser autorizado pela direção/TI e comunicado à equipe (LGPD).
