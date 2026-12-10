const $ = id => document.getElementById(id);
const HAS_EXT = typeof chrome !== "undefined" && chrome.storage && chrome.runtime && chrome.runtime.id;

// ---------- armazenamento (extensão ou localStorage) ----------
const store = {
  async get(k) {
    if (HAS_EXT) return (await chrome.storage.local.get(k))[k];
    try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return undefined; }
  },
  async set(k, v) {
    if (HAS_EXT) return chrome.storage.local.set({ [k]: v });
    localStorage.setItem(k, JSON.stringify(v));
  },
  async del(k) { if (HAS_EXT) return chrome.storage.local.remove(k); localStorage.removeItem(k); }
};

// ---------- agenda por perfil ----------
const H = 3600000, MIN = 60000;
const EXTRAS = {            // lembretes extras por cargo (offset em horas desde o início do plantão)
  MED:    [{ h: 10.5, titulo: "Fechar evoluções e pendências", detalhe: "Antes da passagem de plantão" }],
  ENF:    [{ h: 10.5, titulo: "Conferir pendências do plantão", detalhe: "Medicações e reavaliações em aberto" }],
  FAR:    [{ h: 9,    titulo: "Conferir reposição e dispensação", detalhe: "Antes de fechar o plantão" }],
  NIR:    [{ h: 3,    titulo: "Revisar solicitações abertas no SER" }, { h: 8, titulo: "Revisar solicitações abertas no SER" }],
  RH:     [{ h: 4,    titulo: "Conferir ponto e ocorrências do dia" }],
  AUXADM: [{ h: 4,    titulo: "Conferir documentos pendentes do setor" }]
};

function inicioDoPlantao(agora) {
  const d = new Date(agora), hr = d.getHours();
  const base = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (hr >= 7 && hr < 19) return { inicio: base.getTime() + 7 * H, nome: "Plantão Dia · 07h–19h" };
  const dia = hr >= 19 ? base.getTime() : base.getTime() - 24 * H;
  return { inicio: dia + 19 * H, nome: "Plantão Noite · 19h–07h" };
}

function montarAgenda(user, agora) {
  const { inicio, nome } = inicioDoPlantao(agora);
  const dia = nome.includes("Dia");
  const it = [];
  const add = (at, titulo, detalhe) => it.push({ id: "i" + it.length, at, titulo, detalhe: detalhe || "", done: false, fired: false });

  add(inicio - 10 * MIN, "Bater ponto de ENTRADA", "Plantão começa em 10 minutos");
  [2, 4, 8, 10].forEach(h => add(inicio + h * H, "Beber água 💧", "Uma pausa rápida faz bem"));
  add(inicio + 5.5 * H, dia ? "Saída para o almoço — bater ponto" : "Saída para o descanso — bater ponto", "Lembre de registrar a saída");
  add(inicio + 6.5 * H, dia ? "Volta do almoço — bater ponto" : "Volta do descanso — bater ponto", "Lembre de registrar a volta");
  (EXTRAS[user.cargo] || []).forEach(e => add(inicio + e.h * H, e.titulo, e.detalhe));
  add(inicio + 12 * H - 10 * MIN, "Bater ponto de SAÍDA", "Passagem de plantão");
  it.sort((a, b) => a.at - b.at);
  it.forEach((x, i) => x.id = "i" + i);
  return { chave: user.mat + "|" + inicio, turno: nome, items: it };
}

// ---------- sessão ----------
let user = null, agenda = null;

function hhmm(ms) { const d = new Date(ms); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }

async function entrar() {
  const mat = $("mat").value.trim(), senha = $("senha").value.trim().toUpperCase();
  const u = CONFIG.USUARIOS_TESTE.find(x => x.mat === mat && x.senha === senha);
  if (!u) { $("erro").textContent = "Matrícula ou senha incorreta."; return; }
  $("erro").textContent = "";
  await store.set("sessao", u);
  await abrirDesktop(u);
}

