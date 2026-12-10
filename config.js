// ============================================================
// CONFIGURAÇÃO — edite aqui. Vale para a extensão e para o desktop.
// ============================================================
const CONFIG = {
  // Tempo máximo (min) em sites extras antes do bloqueio
  LIMIT_MIN: 30,
  // Tempo (min) de bloqueio dos sites extras depois de estourar o limite
  BLOCK_MIN: 30,
  // Se ficar este tempo (min) longe de sites extras, o contador zera
  RESET_AWAY_MIN: 10,
  // Aviso quando faltarem X min para o bloqueio
  WARN_MIN: 5,
  // PIN do supervisor para liberar o bloqueio (TROCAR!). Protótipo: fica visível no código.
  SUPERVISOR_PIN: "2580",

  // Sites de TRABALHO: nunca contam tempo e nunca são bloqueados.
  // Coloque só o domínio (sem https://). Subdomínios entram automaticamente.
  ALLOW_DOMAINS: [
    "saude.rio",            // ajustar: SER, SMS-Rio
    "rio.rj.gov.br",
    "rj.gov.br",
    "medvitalis.com.br",    // ajustar: endereço do TI-MED
    "timed.com.br",
    "github.io",            // apps internos hospedados no GitHub Pages
    "supabase.co",
    "cadsus.saude.gov.br",
    "gov.br"
  ],

  // Atalhos do desktop virtual (trocar as URLs pelos endereços reais)
  APPS: [
    { id: "timed",  nome: "TI-MED (Prontuário)", icone: "🩺", url: "https://www.medvitalis.com.br/" },
    { id: "ser",    nome: "SER (Regulação)",     icone: "🛏️", url: "https://ser.saude.rj.gov.br/" },
    { id: "gius",   nome: "Gestão Inteligente",  icone: "🏥", url: "https://example.github.io/gestao-inteligente/" },
    { id: "cadsus", nome: "CADSUS",              icone: "🪪", url: "https://cadsusweb.saude.gov.br/" },
    { id: "livre",  nome: "Navegador livre",     icone: "🌐", url: "https://www.google.com/", livre: true }
  ],

  // Usuários FICTÍCIOS de teste (matrícula -> cargo). Senha = cargo (até 3 letras).
  USUARIOS_TESTE: [
    { mat: "01", nome: "Auxiliar ADM 1",  cargo: "AUXADM", senha: "AUX" },
    { mat: "02", nome: "NIR 1",           cargo: "NIR",    senha: "NIR" },
    { mat: "03", nome: "RH 1",            cargo: "RH",     senha: "RH"  },
    { mat: "04", nome: "Enfermagem 1",    cargo: "ENF",    senha: "ENF" },
    { mat: "05", nome: "Farmácia 1",      cargo: "FAR",    senha: "FAR" },
    { mat: "06", nome: "Médico 1",        cargo: "MED",    senha: "MED" },
    { mat: "11", nome: "Auxiliar ADM 2",  cargo: "AUXADM", senha: "AUX" },
    { mat: "12", nome: "NIR 2",           cargo: "NIR",    senha: "NIR" },
    { mat: "13", nome: "RH 2",            cargo: "RH",     senha: "RH"  },
    { mat: "14", nome: "Enfermagem 2",    cargo: "ENF",    senha: "ENF" },
    { mat: "15", nome: "Farmácia 2",      cargo: "FAR",    senha: "FAR" },
    { mat: "16", nome: "Médico 2",        cargo: "MED",    senha: "MED" }
  ]
};
