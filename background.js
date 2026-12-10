importScripts("config.js", "limiter.js");

const CFG = {
  limitMs: CONFIG.LIMIT_MIN * 60000,
  blockMs: CONFIG.BLOCK_MIN * 60000,
  resetAwayMs: CONFIG.RESET_AWAY_MIN * 60000,
  warnMs: CONFIG.WARN_MIN * 60000
};
const BLOCKED_PAGE = chrome.runtime.getURL("blocked.html");

function isWeb(url) { return /^https?:/i.test(url || ""); }
function hostOf(url) { try { return new URL(url).hostname; } catch (e) { return ""; } }
function isFree(url) { return isWeb(url) && !isAllowed(hostOf(url), CONFIG.ALLOW_DOMAINS); }

async function getState() { return (await chrome.storage.local.get("lim")).lim || {}; }
async function setState(s) { await chrome.storage.local.set({ lim: s }); }

async function addLog(evento) {
  // Só registra o evento (sem endereço de site), por privacidade/LGPD.
  const { log = [] } = await chrome.storage.local.get("log");
  log.push({ t: Date.now(), e: evento });
  await chrome.storage.local.set({ log: log.slice(-200) });
}

function notify(id, title, message) {
  chrome.notifications.create(id, {
    type: "basic", iconUrl: "icon128.png", title: title, message: message, priority: 2, requireInteraction: false
  });
}

async function currentCtx() {
  try {
    const idle = await chrome.idle.queryState(60);
    const win = await chrome.windows.getLastFocused({ populate: true });
    const tab = win && win.focused ? (win.tabs || []).find(t => t.active) : null;
    // vídeo tocando (audible) conta como ativo mesmo sem mexer no mouse
    const active = tab && (idle === "active" || tab.audible);
    return { freeActive: !!(tab && isFree(tab.url) && active) };
  } catch (e) { return { freeActive: false }; }
}

async function enforceBlock(tab) {
  const st = await getState();
  if (st.blockedUntil && Date.now() < st.blockedUntil && tab && isFree(tab.url)) {
    chrome.tabs.update(tab.id, { url: BLOCKED_PAGE });
  }
}
async function enforceAll() {
  const st = await getState();
  if (!(st.blockedUntil && Date.now() < st.blockedUntil)) return;
  const tabs = await chrome.tabs.query({});
  tabs.forEach(t => { if (isFree(t.url)) chrome.tabs.update(t.id, { url: BLOCKED_PAGE }); });
}

async function updateBadge(st) {
  const now = Date.now();
  if (st.blockedUntil && now < st.blockedUntil) {
    chrome.action.setBadgeBackgroundColor({ color: "#c0392b" });
    chrome.action.setBadgeText({ text: Math.ceil((st.blockedUntil - now) / 60000) + "m" });
  } else if (st.used > 0) {
    chrome.action.setBadgeBackgroundColor({ color: "#e67e22" });
    chrome.action.setBadgeText({ text: String(Math.floor(st.used / 60000)) });
  } else chrome.action.setBadgeText({ text: "" });
}

async function checkReminders() {
  const { agenda } = await chrome.storage.local.get("agenda");
  if (!agenda || !agenda.items) return;
  const now = Date.now();
  let changed = false;
  agenda.items.forEach(it => {
    // só dispara se venceu há menos de 15 min (evita enxurrada ao ligar o PC)
    if (!it.done && !it.fired && it.at <= now) {
      it.fired = true; changed = true;
      if (now - it.at < 15 * 60000) notify("rem-" + it.id, it.titulo, it.detalhe || "Lembrete do plantão");
    }
  });
  if (changed) await chrome.storage.local.set({ agenda: agenda });
}

async function tick() {
  const prev = await getState();
  const ctx = await currentCtx();
  const { state, event } = step(prev, ctx, Date.now(), CFG);
  await setState(state);
  if (event === "blocked") {
    await addLog("bloqueio");
    notify("blk", "Pausa de foco", "Você usou " + CONFIG.LIMIT_MIN + " min de sites extras. Liberação em " + CONFIG.BLOCK_MIN + " min.");
  }
  if (event === "unblocked") { await addLog("liberado"); notify("unb", "Sites extras liberados", "O tempo de pausa terminou."); }
  if (event === "warn") notify("wrn", "Atenção ao tempo", "Faltam " + CONFIG.WARN_MIN + " min de sites extras antes do bloqueio.");
  await enforceAll();
  await updateBadge(state);
  await checkReminders();
}

chrome.runtime.onInstalled.addListener(() => { chrome.alarms.create("tick", { periodInMinutes: 1 }); });
chrome.runtime.onStartup.addListener(() => { chrome.alarms.create("tick", { periodInMinutes: 1 }); });
chrome.alarms.onAlarm.addListener(a => { if (a.name === "tick") tick(); });

chrome.tabs.onUpdated.addListener((id, info, tab) => { if (info.url || info.status === "loading") enforceBlock(tab); });
chrome.tabs.onCreated.addListener(tab => enforceBlock(tab));
chrome.tabs.onActivated.addListener(async ({ tabId }) => { try { enforceBlock(await chrome.tabs.get(tabId)); } catch (e) {} });

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    if (msg.type === "status") {
      const st = await getState();
      reply({
        used: st.used || 0, blockedUntil: st.blockedUntil || 0,
        limitMs: CFG.limitMs, blockMs: CFG.blockMs, now: Date.now()
      });
    } else if (msg.type === "supervisorUnlock") {
      if (String(msg.pin) === String(CONFIG.SUPERVISOR_PIN)) {
        await setState({ used: 0, blockedUntil: 0, lastTick: Date.now(), awayMs: 0, warned: false });
        await addLog("liberado-supervisor");
        updateBadge({});
        reply({ ok: true });
      } else reply({ ok: false });
    } else if (msg.type === "openApp") {
      chrome.tabs.create({ url: msg.url });
      reply({ ok: true });
    } else if (msg.type === "agendaChanged") {
      checkReminders(); reply({ ok: true });
    }
  })();
  return true; // resposta assíncrona
});
