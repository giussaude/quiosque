// Lógica pura do limitador (sem chrome.*), para poder testar em Node.

function isAllowed(hostname, list) {
  hostname = (hostname || "").toLowerCase();
  return list.some(function (d) { return hostname === d || hostname.endsWith("." + d); });
}

// state: { used, blockedUntil, lastTick, awayMs, warned }
// ctx:   { freeActive: true se o usuário está agora em site extra, ativo }
// cfg:   { limitMs, blockMs, resetAwayMs, warnMs }
// Retorna { state, event } onde event é null | "blocked" | "unblocked" | "warn"
function step(prev, ctx, now, cfg) {
  var s = Object.assign({ used: 0, blockedUntil: 0, lastTick: now, awayMs: 0, warned: false }, prev || {});
  var dt = Math.min(Math.max(now - s.lastTick, 0), 2 * 60000); // ignora saltos grandes (PC dormiu)
  s.lastTick = now;
  var event = null;

  if (s.blockedUntil && now >= s.blockedUntil) {
    s.blockedUntil = 0; s.used = 0; s.awayMs = 0; s.warned = false;
    event = "unblocked";
  }
  if (s.blockedUntil) return { state: s, event: event };

  if (ctx.freeActive) {
    s.used += dt; s.awayMs = 0;
    if (s.used >= cfg.limitMs) {
      s.blockedUntil = now + cfg.blockMs; s.used = 0; s.warned = false;
      event = "blocked";
    } else if (!s.warned && cfg.limitMs - s.used <= cfg.warnMs) {
      s.warned = true; event = "warn";
    }
  } else {
    s.awayMs += dt;
    if (s.awayMs >= cfg.resetAwayMs) { s.used = 0; s.warned = false; }
  }
  return { state: s, event: event };
}

if (typeof module !== "undefined") module.exports = { isAllowed: isAllowed, step: step };