async function abrirDesktop(u) {
  user = u;
  $("login").hidden = true; $("desk").hidden = false;
  $("quem").textContent = u.nome + " · " + u.cargo;

  // agenda: reaproveita a do mesmo plantão (mantém o que já foi marcado como feito)
  const nova = montarAgenda(u, Date.now());
  const salva = await store.get("agenda");
  agenda = salva && salva.chave === nova.chave ? salva : nova;
  await store.set("agenda", agenda);
  $("turno").textContent = agenda.turno;

  desenharTiles(); desenharAgenda(); atualizarFoco();
}

async function sair() {
  await store.del("sessao"); await store.del("agenda");
  user = null; agenda = null;
  $("desk").hidden = true; $("login").hidden = false;
  $("mat").value = ""; $("senha").value = "";
}

// ---------- atalhos ----------
function abrir(app) {
  if (HAS_EXT) chrome.runtime.sendMessage({ type: "openApp", url: app.url });
  else window.open(app.url, "_blank");
}
function desenharTiles() {
  const box = $("tiles"); box.innerHTML = "";
  CONFIG.APPS.forEach(a => {
    const b = document.createElement("button");
    b.className = "tile" + (a.livre ? " livre" : "");
    b.innerHTML = '<span class="ic">' + a.icone + "</span>" + a.nome;
    b.onclick = () => abrir(a);
    box.appendChild(b);
  });
}

// ---------- agenda na tela ----------
function desenharAgenda() {
  const ul = $("agenda"); ul.innerHTML = "";
  const now = Date.now();
  agenda.items.forEach(it => {
    const li = document.createElement("li");
    const passou = it.at <= now;
    li.className = (it.done ? "done " : "") + (passou && !it.done ? (now - it.at < 30 * MIN ? "due " : "past ") : "");
    li.innerHTML = '<span class="h">' + hhmm(it.at) + '</span><span class="t">' + it.titulo +
      (it.detalhe ? "<small>" + it.detalhe + "</small>" : "") + "</span>";
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = it.done;
    cb.onchange = async () => { it.done = cb.checked; await store.set("agenda", agenda); desenharAgenda(); };
    li.appendChild(cb); ul.appendChild(li);
  });
}

// ---------- medidor de navegação livre ----------
function mmss(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + " min " + String(s % 60).padStart(2, "0") + " s"; }
async function atualizarFoco() {
  const bar = $("focoBar"), txt = $("focoTxt"), nota = $("focoNota");
  if (!HAS_EXT) { txt.textContent = "extensão não detectada"; nota.textContent = "Abra pela extensão para ativar o controle de tempo."; return; }
  const st = await chrome.runtime.sendMessage({ type: "status" });
  const lim = CONFIG.LIMIT_MIN * MIN;
  bar.className = "";
  if (st.blockedUntil > Date.now()) {
    bar.style.width = "100%"; bar.className = "b";
    txt.textContent = "bloqueado por " + mmss(st.blockedUntil - Date.now());
    nota.textContent = "Os sistemas de trabalho continuam liberados.";
  } else {
    const p = Math.min(100, (st.used / lim) * 100);
    bar.style.width = p + "%"; if (p > 80) bar.className = "w";
    txt.textContent = Math.floor(st.used / MIN) + " de " + CONFIG.LIMIT_MIN + " min usados";
    nota.textContent = "Ao chegar em " + CONFIG.LIMIT_MIN + " min, os sites extras ficam bloqueados por " + CONFIG.BLOCK_MIN + " min.";
  }
}

// ---------- início ----------
function relogio() { $("relogio").textContent = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); }
setInterval(relogio, 1000); relogio();
setInterval(() => { if (user) { atualizarFoco(); desenharAgenda(); } }, 15000);

$("entrar").onclick = entrar;
$("senha").addEventListener("keydown", e => { if (e.key === "Enter") entrar(); });
$("sair").onclick = sair;
$("listaTeste").innerHTML = CONFIG.USUARIOS_TESTE.map(u =>
  "<code data-m='" + u.mat + "' data-s='" + u.senha + "'>" + u.mat + " / " + u.senha + "</code> " + u.cargo).join("<br>");
$("listaTeste").onclick = e => { const c = e.target.closest("code"); if (c) { $("mat").value = c.dataset.m; $("senha").value = c.dataset.s; } };

(async () => { const s = await store.get("sessao"); if (s) abrirDesktop(s); })();
